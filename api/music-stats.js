import { sendHtmlError } from './_lib/error-page.js';

const LISTENBRAINZ_USERNAME = 'Devajuice';
const ENDPOINT = '/api/music-stats';
const CACHE_TTL = 10 * 60 * 1000;
const cache = new Map(); // range -> { data, ts }

function fail(req, res, status, { title, message, cause, detail, hint }) {
  const sentPage = sendHtmlError(res, req, {
    status,
    title,
    message,
    endpoint: ENDPOINT,
    cause,
    detail,
    hint,
    backLabel: 'Back to site',
  });
  if (sentPage) return;
  res.status(status).json({ error: true, message });
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 204) return null;
  if (res.status === 429) {
    const err = new Error(`ListenBrainz 429 for ${url}`);
    err.status = 429;
    throw err;
  }
  if (!res.ok) throw new Error(`ListenBrainz ${res.status} for ${url}`);
  return res.json();
}

function mapArtists(payload) {
  const items = Array.isArray(payload?.payload?.artists) ? payload.payload.artists : [];
  return items.slice(0, 5).map((item) => ({
    name: item?.artist_name || 'Unknown Artist',
    listenCount: Number(item?.listen_count) || 0,
    artistMbid: item?.artist_mbid || null,
  }));
}

function mapRecordings(payload) {
  const items = Array.isArray(payload?.payload?.recordings) ? payload.payload.recordings : [];
  return items.slice(0, 5).map((item) => ({
    name: item?.track_name || item?.release_name || 'Unknown Track',
    artist: item?.artist_name || 'Unknown Artist',
    listenCount: Number(item?.listen_count) || 0,
    recordingMbid: item?.recording_mbid || null,
    releaseMbid: item?.release_mbid || item?.caa_release_mbid || null,
  }));
}

function mapReleases(payload) {
  const items = Array.isArray(payload?.payload?.releases) ? payload.payload.releases : [];
  return items.slice(0, 5).map((item) => ({
    name: item?.release_name || 'Unknown Release',
    artist: item?.artist_name || 'Unknown Artist',
    listenCount: Number(item?.listen_count) || 0,
    releaseMbid: item?.release_mbid || item?.caa_release_mbid || null,
    caaId: item?.caa_id || null,
  }));
}

export default async function handler(req, res) {
  const range = typeof req.query?.range === 'string' ? req.query.range : 'this_week';
  const safeRange = ['this_week', 'this_month', 'this_year', 'all_time'].includes(range) ? range : 'this_week';
  const cached = cache.get(safeRange);

  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json(cached.data);
  }

  try {
    const base = `https://api.listenbrainz.org/1/stats/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}`;
    const [artists, recordings, releases] = await Promise.all([
      fetchJson(`${base}/artists?range=${encodeURIComponent(safeRange)}&count=5`),
      fetchJson(`${base}/recordings?range=${encodeURIComponent(safeRange)}&count=5`),
      fetchJson(`${base}/releases?range=${encodeURIComponent(safeRange)}&count=5`),
    ]);

    const data = {
      range: safeRange,
      artists: mapArtists(artists),
      tracks: mapRecordings(recordings),
      releases: mapReleases(releases),
      updatedAt: Date.now(),
    };
    cache.set(safeRange, { data, ts: Date.now() });
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json(data);
  } catch (e) {
    if (cached?.data) {
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=3600');
      return res.status(200).json({ ...cached.data, stale: true });
    }
    if (e?.status === 429) {
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
      return res.status(200).json({
        range: safeRange,
        artists: [],
        tracks: [],
        releases: [],
        updatedAt: Date.now(),
        stale: true,
      });
    }
    return fail(req, res, 502, {
      title: 'Music stats are unreachable',
      message: 'The music stats service could not complete its request to ListenBrainz.',
      cause: 'The upstream request to api.listenbrainz.org failed.',
      detail: e.message,
      hint: 'Usually temporary — retry in a moment. If it persists, check ListenBrainz status.',
    });
  }
}

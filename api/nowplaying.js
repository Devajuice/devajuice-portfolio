import { sendHtmlError } from './_lib/error-page.js';

const LISTENBRAINZ_USERNAME = 'Devajuice';
const ENDPOINT = '/api/nowplaying';
const CACHE_TTL_MS = 30_000;
let cache = null; // { data, ts }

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

function pickArt(trackMetadata = {}) {
  const info = trackMetadata.additional_info || {};
  const caaRelease = info.caa_release_mbid || info.release_mbid;
  const caaId = info.caa_id;
  if (caaRelease && caaId) {
    return `https://coverartarchive.org/release/${caaRelease}/${caaId}-250.jpg`;
  }
  if (caaRelease) {
    return `https://coverartarchive.org/release/${caaRelease}/front-250`;
  }
  return '';
}

function asText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function asNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapTrack(listen, { isLive = false } = {}) {
  const md = listen?.track_metadata || {};
  const info = md.additional_info || {};
  const name = asText(md.track_name) || 'Unknown Track';
  const artist = asText(md.artist_name) || 'Unknown Artist';
  const album = asText(md.release_name);
  const listenedAt = Number.isFinite(listen?.listened_at) ? listen.listened_at * 1000 : null;
  const recordingMbid = asText(info.recording_mbid);
  const releaseMbid = asText(info.release_mbid || info.caa_release_mbid);
  const artistMbids = Array.isArray(info.artist_mbids) ? info.artist_mbids.filter((id) => asText(id)) : [];
  const durationMs = asNumber(info.duration_ms);
  const originUrl = asText(info.origin_url);
  const listenUrl = recordingMbid ? `https://listenbrainz.org/player/?recording_mbids=${encodeURIComponent(recordingMbid)}` : '';
  const musicbrainzUrl = recordingMbid ? `https://musicbrainz.org/recording/${encodeURIComponent(recordingMbid)}` : '';

  return {
    isLive,
    name,
    artist,
    album,
    art: pickArt(md),
    url: `https://music.youtube.com/search?q=${encodeURIComponent(`${name} ${artist}`.trim())}`,
    playedAt: isLive ? null : listenedAt,
    recordingMbid,
    releaseMbid,
    artistMbids,
    durationMs,
    originUrl,
    listenUrl,
    musicbrainzUrl,
  };
}

export default async function handler(req, res) {
  const rawLimit = Number.parseInt(req.query?.limit, 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(10, Math.max(1, rawLimit)) : 5;

  if (cache && Date.now() - cache.ts < CACHE_TTL_MS && (cache.limit ?? 0) >= limit) {
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
    return res.status(200).json(cache.data);
  }

  try {
    const [playingRes, listensRes] = await Promise.all([
      fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/playing-now`, {
        headers: { Accept: 'application/json' },
      }),
      fetch(
        `https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/listens?count=${limit}`,
        { headers: { Accept: 'application/json' } }
      ),
    ]);

    if (playingRes.status === 429 || listensRes.status === 429) {
      const err = new Error('ListenBrainz rate limited');
      err.status = 429;
      throw err;
    }
    if (!playingRes.ok) throw new Error(`ListenBrainz playing-now responded with ${playingRes.status}`);
    if (!listensRes.ok) throw new Error(`ListenBrainz listens responded with ${listensRes.status}`);

    const playingData = await playingRes.json();
    const listensData = await listensRes.json();

    const playingListen = playingData?.payload?.listens?.[0];
    const isLive = Boolean(playingData?.payload?.playing_now && playingListen);
    const recentRaw = Array.isArray(listensData?.payload?.listens) ? listensData.payload.listens : [];

    const tracks = [];
    if (isLive) tracks.push(mapTrack(playingListen, { isLive: true }));
    for (const listen of recentRaw) {
      const mapped = mapTrack(listen, { isLive: false });
      const dup = tracks.some((t) => t.isLive === mapped.isLive && t.name === mapped.name && t.artist === mapped.artist);
      if (!dup) tracks.push(mapped);
      if (tracks.length >= limit) break;
    }

    if (tracks.length === 0) {
      const data = { isLive: false, name: '', artist: '', album: '', art: '', url: '', recentTracks: [], updatedAt: Date.now() };
      cache = { data, ts: Date.now(), limit };
      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      return res.status(200).json(data);
    }

    const current = tracks[0];
    const data = { ...current, recentTracks: tracks, updatedAt: Date.now() };
    cache = { data, ts: Date.now(), limit };
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
    return res.status(200).json(data);
  } catch (e) {
    if (cache?.data) {
      res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=120');
      return res.status(200).json({ ...cache.data, stale: true });
    }
    if (e?.status === 429) {
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
      return res.status(200).json({
        isLive: false, name: '', artist: '', album: '', art: '', url: '', recentTracks: [], updatedAt: Date.now(), stale: true,
      });
    }
    return fail(req, res, 502, {
      title: 'Music service is unreachable',
      message: 'The now-playing service could not complete its request to ListenBrainz.',
      cause: 'The upstream request to api.listenbrainz.org failed.',
      detail: e.message,
      hint: 'Usually temporary — retry in a moment. If it persists, check ListenBrainz status.',
    });
  }
}

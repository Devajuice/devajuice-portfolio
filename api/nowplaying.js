import { sendHtmlError } from './_lib/error-page.js';

const LISTENBRAINZ_USERNAME = 'Devajuice';
const ENDPOINT = '/api/nowplaying';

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

function mapTrack(listen, { isLive = false } = {}) {
  const md = listen?.track_metadata || {};
  const info = md.additional_info || {};
  const name = md.track_name || 'Unknown Track';
  const artist = md.artist_name || 'Unknown Artist';
  const album = md.release_name || '';
  const listenedAt = Number.isFinite(listen?.listened_at) ? listen.listened_at * 1000 : null;
  return {
    isLive,
    name,
    artist,
    album,
    art: pickArt(md),
    url: `https://music.youtube.com/search?q=${encodeURIComponent(`${name} ${artist}`.trim())}`,
    playedAt: isLive ? null : listenedAt,
  };
}

export default async function handler(req, res) {
  const rawLimit = Number.parseInt(req.query?.limit, 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(10, Math.max(1, rawLimit)) : 5;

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
      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      return res.status(200).json({
        isLive: false,
        name: '',
        artist: '',
        album: '',
        art: '',
        recentTracks: [],
      });
    }

    const current = tracks[0];
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
    return res.status(200).json({
      isLive: current.isLive,
      name: current.name,
      artist: current.artist,
      album: current.album,
      art: current.art,
      url: current.url,
      recentTracks: tracks,
    });
  } catch (e) {
    return fail(req, res, 502, {
      title: 'Music service is unreachable',
      message: 'The now-playing service could not complete its request to ListenBrainz.',
      cause: 'The upstream request to api.listenbrainz.org failed.',
      detail: e.message,
      hint: 'Usually temporary — retry in a moment. If it persists, check ListenBrainz status.',
    });
  }
}

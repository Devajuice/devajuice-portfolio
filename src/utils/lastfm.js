const LIVE_TTL = 30_000;
const RECENT_TTL = 120_000;
const FETCH_TIMEOUT = 6_000;
const ART_CACHE_MAX = 100;

let _cache = null; // { data, ts, isLive, limit }
let _artCache = new Map();
let _inflight = null;

function setArtCache(key, url) {
  if (_artCache.size >= ART_CACHE_MAX) {
    _artCache.delete(_artCache.keys().next().value);
  }
  _artCache.set(key, url);
}

function fetchWithTimeout(url, ms = FETCH_TIMEOUT) {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), ms);
  return fetch(url, { signal: ac.signal }).finally(() => clearTimeout(id));
}

function _scoreResult(r, artist, album) {
  let score = 0;
  const ra = (r.artistName || '').toLowerCase();
  const rc = (r.collectionName || '').toLowerCase();
  const al = artist.toLowerCase();
  const ab = album.toLowerCase();
  if (ra === al) score += 2;
  else if (ra.includes(al) || al.includes(ra)) score += 1;
  if (rc === ab) score += 2;
  else if (rc.includes(ab) || ab.includes(rc)) score += 1;
  return score;
}

function _toMaxResArt(url) {
  return url ? url.replace(/\d+x\d+bb/, '3000x3000bb') : '';
}

async function fetchiTunesCoverArt(artist, album, trackName = '') {
  const key = `${artist}|${album || trackName}`.toLowerCase();
  if (_artCache.has(key)) return _artCache.get(key);
  try {
    const q = encodeURIComponent(`${artist} ${album || trackName}`);
    const res = await fetchWithTimeout(
      `https://itunes.apple.com/search?term=${q}&entity=album&limit=8`
    );
    if (!res.ok) return '';
    const data = await res.json();

    let url = '';
    if (data.results?.length) {
      const best = data.results
        .map((r) => ({ r, score: _scoreResult(r, artist, album || trackName) }))
        .sort((a, b) => b.score - a.score)[0];
      if (best.score > 0 || data.results.length === 1) {
        url = _toMaxResArt(best.r.artworkUrl100 || '');
      }
    }

    if (!url && trackName) {
      const qt = encodeURIComponent(`${artist} ${trackName}`);
      const res2 = await fetchWithTimeout(
        `https://itunes.apple.com/search?term=${qt}&entity=musicTrack&limit=5`
      );
      if (res2.ok) {
        const data2 = await res2.json();
        const hit =
          data2.results?.find((r) => {
            const ra = (r.artistName || '').toLowerCase();
            return ra === artist.toLowerCase() || ra.includes(artist.toLowerCase());
          }) ?? data2.results?.[0];
        if (hit?.artworkUrl100) url = _toMaxResArt(hit.artworkUrl100);
      }
    }

    setArtCache(key, url);
    return url;
  } catch {
    return '';
  }
}

async function enrichTrack(track) {
  if (track?.art) return track;
  const art = await fetchiTunesCoverArt(track?.artist || '', track?.album || '', track?.name || '');
  return art ? { ...track, art } : track;
}

export async function fetchNowPlaying({ limit = 5 } = {}) {
  const safeLimit = Number.isFinite(limit) ? Math.min(10, Math.max(1, limit)) : 5;
  if (_cache) {
    const ttl = _cache.isLive ? LIVE_TTL : RECENT_TTL;
    if (Date.now() - _cache.ts < ttl && _cache.limit >= safeLimit) return _cache.data;
  }
  if (_inflight) return _inflight;
  _inflight = _doFetch(safeLimit).finally(() => {
    _inflight = null;
  });
  return _inflight;
}

async function _doFetch(limit) {
  try {
    const res = await fetchWithTimeout(`/api/nowplaying?limit=${limit}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.error) throw new Error(data.message || 'Now playing unavailable');

    const recentTracks = Array.isArray(data.recentTracks) ? data.recentTracks : [];
    const enrichedTracks = await Promise.all(recentTracks.map((t) => enrichTrack(t)));
    const current = enrichedTracks[0];

    const result = current
      ? {
          isLive: Boolean(current.isLive),
          name: current.name || '',
          artist: current.artist || '',
          album: current.album || '',
          art: current.art || '',
          url: current.url || '',
          recentTracks: enrichedTracks,
        }
      : {
          isLive: false,
          name: '',
          artist: '',
          album: '',
          art: '',
          url: '',
          recentTracks: [],
        };

    _cache = { data: result, ts: Date.now(), isLive: result.isLive, limit };
    return result;
  } catch {
    return { error: true, recentTracks: [] };
  }
}

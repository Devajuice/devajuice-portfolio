const LIVE_TTL = 30_000;
const RECENT_TTL = 120_000;
const FETCH_TIMEOUT = 6_000;
const ART_CACHE_MAX = 100;

let _cache = null; // { data, ts, isLive, limit }
let _artCache = new Map();
let _inflight = null;

function setArtCache(key, value) {
  if (_artCache.size >= ART_CACHE_MAX) {
    _artCache.delete(_artCache.keys().next().value);
  }
  _artCache.set(key, value);
}

function fetchWithTimeout(url, ms = FETCH_TIMEOUT) {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), ms);
  return fetch(url, { signal: ac.signal }).finally(() => clearTimeout(id));
}

function _scoreResult(r, artist, album) {
  let score = 0;
  const ra = (r.artistName || '').toLowerCase();
  const rc = (r.collectionName || r.trackName || '').toLowerCase();
  const al = artist.toLowerCase();
  const ab = album.toLowerCase();
  if (ra === al) score += 2;
  else if (ra.includes(al) || al.includes(ra)) score += 1;
  if (ab) {
    if (rc === ab) score += 2;
    else if (rc.includes(ab) || ab.includes(rc)) score += 1;
  }
  return score;
}

function _toMaxResArt(url) {
  return url ? url.replace(/\d+x\d+bb/, '3000x3000bb') : '';
}

function _normalizeItunesMeta(meta) {
  if (!meta) return { art: '', previewUrl: '' };
  if (typeof meta === 'string') return { art: meta, previewUrl: '' };
  return {
    art: typeof meta.art === 'string' ? meta.art : '',
    previewUrl: typeof meta.previewUrl === 'string' ? meta.previewUrl : '',
  };
}

async function fetchiTunesMeta(artist, album, trackName = '') {
  const key = `${artist}|${album || ''}|${trackName || ''}`.toLowerCase();
  if (_artCache.has(key)) return _normalizeItunesMeta(_artCache.get(key));
  try {
    let art = '';
    let previewUrl = '';

    const q = encodeURIComponent(`${artist} ${album || trackName}`.trim());
    if (q) {
      const res = await fetchWithTimeout(
        `https://itunes.apple.com/search?term=${q}&entity=album&limit=8`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.results?.length) {
          const best = data.results
            .map((r) => ({ r, score: _scoreResult(r, artist, album || trackName) }))
            .sort((a, b) => b.score - a.score)[0];
          if (best.score > 0 || data.results.length === 1) {
            art = _toMaxResArt(best.r.artworkUrl100 || '');
          }
        }
      }
    }

    if (trackName) {
      const qt = encodeURIComponent(`${artist} ${trackName}`.trim());
      const res2 = await fetchWithTimeout(
        `https://itunes.apple.com/search?term=${qt}&entity=musicTrack&limit=5`
      );
      if (res2.ok) {
        const data2 = await res2.json();
        const hit =
          data2.results?.find((r) => {
            const ra = (r.artistName || '').toLowerCase();
            const al = artist.toLowerCase();
            return ra === al || ra.includes(al) || al.includes(ra);
          }) ?? data2.results?.[0];
        if (hit?.artworkUrl100 && !art) art = _toMaxResArt(hit.artworkUrl100);
        if (hit?.previewUrl) previewUrl = hit.previewUrl;
      }
    }

    const meta = { art, previewUrl };
    setArtCache(key, meta);
    return meta;
  } catch {
    return { art: '', previewUrl: '' };
  }
}

async function enrichTrack(track) {
  const needsArt = !track?.art;
  const needsPreview = !track?.previewUrl;
  if (!needsArt && !needsPreview) return track;
  const meta = await fetchiTunesMeta(track?.artist || '', track?.album || '', track?.name || '');
  return {
    ...track,
    art: track?.art || meta.art || '',
    previewUrl: track?.previewUrl || meta.previewUrl || '',
  };
}

export async function fetchNowPlaying({ limit = 5, force = false } = {}) {
  const safeLimit = Number.isFinite(limit) ? Math.min(10, Math.max(1, limit)) : 5;
  if (!force && _cache) {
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
    const updatedAt = Number.isFinite(data.updatedAt) ? data.updatedAt : Date.now();

    const result = current
      ? {
          ...current,
          isLive: Boolean(current.isLive),
          name: current.name || '',
          artist: current.artist || '',
          album: current.album || '',
          art: current.art || '',
          url: current.url || '',
          previewUrl: current.previewUrl || '',
          recentTracks: enrichedTracks,
          updatedAt,
        }
      : {
          isLive: false,
          name: '',
          artist: '',
          album: '',
          art: '',
          url: '',
          previewUrl: '',
          recentTracks: [],
          updatedAt,
        };

    _cache = { data: result, ts: Date.now(), isLive: result.isLive, limit };
    return result;
  } catch {
    if (_cache?.data && !_cache.data.error) {
      return { ..._cache.data, isLive: false, stale: true };
    }
    return { error: true, recentTracks: [], updatedAt: Date.now() };
  }
}

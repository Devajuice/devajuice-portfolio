const STATS_TTL = 10 * 60_000;
const FETCH_TIMEOUT = 8_000;

let _cache = null; // { data, ts, range }
let _inflight = null;

function fetchWithTimeout(url, ms = FETCH_TIMEOUT) {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), ms);
  return fetch(url, { signal: ac.signal }).finally(() => clearTimeout(id));
}

export async function fetchMusicStats({ range = 'this_week' } = {}) {
  const safeRange = ['this_week', 'this_month', 'this_year', 'all_time'].includes(range) ? range : 'this_week';
  if (_cache && _cache.range === safeRange && Date.now() - _cache.ts < STATS_TTL) return _cache.data;
  if (_inflight?.range === safeRange) return _inflight.promise;

  const promise = (async () => {
    try {
      const res = await fetchWithTimeout(`/api/music-stats?range=${encodeURIComponent(safeRange)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.error) throw new Error(data.message || 'Music stats unavailable');
      _cache = { data, ts: Date.now(), range: safeRange };
      return data;
    } catch {
      return { error: true, range: safeRange, artists: [], tracks: [], releases: [] };
    } finally {
      if (_inflight?.promise === promise) _inflight = null;
    }
  })();

  _inflight = { range: safeRange, promise };
  return promise;
}

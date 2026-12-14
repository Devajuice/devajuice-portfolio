import { useCallback, useEffect, useState } from 'react';
import { fetchNowPlaying } from '../utils/nowPlaying';

const RECENT_TRACK_LIMIT = 25;

function hasTrack(data) {
  return Boolean(data && !data.error && data.name);
}

export function useNowPlaying() {
  const [data, setData] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const result = await fetchNowPlaying({ force: true, limit: RECENT_TRACK_LIMIT });
      setData((prev) => {
        if (result?.error && hasTrack(prev)) return { ...prev, isLive: false, stale: true };
        return result;
      });
      return result;
    } catch {
      let fallback;
      setData((prev) => {
        if (hasTrack(prev)) {
          fallback = { ...prev, isLive: false, stale: true };
          return fallback;
        }
        fallback = { error: true, recentTracks: [], updatedAt: Date.now() };
        return fallback;
      });
      return fallback;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timeoutId;

    async function load() {
      let nextDelay = 30000;
      try {
        const result = await fetchNowPlaying({ limit: RECENT_TRACK_LIMIT });
        if (!cancelled) {
          setData((prev) => {
            if (result?.error && hasTrack(prev)) return { ...prev, isLive: false, stale: true };
            return result;
          });
        }
        const failed = !result || result.error;
        nextDelay = failed ? 15000 : (result.isLive ? 30000 : 120000);
      } catch {
        if (!cancelled) {
          setData((prev) => (hasTrack(prev) ? { ...prev, isLive: false, stale: true } : { error: true, recentTracks: [], updatedAt: Date.now() }));
        }
        nextDelay = 15000;
      } finally {
        if (!cancelled) timeoutId = setTimeout(load, nextDelay);
      }
    }

    load();
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, []);

  return { data, refresh };
}

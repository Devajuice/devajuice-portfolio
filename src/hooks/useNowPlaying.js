import { useCallback, useEffect, useState } from 'react';
import { fetchNowPlaying } from '../utils/lastfm';

export function useNowPlaying() {
  const [data, setData] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const result = await fetchNowPlaying();
      setData(result);
      return result;
    } catch {
      const err = { error: true, recentTracks: [], updatedAt: Date.now() };
      setData(err);
      return err;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timeoutId;

    async function load() {
      let nextDelay = 30000;
      try {
        const result = await fetchNowPlaying();
        if (!cancelled) setData(result);
        nextDelay = result?.isLive ? 30000 : 120000;
      } catch {
        if (!cancelled) setData({ error: true, recentTracks: [], updatedAt: Date.now() });
        nextDelay = 60000;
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

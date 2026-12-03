import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BarChart2, RefreshCw } from 'lucide-react';
import { fetchMusicStats } from '../utils/music-stats';
import { cn } from '../lib/utils';

const RANGES = [
  { id: 'this_week', label: 'This week' },
  { id: 'this_month', label: 'This month' },
  { id: 'this_year', label: 'This year' },
  { id: 'all_time', label: 'All time' },
];

function StatList({ title, items, empty }) {
  const reduced = useReducedMotion();
  return (
    <div className="min-w-0">
      <p className="mb-3 font-mono text-[11px] font-medium tracking-[0.08em] text-text-muted uppercase">{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-text-muted">{empty}</p>
      ) : (
        <ol className="space-y-2.5">
          {items.map((item, i) => {
            const Row = reduced ? 'li' : motion.li;
            return (
              <Row
                key={`${item.name}-${item.artist || ''}-${i}`}
                className="flex items-start gap-3"
                {...(!reduced ? {
                  initial: { opacity: 0, y: 6 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.28, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] },
                } : {})}
              >
                <span className="mt-0.5 w-4 shrink-0 font-mono text-[11px] text-text-subtle">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-text">{item.name}</p>
                  {item.artist && <p className="truncate font-mono text-[11px] text-text-muted">{item.artist}</p>}
                </div>
                <span className="shrink-0 font-mono text-[11px] text-text-subtle">{item.listenCount}×</span>
              </Row>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function MusicStats({ compact = false }) {
  const [range, setRange] = useState('this_week');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const reduced = useReducedMotion();

  const load = async (nextRange = range) => {
    setLoading(true);
    try {
      const data = await fetchMusicStats({ range: nextRange });
      setStats(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const data = await fetchMusicStats({ range });
      if (!cancelled) {
        setStats(data);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range]);

  const hasError = Boolean(stats?.error);
  const artists = Array.isArray(stats?.artists) ? stats.artists : [];
  const tracks = Array.isArray(stats?.tracks) ? stats.tracks : [];
  const releases = Array.isArray(stats?.releases) ? stats.releases : [];

  return (
    <section className={cn('card p-5 sm:p-6', compact && 'p-4 sm:p-5')} aria-label="Music stats">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="section-label flex items-center gap-2"><BarChart2 size={13} aria-hidden="true" /> Listening stats</p>
          <h2 className={cn('font-semibold tracking-tight text-text', compact ? 'text-lg' : 'text-xl')}>What I&apos;ve been into</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <motion.button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              className={cn(
                'focus-ring rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors',
                range === r.id
                  ? 'border-accent bg-accent text-accent-invert'
                  : 'border-border bg-surface/70 text-text-muted hover:bg-surface-hover hover:text-text'
              )}
              aria-pressed={range === r.id}
            >
              {r.label}
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key={`loading-${range}`}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-6 grid gap-6 md:grid-cols-3"
            aria-hidden="true"
          >
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3">
                <div className="h-3 w-20 animate-pulse rounded bg-surface-hover" />
                <div className="h-4 w-full animate-pulse rounded bg-surface-hover" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-surface-hover" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface-hover" />
              </div>
            ))}
          </motion.div>
        ) : hasError ? (
          <motion.div
            key={`error-${range}`}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="mt-6 flex flex-col items-start gap-3 rounded-xl border border-border bg-surface/60 p-4"
          >
            <p className="text-sm text-text-muted">Couldn&apos;t load listening stats right now.</p>
            <button
              type="button"
              onClick={() => load(range)}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 font-mono text-[11px] text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
            >
              <RefreshCw size={13} aria-hidden="true" /> Retry
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`content-${range}`}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 grid gap-8 md:grid-cols-3"
          >
            <StatList title="Top artists" items={artists} empty="No artist stats for this range yet." />
            <StatList title="Top tracks" items={tracks} empty="No track stats for this range yet." />
            <StatList title="Top releases" items={releases} empty="No release stats for this range yet." />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

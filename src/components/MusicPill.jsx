import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Volume2 } from 'runeicons-react';
import { cn } from '../lib/utils';

const MotionLink = motion.create(Link);

function labelFor(music) {
  if (music === null) return 'Loading music…';
  if (music?.error) return 'Music unavailable';
  if (music?.name) return `${music.isLive ? 'Now playing' : 'Last played'}: ${music.name} — ${music.artist}`;
  return 'No recent track';
}

export default function MusicPill({ music, className = '', compact = false }) {
  const loading = music === null;
  const failed = Boolean(music?.error);
  const track = music?.name && !failed ? music : null;
  const reduced = useReducedMotion();
  const text = loading
    ? 'Loading music…'
    : failed
      ? 'Music unavailable'
      : track
        ? `${track.name} — ${track.artist}`
        : 'No recent track';

  return (
    <MotionLink
      to="/listening"
      whileTap={reduced ? undefined : { scale: 0.98 }}
      whileHover={reduced ? undefined : { y: -1 }}
      transition={{ duration: 0.15 }}
      className={cn(
        'focus-ring group inline-flex min-w-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] transition-colors duration-200',
        track?.isLive
          ? 'border-live/35 bg-live/[0.08] text-text hover:bg-live/[0.12]'
          : 'border-border bg-surface/70 text-text-muted hover:bg-surface-hover hover:text-text',
        className
      )}
      aria-label={labelFor(music)}
      title={labelFor(music)}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {track?.isLive && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-30" />
        )}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', track?.isLive ? 'bg-live' : loading ? 'bg-text-subtle animate-pulse' : 'bg-text-subtle')} />
      </span>
      {!compact && (
        <span className="hidden font-mono tracking-[0.04em] uppercase text-text-subtle sm:inline">
          {track?.isLive ? 'Live' : 'Music'}
        </span>
      )}
      <span className="min-w-0 max-w-[11rem] truncate font-mono sm:max-w-[14rem]">
        {text}
      </span>
      <Volume2 size={12} className="shrink-0 text-text-subtle transition-colors group-hover:text-text-muted" aria-hidden="true" />
    </MotionLink>
  );
}

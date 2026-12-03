import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Volume2 } from 'runeicons-react';
import { ExternalLink, RefreshCw, Play, Pause } from 'lucide-react';
import { motionTransitions } from '../lib/motion-tokens';
import { cn } from '../lib/utils';

function formatPlayedAt(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'just now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatUpdatedAt(ts) {
  if (!ts) return '';
  const diff = Math.max(0, Date.now() - ts);
  if (diff < 15_000) return 'updated just now';
  if (diff < 60_000) return `updated ${Math.floor(diff / 1000)}s ago`;
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `updated ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `updated ${hours}h ago`;
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function trackHref(track) {
  if (track?.url) return track.url;
  return `https://music.youtube.com/search?q=${encodeURIComponent(`${track?.name || ''} ${track?.artist || ''}`.trim())}`;
}

function spotifyHref(track) {
  return `https://open.spotify.com/search/${encodeURIComponent(`${track?.name || ''} ${track?.artist || ''}`.trim())}`;
}

function appleMusicHref(track) {
  return `https://music.apple.com/search?term=${encodeURIComponent(`${track?.name || ''} ${track?.artist || ''}`.trim())}`;
}

function TrackLink({ href, children }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
    >
      {children}
    </a>
  );
}

function PreviewButton({ previewUrl, trackName }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
    setError(false);
  }, [previewUrl]);

  if (!previewUrl) return null;

  const toggle = async () => {
    if (error) return;
    try {
      if (!audioRef.current) {
        const audio = new Audio(previewUrl);
        audio.volume = 0.7;
        audio.onended = () => setPlaying(false);
        audio.onerror = () => {
          setPlaying(false);
          setError(true);
        };
        audioRef.current = audio;
      }

      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        await audioRef.current.play();
        setPlaying(true);
      }
    } catch {
      setPlaying(false);
      setError(true);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        'focus-ring inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] transition-colors',
        error
          ? 'cursor-not-allowed border-border text-text-subtle'
          : 'border-border bg-surface/70 text-text-muted hover:bg-surface-hover hover:text-text'
      )}
      aria-label={error ? `Preview unavailable for ${trackName}` : playing ? `Pause preview of ${trackName}` : `Play 30 second preview of ${trackName}`}
      title={error ? 'Preview unavailable' : playing ? 'Pause preview' : 'Play 30s preview'}
      disabled={error}
    >
      {playing ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
      {error ? 'Preview unavailable' : playing ? 'Pause preview' : '30s preview'}
    </button>
  );
}

function TrackRow({ track, isCurrent }) {
  const href = trackHref(track);
  const when = track.isLive ? 'Now' : formatPlayedAt(track.playedAt);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-surface-hover"
      title={`Open "${track.name}"`}
    >
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-hover">
        {track.art ? (
          <img
            src={track.art}
            alt={track.album ? `${track.album} cover art` : ''}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-text-subtle">
            <Volume2 size={16} aria-hidden="true" />
          </div>
        )}
        {track.isLive && (
          <span className="absolute right-1 bottom-1 flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-30" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-live ring-2 ring-surface" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-text transition-colors group-hover:text-text-secondary">
          {track.name}
        </p>
        <p className="truncate font-mono text-[11px] text-text-muted">
          {track.artist}
          {track.album ? <span className="text-text-subtle"> · {track.album}</span> : null}
        </p>
      </div>

      <div className="shrink-0 text-right">
        {isCurrent && !track.isLive ? (
          <span className="font-mono text-[10px] tracking-[0.04em] text-text-subtle uppercase">Latest</span>
        ) : when ? (
          <span className={cn('font-mono text-[10px] tracking-[0.04em] uppercase', track.isLive ? 'text-live' : 'text-text-subtle')}>
            {when}
          </span>
        ) : null}
      </div>
    </a>
  );
}

export default function NowPlaying({ music, onRefresh, className = '' }) {
  const loading = music === null;
  const failed = Boolean(music?.error);
  const track = music?.name && !failed ? music : null;
  const recentTracks = Array.isArray(music?.recentTracks) ? music.recentTracks.filter((t) => t?.name) : [];
  const dropdownTracks = recentTracks.slice(0, 8);
  const hasDropdown = dropdownTracks.length > 0;
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const rootRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!hasDropdown && open) setOpen(false);
  }, [hasDropdown, open]);

  const handleRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const freshness = track?.isLive ? 'Scrobbling now' : track?.playedAt ? `Played ${formatPlayedAt(track.playedAt)}` : '';
  const updated = formatUpdatedAt(music?.updatedAt);
  const duration = formatDuration(track?.durationMs);

  return (
    <section
      aria-label="Now playing"
      className={cn(
        'card relative overflow-hidden p-4 transition-colors duration-300 sm:p-5',
        track?.isLive && '!border-live/40 !bg-live/[0.08]',
        className
      )}
      ref={rootRef}
    >
      {track?.art && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-[0.12] blur-xl saturate-125"
            style={{ backgroundImage: `url('${track.art}')` }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface/75 via-surface/55 to-surface/75" />
        </>
      )}

      <div className="relative flex items-start gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-hover sm:h-20 sm:w-20">
          <AnimatePresence mode="wait" initial={false}>
            {track?.art ? (
              <motion.img
                key={track.art}
                src={track.art}
                alt={track.album ? `${track.album} cover art` : ''}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
                initial={reducedMotion ? false : { opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              />
            ) : (
              <motion.div
                key="no-art"
                className="flex h-full w-full items-center justify-center text-text-subtle"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Volume2 size={22} aria-hidden="true" />
              </motion.div>
            )}
          </AnimatePresence>
          {track?.isLive && (
            <span className="absolute right-1.5 bottom-1.5 flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-30" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-live ring-2 ring-surface" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={loading ? 'loading' : failed ? 'failed' : !track ? 'empty' : `${track.recordingMbid || track.url || track.name}-${track.playedAt || 'live'}`}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reducedMotion ? { duration: 0.01 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-text-muted uppercase">
                  {track?.isLive ? 'Listening now' : 'Last played'}
                </p>
                {freshness && (
                  <span className={cn('font-mono text-[10px] tracking-[0.04em] uppercase', track?.isLive ? 'text-live' : 'text-text-subtle')}>
                    {freshness}
                  </span>
                )}
                {updated && <span className="font-mono text-[10px] text-text-subtle">{updated}</span>}
              </div>

              {track ? (
                <a
                  href={trackHref(track)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring mt-1 block truncate rounded-sm text-sm font-medium text-text underline decoration-text-muted underline-offset-4 transition-colors hover:text-text-secondary hover:decoration-text sm:text-[15px]"
                  title={`Open "${track.name}"`}
                >
                  {track.name}
                </a>
              ) : (
                <p className="mt-1 truncate text-sm font-medium text-text sm:text-[15px]">
                  {loading ? 'Loading music...' : failed ? 'Music unavailable' : 'No recent track'}
                </p>
              )}

              <p className="truncate font-mono text-[12px] text-text-muted">
                {track ? (
                  <>
                    {track.artist}
                    {track.album ? <span className="text-text-subtle"> · {track.album}</span> : null}
                    {duration ? <span className="text-text-subtle"> · {duration}</span> : null}
                  </>
                ) : loading ? 'Loading music...' : failed ? 'Could not reach ListenBrainz' : 'Check back later'}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {track && <PreviewButton previewUrl={track.previewUrl} trackName={track.name} />}
                {track && <TrackLink href={trackHref(track)}>YouTube Music <ExternalLink size={11} aria-hidden="true" /></TrackLink>}
                {track?.listenUrl && <TrackLink href={track.listenUrl}>ListenBrainz <ExternalLink size={11} aria-hidden="true" /></TrackLink>}
                {track?.musicbrainzUrl && <TrackLink href={track.musicbrainzUrl}>MusicBrainz <ExternalLink size={11} aria-hidden="true" /></TrackLink>}
                {track && <TrackLink href={spotifyHref(track)}>Spotify <ExternalLink size={11} aria-hidden="true" /></TrackLink>}
                {track && <TrackLink href={appleMusicHref(track)}>Apple Music <ExternalLink size={11} aria-hidden="true" /></TrackLink>}
                {failed && onRefresh && (
                  <motion.button
                    type="button"
                    onClick={handleRefresh}
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2.5 py-1.5 font-mono text-[10px] text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
                  >
                    <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
                    Retry
                  </motion.button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onRefresh && !failed && (
            <motion.button
              type="button"
              onClick={handleRefresh}
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/70 text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
              aria-label="Refresh now playing"
              title="Refresh now playing"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            </motion.button>
          )}
          {hasDropdown && (
            <motion.button
              type="button"
              onClick={() => setOpen((v) => !v)}
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/70 text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
              aria-label={open ? 'Hide recent tracks' : 'Show recent tracks'}
              aria-expanded={open}
              aria-controls="recent-tracks-dropdown"
            >
              <motion.span
                animate={{ rotate: open ? 180 : 0 }}
                transition={reducedMotion ? { duration: 0 } : motionTransitions.easeFast}
                className="inline-flex"
              >
                <ChevronDown size={16} aria-hidden="true" />
              </motion.span>
            </motion.button>
          )}
        </div>
      </div>

      {hasDropdown && !open && <span className="sr-only">Recently played</span>}

      <AnimatePresence initial={false}>
        {open && hasDropdown && (
          <motion.div
            id="recent-tracks-dropdown"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -4 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto', y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -4 }}
            transition={reducedMotion ? { duration: 0.12 } : motionTransitions.springGentle}
            className="overflow-hidden"
          >
            <div className="relative mt-4 -mx-1 border-t border-border px-1 pt-3">
              <p className="mb-2 px-2.5 font-mono text-[11px] font-medium tracking-[0.08em] text-text-muted uppercase">
                Recently played
              </p>
              <div className="flex flex-col gap-0.5" role="list">
                {dropdownTracks.map((t, i) => (
                  <motion.div
                    key={`${t.recordingMbid || t.name}-${t.artist}-${t.playedAt ?? 'live'}-${i}`}
                    role="listitem"
                    initial={reducedMotion ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.22, delay: i * 0.025, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <TrackRow track={t} isCurrent={i === 0} />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

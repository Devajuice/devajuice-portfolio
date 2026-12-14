import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import Reveal from '../components/Reveal';
import NowPlaying from '../components/NowPlaying';
import MusicStats from '../components/MusicStats';
import { profile } from '../data/site';

function formatPlayedAt(ts) {
  if (!ts) return 'Recently';
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'Just now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function isPlayedToday(track) {
  if (track?.isLive) return true;
  if (!Number.isFinite(track?.playedAt)) return false;
  const played = new Date(track.playedAt);
  const now = new Date();
  return (
    played.getFullYear() === now.getFullYear() &&
    played.getMonth() === now.getMonth() &&
    played.getDate() === now.getDate()
  );
}

function trackHref(track) {
  if (track?.url) return track.url;
  return `https://music.youtube.com/search?q=${encodeURIComponent(`${track?.name || ''} ${track?.artist || ''}`.trim())}`;
}

function TrackRow({ track, index, reduced }) {
  return (
    <motion.a
      href={trackHref(track)}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring group flex items-center gap-4 py-3 transition-colors hover:bg-surface-hover/40 sm:px-2"
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.28, delay: Math.min(index, 12) * 0.03, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-hover">
        {track.art ? (
          <img src={track.art} alt={track.album ? `${track.album} cover art` : ''} className="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-text group-hover:text-text-secondary">{track.name}</p>
        <p className="truncate font-mono text-[11px] text-text-muted">
          {track.artist}
          {track.album ? <span className="text-text-subtle"> · {track.album}</span> : null}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className={track.isLive ? 'font-mono text-[10px] tracking-[0.04em] text-live uppercase' : 'font-mono text-[10px] tracking-[0.04em] text-text-subtle uppercase'}>
          {track.isLive ? 'Now' : formatPlayedAt(track.playedAt)}
        </p>
      </div>
    </motion.a>
  );
}

const INITIAL_VISIBLE_TRACKS = 10;

export default function Listening({ music, onRefreshMusic }) {
  const tracks = Array.isArray(music?.recentTracks) ? music.recentTracks.filter((t) => t?.name) : [];
  const todayTracks = tracks.filter(isPlayedToday);
  const earlierTracks = tracks.filter((t) => !isPlayedToday(t));
  const hasToday = todayTracks.length > 0;
  const [showAll, setShowAll] = useState(false);
  const visibleToday = showAll ? todayTracks : todayTracks.slice(0, INITIAL_VISIBLE_TRACKS);
  const remainingSlots = Math.max(0, INITIAL_VISIBLE_TRACKS - visibleToday.length);
  const visibleEarlier = showAll ? earlierTracks : earlierTracks.slice(0, remainingSlots);
  const hiddenCount = tracks.length - (visibleToday.length + visibleEarlier.length);
  const hasMore = hiddenCount > 0;
  const statusUrl = '/api/music-status';
  const embedMarkdown = `![Now playing on ListenBrainz](${profile.siteUrl}/api/music-status)`;
  const reduced = useReducedMotion();

  return (
    <>
      <Helmet>
        <title>Listening | {profile.name}</title>
        <meta name="description" content={`What ${profile.name} is listening to now, recent tracks, and listening stats.`} />
      </Helmet>

      <Reveal className="max-w-3xl">
        <p className="section-label">Listening</p>
        <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">Music I&apos;m playing</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-text-secondary sm:text-base">
          Live listening data from ListenBrainz, with recent tracks, stats, and quick links to listen along.
        </p>
      </Reveal>

      <div className="mt-10 space-y-6">
        <Reveal>
          <NowPlaying music={music} onRefresh={onRefreshMusic} />
        </Reveal>

        <Reveal delay={0.04}>
          <MusicStats />
        </Reveal>

        <Reveal as="section" className="card p-5 sm:p-6" delay={0.08} aria-label="Recent listening history">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-label">History</p>
              <h2 className="text-xl font-semibold tracking-tight text-text">
                {hasToday ? "Today's listens" : 'Recent listens'}
              </h2>
              {tracks.length > 0 && (
                <p className="mt-1 font-mono text-[11px] text-text-subtle">
                  {hasToday
                    ? `${todayTracks.length} track${todayTracks.length === 1 ? '' : 's'} today${earlierTracks.length > 0 ? ` · ${earlierTracks.length} earlier` : ''}`
                    : `${tracks.length} recent track${tracks.length === 1 ? '' : 's'}`}
                </p>
              )}
            </div>
            <a
              href={profile.listenbrainz}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex items-center gap-1 rounded-md font-mono text-[12px] text-text-muted transition-colors hover:text-text"
            >
              Full profile <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {tracks.length === 0 ? (
              <motion.p
                key={music === null ? 'loading' : 'empty'}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                className="mt-5 text-sm text-text-muted"
              >
                {music === null ? 'Loading recent tracks…' : 'No recent tracks to show right now.'}
              </motion.p>
            ) : (
              <motion.div
                key="tracks"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                className="mt-5"
              >
                <div className="divide-y divide-border/70">
                  {(hasToday ? visibleToday : visibleEarlier).map((track, i) => (
                    <TrackRow
                      key={`${track.recordingMbid || track.name}-${track.artist}-${track.playedAt ?? 'live'}-${i}`}
                      track={track}
                      index={i}
                      reduced={reduced}
                    />
                  ))}
                </div>

                {hasToday && visibleEarlier.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2 font-mono text-[11px] tracking-[0.06em] text-text-subtle uppercase">Earlier</p>
                    <div className="divide-y divide-border/70">
                      {visibleEarlier.map((track, i) => (
                        <TrackRow
                          key={`${track.recordingMbid || track.name}-${track.artist}-${track.playedAt ?? 'live'}-earlier-${i}`}
                          track={track}
                          index={i}
                          reduced={reduced}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {hasMore && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAll(true)}
                      className="focus-ring inline-flex items-center rounded-lg border border-border bg-surface/70 px-4 py-2 font-mono text-[11px] tracking-[0.04em] text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
                    >
                      Show {hiddenCount} more
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>

        <Reveal as="section" className="card p-5 sm:p-6" delay={0.1} aria-label="Playlist">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-label">Playlist</p>
              <h2 className="text-xl font-semibold tracking-tight text-text">Golden Mixtapes</h2>
            </div>
            <a
              href="https://music.youtube.com/playlist?list=PLXd3ds-SIEMJfFfhlv2hpMwbzFwB3ambu"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex items-center gap-1 rounded-md font-mono text-[12px] text-text-muted transition-colors hover:text-text"
            >
              Open on YouTube Music <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <a
              href="https://music.youtube.com/playlist?list=PLXd3ds-SIEMJfFfhlv2hpMwbzFwB3ambu"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring shrink-0 overflow-hidden rounded-xl border border-border bg-surface-hover"
              aria-label="Open Golden Mixtapes on YouTube Music"
            >
              <img
                src="https://i.ytimg.com/pl_c/PLXd3ds-SIEMJfFfhlv2hpMwbzFwB3ambu/generated_thumbnail.jpg?sqp=CJ6j_tgG-oaymwEUCKAEEKAEIABIWvqriqkDBBoCCAGi85f_AwYI5Yy72AY&rs=AMzJL3kAwQrb5nhi4dc212P7FA89bw__0w"
                alt="Golden Mixtapes playlist cover"
                className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                loading="lazy"
                decoding="async"
              />
            </a>
            <p className="text-sm leading-relaxed text-text-muted">
              A timeless collection of unforgettable classics and nostalgic favorites that never lose their shine. From soulful melodies to iconic throwbacks, press play and relive the golden moments of music.
            </p>
          </div>
        </Reveal>

        <Reveal as="section" className="card p-5 sm:p-6" delay={0.14} aria-label="Shareable music status">
          <p className="section-label">Share</p>
          <h2 className="text-xl font-semibold tracking-tight text-text">Shareable status</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Embed the live SVG status card anywhere that supports images.
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface/60 p-3">
            <img src={statusUrl} alt="Live music status badge" className="h-auto max-w-full" loading="lazy" />
          </div>
          <div className="mt-4">
            <p className="mb-2 font-mono text-[11px] tracking-[0.04em] text-text-subtle uppercase">Markdown</p>
            <pre className="overflow-x-auto rounded-xl border border-border bg-surface/60 p-3 font-mono text-[11px] text-text-muted"><code>{embedMarkdown}</code></pre>
          </div>
        </Reveal>
      </div>
    </>
  );
}

const LISTENBRAINZ_USERNAME = 'Devajuice';
const CACHE_TTL = 30 * 1000;
let cache = null; // { svg, ts }

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str = '', max = 34) {
  if (str.length <= max) return str;
  return `${str.slice(0, max - 1).trimEnd()}…`;
}

function renderSvg(track) {
  const status = track.isLive ? 'Listening now' : 'Last played';
  const title = truncate(track.name, 36);
  const subtitle = truncate(track.artist, 40);
  const statusColor = track.isLive ? '#4ade80' : '#9196a0';
  const dot = track.isLive
    ? `<circle cx="22" cy="24" r="4" fill="${statusColor}"><animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite"/></circle>`
    : `<circle cx="22" cy="24" r="4" fill="${statusColor}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="64" viewBox="0 0 420 64" role="img" aria-label="${esc(status)}: ${esc(track.name)} by ${esc(track.artist)}">
  <rect x="0.5" y="0.5" width="419" height="63" rx="14" fill="#1b1d20" stroke="#2a2d32"/>
  ${dot}
  <text x="34" y="22" fill="#9196a0" font-size="10" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" letter-spacing="1.2">${esc(status.toUpperCase())}</text>
  <text x="34" y="38" fill="#e8e8e8" font-size="13" font-family="ui-sans-serif, system-ui, sans-serif" font-weight="600">${esc(title)}</text>
  <text x="34" y="52" fill="#9196a0" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${esc(subtitle)}</text>
</svg>`;
}

async function getCurrent() {
  const [playingRes, listensRes] = await Promise.all([
    fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/playing-now`, {
      headers: { Accept: 'application/json' },
    }),
    fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/listens?count=1`, {
      headers: { Accept: 'application/json' },
    }),
  ]);

  if (playingRes.status === 429 || listensRes.status === 429) {
    const err = new Error('ListenBrainz rate limited');
    err.status = 429;
    throw err;
  }

  if (playingRes.ok) {
    const playingData = await playingRes.json();
    const playingListen = playingData?.payload?.listens?.[0];
    if (playingData?.payload?.playing_now && playingListen) {
      const md = playingListen.track_metadata || {};
      return {
        isLive: true,
        name: md.track_name || 'Unknown Track',
        artist: md.artist_name || 'Unknown Artist',
      };
    }
  }

  if (listensRes.ok) {
    const listensData = await listensRes.json();
    const listen = listensData?.payload?.listens?.[0];
    if (listen) {
      const md = listen.track_metadata || {};
      return {
        isLive: false,
        name: md.track_name || 'Unknown Track',
        artist: md.artist_name || 'Unknown Artist',
      };
    }
  }

  if (!playingRes.ok && !listensRes.ok) {
    throw new Error(`ListenBrainz upstream ${playingRes.status}/${listensRes.status}`);
  }

  return { isLive: false, name: 'No recent track', artist: 'ListenBrainz' };
}

export default async function handler(req, res) {
  if (cache && Date.now() - cache.ts < CACHE_TTL) {
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300');
    return res.status(200).send(cache.svg);
  }

  try {
    const track = await getCurrent();
    const svg = renderSvg(track);
    cache = { svg, ts: Date.now() };
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300');
    return res.status(200).send(svg);
  } catch {
    if (cache?.svg) {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300');
      return res.status(200).send(cache.svg);
    }
    const svg = renderSvg({ isLive: false, name: 'No recent track', artist: 'ListenBrainz' });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).send(svg);
  }
}

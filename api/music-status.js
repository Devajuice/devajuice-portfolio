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

function pickArt(trackMetadata = {}) {
  const info = trackMetadata.additional_info || {};
  const caaRelease = info.caa_release_mbid || info.release_mbid;
  const caaId = info.caa_id;
  if (caaRelease && caaId) return `https://coverartarchive.org/release/${caaRelease}/${caaId}-250.jpg`;
  if (caaRelease) return `https://coverartarchive.org/release/${caaRelease}/front-250`;
  return '';
}

function toItunesArt(url) {
  return url ? url.replace(/\d+x\d+bb/, '600x600bb') : '';
}

function scoreItunesResult(r, artist, name) {
  let score = 0;
  const ra = (r.artistName || '').toLowerCase();
  const rc = (r.collectionName || r.trackName || '').toLowerCase();
  const al = artist.toLowerCase();
  const nl = name.toLowerCase();
  if (ra === al) score += 2;
  else if (ra.includes(al) || al.includes(ra)) score += 1;
  if (nl) {
    if (rc === nl) score += 2;
    else if (rc.includes(nl) || nl.includes(rc)) score += 1;
  }
  return score;
}

async function fetchItunesArt(artist, name, album = '') {
  const query = [artist, album || name].filter(Boolean).join(' ').trim();
  if (!query) return '';
  try {
    const ac = new AbortController();
    const id = setTimeout(() => ac.abort(), 4000);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=${album ? 'album' : 'musicTrack'}&limit=5`;
    const res = await fetch(url, { signal: ac.signal, headers: { Accept: 'application/json' } });
    clearTimeout(id);
    if (!res.ok) return '';
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    if (!results.length) return '';
    const best = results
      .map((r) => ({ r, score: scoreItunesResult(r, artist, album || name) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best?.r?.artworkUrl100) return '';
    if (best.score <= 0 && results.length > 1) return '';
    return toItunesArt(best.r.artworkUrl100);
  } catch {
    return '';
  }
}

async function fetchImageAsDataUri(url) {
  if (!url) return '';
  try {
    const ac = new AbortController();
    const id = setTimeout(() => ac.abort(), 4000);
    const res = await fetch(url, { signal: ac.signal, headers: { Accept: 'image/*' } });
    clearTimeout(id);
    if (!res.ok) return '';
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 500_000) return '';
    return `data:${contentType.split(';')[0]};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

function renderSvg(track) {
  const status = track.isLive ? 'Listening now' : 'Last played';
  const title = truncate(track.name, track.artData ? 26 : 36);
  const subtitle = truncate(track.artist, track.artData ? 30 : 40);
  const statusColor = track.isLive ? '#4ade80' : '#9196a0';
  const artX = 12;
  const artY = 10;
  const artSize = 44;
  const textX = track.artData ? 80 : 34;
  const dotX = track.artData ? 68 : 22;

  const dot = track.isLive
    ? `<circle cx="${dotX}" cy="24" r="4" fill="${statusColor}"><animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite"/></circle>`
    : `<circle cx="${dotX}" cy="24" r="4" fill="${statusColor}"/>`;

  const art = track.artData
    ? `<defs><clipPath id="cover"><rect x="${artX}" y="${artY}" width="${artSize}" height="${artSize}" rx="8"/></clipPath></defs>
  <image href="${esc(track.artData)}" xlink:href="${esc(track.artData)}" x="${artX}" y="${artY}" width="${artSize}" height="${artSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)"/>
  <rect x="${artX}.5" y="${artY}.5" width="${artSize - 1}" height="${artSize - 1}" rx="8" fill="none" stroke="#2a2d32"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="420" height="64" viewBox="0 0 420 64" role="img" aria-label="${esc(status)}: ${esc(track.name)} by ${esc(track.artist)}">
  <rect x="0.5" y="0.5" width="419" height="63" rx="14" fill="#1b1d20" stroke="#2a2d32"/>
  ${art}
  ${dot}
  <text x="${textX}" y="22" fill="#9196a0" font-size="10" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" letter-spacing="1.2">${esc(status.toUpperCase())}</text>
  <text x="${textX}" y="38" fill="#e8e8e8" font-size="13" font-family="ui-sans-serif, system-ui, sans-serif" font-weight="600">${esc(title)}</text>
  <text x="${textX}" y="52" fill="#9196a0" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${esc(subtitle)}</text>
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

  let track = null;
  if (playingRes.ok) {
    const playingData = await playingRes.json();
    const playingListen = playingData?.payload?.listens?.[0];
    if (playingData?.payload?.playing_now && playingListen) {
      const md = playingListen.track_metadata || {};
      track = {
        isLive: true,
        name: md.track_name || 'Unknown Track',
        artist: md.artist_name || 'Unknown Artist',
        album: md.release_name || '',
        art: pickArt(md),
      };
    }
  }

  if (!track && listensRes.ok) {
    const listensData = await listensRes.json();
    const listen = listensData?.payload?.listens?.[0];
    if (listen) {
      const md = listen.track_metadata || {};
      track = {
        isLive: false,
        name: md.track_name || 'Unknown Track',
        artist: md.artist_name || 'Unknown Artist',
        album: md.release_name || '',
        art: pickArt(md),
      };
    }
  }

  if (!track && !playingRes.ok && !listensRes.ok) {
    throw new Error(`ListenBrainz upstream ${playingRes.status}/${listensRes.status}`);
  }

  const base = track || { isLive: false, name: 'No recent track', artist: 'ListenBrainz', art: '', album: '' };
  let artData = await fetchImageAsDataUri(base.art);
  if (!artData) {
    const itunesArt = await fetchItunesArt(base.artist, base.name, base.album);
    artData = await fetchImageAsDataUri(itunesArt);
  }
  return { ...base, artData };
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
    const svg = renderSvg({ isLive: false, name: 'No recent track', artist: 'ListenBrainz', artData: '' });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).send(svg);
  }
}

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { sendHtmlError } from "./api/_lib/error-page.js";

const LISTENBRAINZ_USERNAME = "Devajuice";

function pickArt(trackMetadata = {}) {
  const info = trackMetadata.additional_info || {};
  const caaRelease = info.caa_release_mbid || info.release_mbid;
  const caaId = info.caa_id;
  if (caaRelease && caaId) {
    return `https://coverartarchive.org/release/${caaRelease}/${caaId}-250.jpg`;
  }
  if (caaRelease) {
    return `https://coverartarchive.org/release/${caaRelease}/front-250`;
  }
  return "";
}

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapTrack(listen, { isLive = false } = {}) {
  const md = listen?.track_metadata || {};
  const info = md.additional_info || {};
  const name = asText(md.track_name) || "Unknown Track";
  const artist = asText(md.artist_name) || "Unknown Artist";
  const album = asText(md.release_name);
  const listenedAt = Number.isFinite(listen?.listened_at) ? listen.listened_at * 1000 : null;
  const recordingMbid = asText(info.recording_mbid);
  const releaseMbid = asText(info.release_mbid || info.caa_release_mbid);
  const artistMbids = Array.isArray(info.artist_mbids) ? info.artist_mbids.filter((id) => asText(id)) : [];
  const durationMs = asNumber(info.duration_ms);
  const originUrl = asText(info.origin_url);
  const listenUrl = recordingMbid ? `https://listenbrainz.org/player/?recording_mbids=${encodeURIComponent(recordingMbid)}` : "";
  const musicbrainzUrl = recordingMbid ? `https://musicbrainz.org/recording/${encodeURIComponent(recordingMbid)}` : "";

  return {
    isLive,
    name,
    artist,
    album,
    art: pickArt(md),
    url: `https://music.youtube.com/search?q=${encodeURIComponent(`${name} ${artist}`.trim())}`,
    playedAt: isLive ? null : listenedAt,
    recordingMbid,
    releaseMbid,
    artistMbids,
    durationMs,
    originUrl,
    listenUrl,
    musicbrainzUrl,
  };
}

/**
 * Serves /api/nowplaying during `vite dev` and `vite preview`.
 * Uses the free ListenBrainz API (no API key required).
 */
function musicStatsDevApi() {
  const handler = async (req, res, next) => {
    if (!req.url?.startsWith("/api/music-stats")) return next();

    const sendJson = (code, payload) => {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(payload));
    };

    const params = new URL(req.url, "http://localhost").searchParams;
    const range = params.get("range") || "this_week";
    const safeRange = ["this_week", "this_month", "this_year", "all_time"].includes(range) ? range : "this_week";

    try {
      const base = `https://api.listenbrainz.org/1/stats/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}`;
      const fetchStats = async (path) => {
        const r = await fetch(`${base}/${path}?range=${encodeURIComponent(safeRange)}&count=5`, { headers: { Accept: "application/json" } });
        if (r.status === 204 || r.status === 429) return null;
        if (!r.ok) throw new Error(`ListenBrainz stats request failed (${r.status})`);
        return r.json();
      };
      const [artists, recordings, releases] = await Promise.all([
        fetchStats("artists"),
        fetchStats("recordings"),
        fetchStats("releases"),
      ]);

      const mapArtists = (payload) => (Array.isArray(payload?.payload?.artists) ? payload.payload.artists : []).slice(0, 5).map((item) => ({ name: item?.artist_name || "Unknown Artist", listenCount: Number(item?.listen_count) || 0, artistMbid: item?.artist_mbid || null }));
      const mapRecordings = (payload) => (Array.isArray(payload?.payload?.recordings) ? payload.payload.recordings : []).slice(0, 5).map((item) => ({ name: item?.track_name || item?.release_name || "Unknown Track", artist: item?.artist_name || "Unknown Artist", listenCount: Number(item?.listen_count) || 0, recordingMbid: item?.recording_mbid || null, releaseMbid: item?.release_mbid || item?.caa_release_mbid || null }));
      const mapReleases = (payload) => (Array.isArray(payload?.payload?.releases) ? payload.payload.releases : []).slice(0, 5).map((item) => ({ name: item?.release_name || "Unknown Release", artist: item?.artist_name || "Unknown Artist", listenCount: Number(item?.listen_count) || 0, releaseMbid: item?.release_mbid || item?.caa_release_mbid || null, caaId: item?.caa_id || null }));

      res.setHeader("Cache-Control", "no-store");
      sendJson(200, { range: safeRange, artists: mapArtists(artists), tracks: mapRecordings(recordings), releases: mapReleases(releases), updatedAt: Date.now() });
    } catch (err) {
      sendJson(502, { error: true, message: err.message || "Music stats unavailable" });
    }
  };

  return {
    name: "music-stats-dev-api",
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

function musicStatusDevApi() {
  const esc = (str = "") => String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const truncate = (str = "", max = 34) => (str.length <= max ? str : `${str.slice(0, max - 1).trimEnd()}…`);
  const pickArt = (md = {}) => {
    const info = md.additional_info || {};
    const caaRelease = info.caa_release_mbid || info.release_mbid;
    const caaId = info.caa_id;
    if (caaRelease && caaId) return `https://coverartarchive.org/release/${caaRelease}/${caaId}-250.jpg`;
    if (caaRelease) return `https://coverartarchive.org/release/${caaRelease}/front-250`;
    return "";
  };
  const fetchImageAsDataUri = async (url) => {
    if (!url) return "";
    try {
      const ac = new AbortController();
      const id = setTimeout(() => ac.abort(), 4000);
      const r = await fetch(url, { signal: ac.signal, headers: { Accept: "image/*" } });
      clearTimeout(id);
      if (!r.ok) return "";
      const type = (r.headers.get("content-type") || "image/jpeg").split(";")[0];
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length || buf.length > 500000) return "";
      return `data:${type};base64,${buf.toString("base64")}`;
    } catch { return ""; }
  };
  const renderSvg = (track) => {
    const status = track.isLive ? "Listening now" : "Last played";
    const textX = track.artData ? 66 : 34;
    const dotX = track.artData ? 54 : 22;
    const statusColor = track.isLive ? "#4ade80" : "#9196a0";
    const dot = track.isLive ? `<circle cx="${dotX}" cy="24" r="4" fill="${statusColor}"><animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite"/></circle>` : `<circle cx="${dotX}" cy="24" r="4" fill="${statusColor}"/>`;
    const art = track.artData ? `<defs><clipPath id="cover"><rect x="12" y="10" width="44" height="44" rx="8"/></clipPath></defs><image href="${esc(track.artData)}" xlink:href="${esc(track.artData)}" x="12" y="10" width="44" height="44" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)"/><rect x="12.5" y="10.5" width="43" height="43" rx="8" fill="none" stroke="#2a2d32"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="420" height="64" viewBox="0 0 420 64" role="img" aria-label="${esc(status)}: ${esc(track.name)} by ${esc(track.artist)}"><rect x="0.5" y="0.5" width="419" height="63" rx="14" fill="#1b1d20" stroke="#2a2d32"/>${art}${dot}<text x="${textX}" y="22" fill="#9196a0" font-size="10" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" letter-spacing="1.2">${esc(status.toUpperCase())}</text><text x="${textX}" y="38" fill="#e8e8e8" font-size="13" font-family="ui-sans-serif, system-ui, sans-serif" font-weight="600">${esc(truncate(track.name, track.artData ? 28 : 36))}</text><text x="${textX}" y="52" fill="#9196a0" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${esc(truncate(track.artist, track.artData ? 32 : 40))}</text></svg>`;
  };

  const handler = async (req, res, next) => {
    if (!req.url?.startsWith("/api/music-status")) return next();
    try {
      const [playingRes, listensRes] = await Promise.all([
        fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/playing-now`, { headers: { Accept: "application/json" } }),
        fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/listens?count=1`, { headers: { Accept: "application/json" } }),
      ]);
      let track = null;
      if (playingRes.ok) {
        const playingData = await playingRes.json();
        const playingListen = playingData?.payload?.listens?.[0];
        if (playingData?.payload?.playing_now && playingListen) {
          const md = playingListen.track_metadata || {};
          track = { isLive: true, name: md.track_name || "Unknown Track", artist: md.artist_name || "Unknown Artist", art: pickArt(md) };
        }
      }
      if (!track && listensRes.ok) {
        const listensData = await listensRes.json();
        const listen = listensData?.payload?.listens?.[0];
        if (listen) { const md = listen.track_metadata || {}; track = { isLive: false, name: md.track_name || "Unknown Track", artist: md.artist_name || "Unknown Artist", art: pickArt(md) }; }
      }
      const base = track || { isLive: false, name: "No recent track", artist: "ListenBrainz", art: "" };
      const artData = await fetchImageAsDataUri(base.art);
      res.statusCode = 200;
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.end(renderSvg({ ...base, artData }));
    } catch {
      res.statusCode = 200;
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.end(renderSvg({ isLive: false, name: "No recent track", artist: "ListenBrainz", artData: "" }));
    }
  };

  return {
    name: "music-status-dev-api",
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

function nowPlayingDevApi() {
  const handler = async (req, res, next) => {
    if (!req.url?.startsWith("/api/nowplaying")) return next();

    const sendJson = (code, payload) => {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(payload));
    };
    const sendError = (code, { title, message, cause, detail, hint }) => {
      if (
        sendHtmlError(res, req, {
          status: code,
          title,
          message,
          endpoint: "/api/nowplaying",
          cause,
          detail,
          hint,
          backLabel: "Back to site",
        })
      ) {
        return;
      }
      sendJson(code, { error: true, message });
    };

    const params = new URL(req.url, "http://localhost").searchParams;
    const rawLimit = Number.parseInt(params.get("limit"), 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(10, Math.max(1, rawLimit)) : 5;

    try {
      const [playingRes, listensRes] = await Promise.all([
        fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/playing-now`, {
          headers: { Accept: "application/json" },
        }),
        fetch(
          `https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USERNAME)}/listens?count=${limit}`,
          { headers: { Accept: "application/json" } }
        ),
      ]);

      if (!playingRes.ok) throw new Error(`ListenBrainz playing-now responded with ${playingRes.status}`);
      if (!listensRes.ok) throw new Error(`ListenBrainz listens responded with ${listensRes.status}`);

      const playingData = await playingRes.json();
      const listensData = await listensRes.json();

      const playingListen = playingData?.payload?.listens?.[0];
      const isLive = Boolean(playingData?.payload?.playing_now && playingListen);
      const recentRaw = Array.isArray(listensData?.payload?.listens) ? listensData.payload.listens : [];

      const tracks = [];
      if (isLive) tracks.push(mapTrack(playingListen, { isLive: true }));
      for (const listen of recentRaw) {
        const mapped = mapTrack(listen, { isLive: false });
        const dup = tracks.some((t) => t.isLive === mapped.isLive && t.name === mapped.name && t.artist === mapped.artist);
        if (!dup) tracks.push(mapped);
        if (tracks.length >= limit) break;
      }

      if (tracks.length === 0) {
        res.setHeader("Cache-Control", "no-store");
        sendJson(200, { isLive: false, name: "", artist: "", album: "", art: "", recentTracks: [], updatedAt: Date.now() });
        return;
      }

      const current = tracks[0];
      res.setHeader("Cache-Control", "no-store");
      sendJson(200, { ...current, recentTracks: tracks, updatedAt: Date.now() });
    } catch (err) {
      sendError(502, {
        title: "Music service is unreachable",
        message: "The now-playing service could not complete its request to ListenBrainz.",
        cause: "The upstream request to api.listenbrainz.org failed.",
        detail: err.message,
        hint: "Usually temporary — retry in a moment. If it persists, check ListenBrainz status.",
      });
    }
  };

  return {
    name: "nowplaying-dev-api",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig(() => ({
  plugins: [react(), tailwindcss(), nowPlayingDevApi(), musicStatsDevApi(), musicStatusDevApi()],

  build: {
    // Optimize bundle splitting
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching
        manualChunks(id) {
          if (id.includes("node_modules/react-dom/") || id.includes("node_modules/react/")) return "vendor";
          if (id.includes("node_modules/react-helmet-async/")) return "utils";
          if (id.includes("node_modules/framer-motion/")) return "motion";
        },
      },
    },

    // Inline small assets to reduce HTTP requests
    assetsInlineLimit: 4096,

    // Generate source maps only for non-production (can be disabled entirely)
    sourcemap: false,

    // Optimize CSS
    cssCodeSplit: true,

    // Report compressed size
    reportCompressedSize: true,

    // Chunk size warning threshold (in KB)
    chunkSizeWarningLimit: 500,

    // Output directory
    outDir: "dist",

    // Empty output dir before build
    emptyOutDir: true,
  },

  // Optimize dependency pre-bundling
  //
  // Declare every React entry point the app imports up front. If these are left
  // to lazy discovery, Vite can re-optimise mid-session (e.g. after a lockfile
  // change) and leave the browser holding two pre-bundled copies of React —
  // which surfaces as "can't access property 'useState', dispatcher is null".
  optimizeDeps: {
    include: [
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/client",
      "react-helmet-async",
      "clsx",
      "tailwind-merge",
      "framer-motion",
      "lucide-react",
    ],
    // Exclude rarely-used dependencies from pre-bundling
    exclude: [],
  },

  // Server configuration for development
  server: {
    // Use native ES modules in development
    middlewareMode: false,
  },

  // Preview server (for testing production build locally)
  preview: {
    port: 4173,
  },
}));

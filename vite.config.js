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

function mapTrack(listen, { isLive = false } = {}) {
  const md = listen?.track_metadata || {};
  const name = md.track_name || "Unknown Track";
  const artist = md.artist_name || "Unknown Artist";
  const album = md.release_name || "";
  const listenedAt = Number.isFinite(listen?.listened_at) ? listen.listened_at * 1000 : null;
  return {
    isLive,
    name,
    artist,
    album,
    art: pickArt(md),
    url: `https://music.youtube.com/search?q=${encodeURIComponent(`${name} ${artist}`.trim())}`,
    playedAt: isLive ? null : listenedAt,
  };
}

/**
 * Serves /api/nowplaying during `vite dev` and `vite preview`.
 * Uses the free ListenBrainz API (no API key required).
 */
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
        sendJson(200, { isLive: false, name: "", artist: "", album: "", art: "", recentTracks: [] });
        return;
      }

      const current = tracks[0];
      res.setHeader("Cache-Control", "no-store");
      sendJson(200, {
        isLive: current.isLive,
        name: current.name,
        artist: current.artist,
        album: current.album,
        art: current.art,
        url: current.url,
        recentTracks: tracks,
      });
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
  plugins: [react(), tailwindcss(), nowPlayingDevApi()],

  build: {
    // Optimize bundle splitting
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching
        manualChunks: {
          vendor: ["react", "react-dom"],
          utils: ["react-helmet-async"],
          motion: ["framer-motion"],
        },
      },
    },

    // Inline small assets to reduce HTTP requests
    assetsInlineLimit: 4096,

    // Generate source maps only for non-production (can be disabled entirely)
    sourcemap: false,

    // Minify with esbuild (faster than terser)
    minify: "esbuild",

    // Optimize CSS
    cssCodeSplit: true,
    cssMinify: "esbuild",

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

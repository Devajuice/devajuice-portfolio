# Devajith Portfolio

A modern, minimal personal portfolio built with React, Vite, and Tailwind CSS. It features a dark-first refined aesthetic, Geist typography, light/dark theme switching, real routes, live ListenBrainz music features, a GitHub contributions heatmap, and data-driven content.

## Features

- **Multi-page routing** — Real routes with React Router: `/`, `/about`, `/projects`, `/listening`.
- **Refined minimal UI** — Dark-first design with soft surfaces, scroll progress, polished spacing, and a theme-fitting animated background.
- **Reactive background** — Desktop: interactive dot-field with a cursor spotlight/glow and click ripples (random accent color on each reload). Mobile: separate parallax background (accent layers/rings/grid that shift with scroll/touch) with tap ripples. Respects reduced-motion preferences.
- **Light/Dark theme** — Theme toggle with persisted preference, early theme bootstrap in `index.html`, and a smooth circular View Transitions reveal animation.
- **Typography system** — Geist Variable for body/headings and Geist Mono for labels, technical details, and UI accents.
- **Responsive navigation** — Animated active pill navigation on desktop, and a mobile bottom floating pill bar (icons + labels) with a liquid-glass indicator that supports drag/swipe and smooth press switching, plus safe-area support.
- **Live Now Playing** — ListenBrainz current/recent track via `/api/nowplaying`, with live/recent states, freshness cues, richer track metadata, click-through links, 30s iTunes preview (when available), retry/error states, and recent-track dropdown. Keeps the last played track visible on transient failures instead of getting stuck loading.
- **Listening page** — Dedicated `/listening` page with now playing, recent listens, ListenBrainz listening stats (week/month/year/all time), and a shareable SVG status embed.
- **About page “Uses” section** — Tools, software, and setup details live on the About page (no separate Uses route).
- **Music stats & status APIs** — `/api/music-stats` for top artists/tracks/releases and `/api/music-status` for a shareable live SVG now-playing badge.
- **GitHub contributions** — Home page heatmap showing the current year’s GitHub contributions (auto-updates as the year changes).
- **Data-driven content** — Profile, about, experience, grouped tech stack, quotes, and projects live in `src/data/`.
- **Micro-interactions** — Copy-email action with toast feedback and a back-to-top button.
- **Motion & accessibility** — Subtle reveal animations, reduced-motion support, skip link, focus styles, semantic landmarks, and keyboard-friendly navigation.
- **Quality checks** — ESLint flat config and a GitHub Actions CI workflow that runs lint and build on pushes/PRs.
- **Loading screen** — Lightweight themed HTML loader (shows before the app mounts, then fades out).
- **SEO/crawler basics** — Metadata, Open Graph/Twitter tags, JSON-LD, robots.txt, sitemap, favicon links, and SPA rewrites.

## Tech Stack

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [React Router](https://reactrouter.com/)
- [Framer Motion](https://www.framer.com/motion/)
- [Rune Icons](https://www.runeicons.com/)
- [react-helmet-async](https://github.com/staylor/react-helmet-async)
- [ListenBrainz API](https://listenbrainz.readthedocs.io/en/latest/users/api/index.html) (public, no API key required)
- [Vercel](https://vercel.com/) for hosting/serverless API

## Project Structure

```text
.
├── .github/workflows/
│   └── ci.yml                 # Lint + build checks on push/PR
├── api/
│   ├── nowplaying.js          # Vercel serverless ListenBrainz now-playing proxy
│   ├── music-stats.js         # Vercel serverless ListenBrainz stats proxy
│   └── music-status.js        # Shareable SVG now-playing/status badge
├── public/
│   ├── assets/                # Images, icons, resume, static files
│   ├── manifest.json
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── components/            # UI components (Navbar, Footer, NowPlaying, MusicPill, etc.)
│   ├── data/                  # Editable content (site.js, projects.js)
│   ├── hooks/                 # Theme, now playing, timezone hooks
│   ├── lib/                   # Utilities and motion tokens
│   ├── pages/                 # Route pages (Home, About, Projects, Listening)
│   ├── utils/                 # Music/now-playing helpers
│   ├── App.jsx                # Routes/app shell wiring
│   ├── index.css              # Theme tokens and global styles
│   └── main.jsx               # App entry
├── eslint.config.js           # ESLint flat config
├── index.html
├── vercel.json
└── vite.config.js             # Vite config + local dev API handlers
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install

```bash
npm install
```

> `.npmrc` includes `legacy-peer-deps=true` because `runeicons-react` currently declares a React 19 peer dependency while this project uses React 18.

### Environment variables

No API key is required for ListenBrainz features. The ListenBrainz username is configured in `api/nowplaying.js`, `api/music-stats.js`, `api/music-status.js`, and `vite.config.js`. Also The iTunes lookup used for cover art/preview metadata is public and requires no key.

### Run locally

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

## Editing Content

Most content can be updated in data files:

- **Profile, bio, education, experience, tech stack groups, quotes, socials**: `src/data/site.js`
- **Projects**: `src/data/projects.js`

### Add experience

Add entries to `experiences` in `src/data/site.js`:

```js
export const experiences = [
  {
    company: 'Company Name',
    url: 'https://example.com',
    role: 'Role',
    period: 'Month Year – Present',
    location: 'Location',
  },
];
```

The Experience section appears automatically when the array has entries.

## Deployment

### Vercel

1. Push the repo to GitHub.
2. Import the project in Vercel.
3. Deploy.

`vercel.json` includes SPA rewrites so `/about`, `/projects`, and `/listening` work on refresh/direct load.

## Notes

- The browser calls `/api/nowplaying`, `/api/music-stats`, and `/api/music-status`; these endpoints fetch public ListenBrainz data server-side and are also handled by local Vite dev/preview middleware.
- Now Playing enriches tracks with iTunes cover art and preview URLs when available.
- GitHub contributions are fetched client-side from the public GitHub contributions API and show the current year automatically.
- `backup/pre-remake/` contains a local backup from before the remake and is gitignored.

## License

[MIT](LICENSE.md)

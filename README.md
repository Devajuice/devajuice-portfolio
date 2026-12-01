# Devajith Portfolio

A modern, minimal personal portfolio built with React, Vite, and Tailwind CSS. It features a dark-first refined aesthetic, Geist typography, light/dark theme switching, real routes, live ListenBrainz now-playing, a GitHub contributions heatmap, and data-driven content.

## Features

- **Multi-page routing** — Real routes with React Router: `/`, `/about`, `/projects`.
- **Refined minimal UI** — Dark-first design with subtle grid/atmosphere background, soft surfaces, scroll progress, and polished spacing.
- **Light/Dark theme** — Theme toggle with persisted preference, early theme bootstrap in `index.html`, and smooth theme transitions.
- **Typography system** — Geist Variable for body/headings and Geist Mono for labels, technical details, and UI accents.
- **Pill navigation** — Animated active pill navigation on desktop, with an accessible responsive mobile menu.
- **Live Now Playing** — ListenBrainz current/recent track via `/api/nowplaying`, with loading/error states and a YouTube Music search link.
- **GitHub contributions** — Home page heatmap showing the current year’s GitHub contributions (auto-updates as the year changes).
- **Data-driven content** — Profile, about, experience, grouped tech stack, quotes, and projects live in `src/data/`.
- **Motion & accessibility** — Subtle reveal animations, reduced-motion support, skip link, focus styles, semantic landmarks, and keyboard-friendly navigation.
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
├── api/
│   └── nowplaying.js          # Vercel serverless ListenBrainz proxy
├── public/
│   ├── assets/                # Images, icons, resume, static files
│   ├── manifest.json
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── components/            # UI components (Navbar, Footer, cards, widgets, etc.)
│   ├── data/                  # Editable content (site.js, projects.js)
│   ├── hooks/                 # Theme, now playing, timezone hooks
│   ├── lib/                   # Utilities and motion tokens
│   ├── pages/                 # Route pages (Home, About, Projects)
│   ├── utils/                 # Music/audio helpers
│   ├── App.jsx                # Routes/app shell wiring
│   ├── index.css              # Theme tokens and global styles
│   └── main.jsx               # App entry
├── index.html
├── vercel.json
└── vite.config.js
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

No API key is required for the ListenBrainz now-playing feature. The ListenBrainz username is configured in `api/nowplaying.js` and `vite.config.js`.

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

`vercel.json` includes SPA rewrites so `/about` and `/projects` work on refresh/direct load.

## Notes

- The browser calls `/api/nowplaying`, which fetches public ListenBrainz data server-side.
- GitHub contributions are fetched client-side from the public GitHub contributions API and show the current year automatically.
- `backup/pre-remake/` contains a local backup from before the remake and is gitignored.

## License

[MIT](LICENSE.md)

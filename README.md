# MovieFinder

Movie and TV series discovery app built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and the **TMDB API**.

Live deployment: [movie-finder06.vercel.app](https://movie-finder06.vercel.app/)

## Features

- Featured title showcase with quick shuffle and watchlist toggle
- Media-type filtering (`All`, `Movies`, `TV Series`) and 18 curated TMDB genre rows
- Debounced and instant (`Enter`) multi-search with paginated loading and `/` keyboard shortcut
- Title details modal with official YouTube trailers, cast, similar titles, and regional streaming/rental providers
- Persistent saved watchlist stored in `localStorage` and synchronized across tabs

## Environment Setup

Copy `.env.example` to `.env.local` and set your TMDB v3 API key:

```bash
cp .env.example .env.local
```

```env
TMDB_API_KEY=your_tmdb_v3_api_key
```

The server route at `src/app/api/tmdb/route.ts` proxies allowlisted read endpoints to TMDB so the API key stays on the server.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```

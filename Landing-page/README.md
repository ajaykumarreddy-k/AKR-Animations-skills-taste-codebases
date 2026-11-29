# akr.motion — Landing Page

Minimalist, client-first showcase and studio launcher for **akr.motion**, auto-synced from `../recration/` and `../Prompt-Lib/`.

## Features

- **Auto-Sync Catalog (`scripts/sync-catalog.mjs`)** — Scans `../recration/` and `../Prompt-Lib/` without modifying source files, generating lightweight metadata in `src/generated/catalog.json` and copying web assets into `public/recrations/` and `public/data/`.
- **Client-Side Video Rendering (`public/client-render-shim.js`)** — Patches `/api/upload-bg`, `/api/upload-media`, `/api/events`, and `/api/export` in the copied studios so WebGL2 studios (`typography-01`, `ribbon-text`, `zoom-animate-in`, `apple in`, `side-in-and-out`) render and export `.mp4` files directly on the client device using WebCodecs (`VideoEncoder`) + `mp4-muxer` (with `MediaRecorder` fallback).
- **`/output` Previews** — Surfaces pre-rendered `/output` media first when available, with on-demand `Live Studio` and `README` tabs.
- **Lazy Loading** — Modals (`StudioModal`, `PromptModal`), studio `<iframe>`s, `README.md` files, and `Prompt-Lib` markdown specs are fetched only when clicked.

## Commands

```bash
npm install      # Install dependencies
npm run sync     # Sync ../recration and ../Prompt-Lib into Landing-page
npm run dev      # Sync and start local Vite dev server
npm run build    # Sync and build static site into dist/
```

## Deploy

Run `npm run build` and deploy the `Landing-page/dist/` directory to any static host (Vercel, Netlify, Cloudflare Pages, or GitHub Pages).

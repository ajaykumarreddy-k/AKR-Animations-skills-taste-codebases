# Typography 01 — Standalone Monochrome Kinetic Engine

Pure `#FFFFFF` background, pure `#000000` **Google Sans** WebGL2 + GSAP kinetic typography renderer with modular text parsing, Canvas 2D measurement, automatic layout, timeline generation, and deterministic Playwright + FFmpeg MP4 export.

## Quick Start

```powershell
cd "typography - 01"
bun run dev
# or: npm.cmd run dev
```

Open `http://127.0.0.1:3458` in your browser, or run CLI export:

```powershell
node src/export-cli.mjs --fps 60 --width 1920 --height 1080 --out output/sample.mp4
```

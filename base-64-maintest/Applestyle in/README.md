# Apple MacBook Air M3 — 1:1 Motion Recreation Studio
# Apple MacBook Air M3 — Motion Study Recreation

1:1 WebGL2 + GSAP modular motion-design recreation of the 53.25-second Apple MacBook Air M3 product film (`736×414` @ `29.97 FPS`, scalable to `1280×720` / `1920×1080`) with synchronized audio.
WebGL2 + GSAP modular motion-design study (`53.25s`, `736×414` @ `29.97 FPS`, scalable to `1280×720` / `1920×1080`) with synchronized audio.

> **Reference & Inspiration Disclaimer:** This project is a technical motion-design study using a reference video and product imagery strictly as **inspiration** — not for copying or commercial redistribution of third-party brand assets. If you use or adapt this project, you are solely responsible for your own media, trademarks, and licensing; the author assumes no responsibility.

## Architecture

- **`src/typography.js`**: Apple-style SF Pro / Inter typography, multi-stop blue linear gradient (`#86BFFF → #3E72FF → #0D41D1`), word-by-word reveals, and vector Apple logo SVG.
- **`src/panels.js`**: Modular rounded panel system (`#F6F6F6` panels, `12px` radius, `#CBCBCB` outer gutter).
- **`src/product-imagery.js` & `src/renderer.js`**: Deterministic product frame loader (`assets/clips/`) and dual-layer WebGL2 compositor (`#gl-back` / `#gl-front`).
- **`src/timeline.js` & `src/engine.js`**: Full 53.25s GSAP master timeline covering Sections A–G with stateless `seek(t)` scrubbing.
- **`src/export-cli.mjs` & `server.mjs`**: Studio UI (`http://127.0.0.1:3465`) and deterministic Playwright + FFmpeg MP4 exporter with `assets/audio.m4a` muxing.

## Quick Start

```powershell
cd "Applestyle in"
bun run dev
# or in PowerShell:
npm.cmd run dev
```

Open `http://127.0.0.1:3465` in your browser, or export directly via CLI:

```powershell
node src/export-cli.mjs --out output/macbook_air_m3_736x414.mp4
```

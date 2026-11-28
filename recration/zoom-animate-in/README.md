# Zoom Animate In — Editable 16:9 Kinetic Studio

Editable WebGL2 + GSAP kinetic typography Studio (`1920×1080` 16:9 default):
`Think` → `FAST` (6-layer cascade with custom box color) → `Can't` (typewriter + cursor) → **N** extreme oversized zoom words (`find`, `your`, ...) → `iPhone?` → `(it happens)` black end card.

## Features

- **Editable Kinetic Sequence:** Customize every phrase, the layered `FAST` cascade box color, and **N** oversized zoom words.
- **Background Controls:** Enable **Use Image / Video BG?** to upload a local image/video (`POST /api/upload-bg`), paste a media URL, and adjust **BG Dim** opacity (while keeping the `(it happens)` end card solid black).
- **Deterministic Export:** Live WebGL2 preview and deterministic MP4 export (`src/export-cli.mjs`).

## Quick Start

```powershell
cd recration/zoom-animate-in
bun run dev
# or in PowerShell:
npm.cmd run dev
```

Open `http://127.0.0.1:3463` in your browser.

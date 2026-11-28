# Ribbon Text — N-Ribbon Kinetic Studio

Editable **N-ribbon** curved kinetic typography studio built with WebGL2, GSAP 3.12, and Google Sans. Add any number of ribbons, customize each ribbon's color and text, edit the closing reveal, set a solid background color or upload an **Image / Video** background with a **BG Dim** overlay, and export 60 FPS MP4s with 3× subframe optical motion blur.

## Features

- **N-Ribbon Editor:** Add, remove, and customize any number of curved ribbons with per-ribbon color and auto-contrast ink.
- **Background Controls:** Choose a **Solid BG Color** or enable **Use Image / Video BG?** to upload local media (`POST /api/upload-bg`), paste a URL, and tune the **BG Dim** overlay.
- **Deterministic Export:** Live WebGL2 preview and `1920×1080` / `1080×1920` / `1080×1080` 60 FPS MP4 export (`src/export-cli.mjs`) with 3× subframe motion blur.

## Quick Start

```powershell
cd recration/ribbon-text
bun run dev
# or in PowerShell:
npm.cmd run dev
```

Open `http://127.0.0.1:3461` in your browser.

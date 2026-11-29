# Typography 01 — N-Line Kinetic Typography Studio

Custom WebGL2 + GSAP kinetic typography engine & Studio UI supporting arbitrary **N-line loops**, **Google Sans** typography, custom **Font Color / Background Color** pickers, and optional **Image or Video backgrounds**.

## Features

- **N-Line Looping Choreography**: Line 1 reveals progressively and zooms through its last word; all middle lines loop (`zoom out from first word -> reveal -> zoom through last word`); the final line zooms out from its first word and pops the remaining words cleanly.
- **Google Sans + Exact Tracking**: Explicitly loads `Google Sans` 700 with `-0.03em` letter spacing and 3× supersampled mipmapped WebGL2 textures.
- **Custom Colors & Media Backgrounds**: Choose solid **Font Color** + **Background Color**, or upload/link any **Image or Video** background with adjustable dim overlay.
- **Multi-Aspect & Deterministic Export**: Supports `1920×1080` (16:9), `1080×1920` (9:16), and `1440×1440` (1:1) at 60 FPS or 30 FPS via Playwright + FFmpeg.

## Quick Start

```powershell
cd recration/typography-01
bun run dev
# or in PowerShell:
npm.cmd run dev
```

Open `http://127.0.0.1:3459` in your browser.

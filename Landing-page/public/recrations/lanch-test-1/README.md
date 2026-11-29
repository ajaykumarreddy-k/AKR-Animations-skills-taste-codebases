# Lanch Test 1 — URL-to-Showreel Studio

Turn any website URL into an editable 45-second, 120 BPM Lumail-style kinetic typography & vector UI showreel (`1920×1080`, 60 FPS H.264 MP4) with synthesized Web Audio soundtrack and motion blur.

## Features

- **Website Auto-Fill (`Analyze Site`)**: Scrapes any pasted URL via Playwright (brand name, domain, accent color, headings, CTAs) and auto-populates all 12 scenes.
- **AI Prompt & JSON Fetch**: Generates a tailored 12-scene motion-director prompt for any AI (Gemini, Claude, ChatGPT) and lets you paste the returned JSON to auto-fill every tile.
- **Live Editable Preview**: Edit any headline, stat, price list, terminal command, color, or CTA with real-time `window.seek(t)` scrubbing and playback.
- **Deterministic 60 FPS Render**: Synthesizes a 120 BPM stereo soundtrack via Web Audio `OfflineAudioContext` and renders 60 FPS (`3×` subframes blended with FFmpeg `tmix`) or fast 30 FPS draft MP4s.

## Quick Start

```powershell
cd recration/lanch-test-1
bun run dev
# or in PowerShell:
npm.cmd run dev
```

Open `http://127.0.0.1:3457` in your browser.

# AnimationThreadsIn — Video Project 2 Monochrome Engine

5.10-second (`153 frames @ 30fps`) monochrome WebGL2 + GSAP kinetic typography engine recreating the timing, oversized sweeps, strip convergence, and closing reveal (`Clim` → `Studio` → `Clim — Studio`) in pure `#FFFFFF` background and `#000000` **Google Sans** typography.

## Quick Start

```powershell
cd Animationthreadsin
bun run dev
# or: npm.cmd run dev
```

Open `http://127.0.0.1:3460` in your browser, or export via CLI:

```powershell
node src/export-cli.mjs --fps 30 --width 1920 --height 1080 --out output/vp2_sample.mp4
```

# 3D-View Any Site

Turn any website URL into a cinematic 3D fly-through MP4 with custom closing taglines.

## Quick Start

### 1. Studio Web UI (auto-opens in browser)
```powershell
bun run dev
# or with npm in PowerShell:
npm.cmd run dev
# or directly:
node server.mjs
```
> **Note (Windows PowerShell):** If `npm run dev` says `npm.ps1 cannot be loaded because running scripts is disabled`, either use `npm.cmd run dev` / `bun run dev`, or enable local scripts once with:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
Paste any website URL, type your brand & closing taglines, click **Generate 3D Film**, preview it, and download the MP4.

### 2. Terminal CLI Mode (interactive)
```bash
npm run cli
# or: node make-video.mjs
```

### 3. CLI Flags Mode
```bash
node make-video.mjs --url "https://example.com" --brand "ACME STUDIO" --line1 "BUILT IN SILENCE." --line2 "DESIGNED TO RESONATE." --italic "Engineering intelligence into experiences."
```

## Options
- `--url` — Target website URL
- `--brand` — Brand name in the closing pill (auto-detected if omitted)
- `--line1` — First bold closing line (e.g. `BUILT IN SILENCE.`)
- `--line2` — Second bold closing line (e.g. `DESIGNED TO RESONATE.`)
- `--italic` — Italic serif closing line (e.g. `Engineering intelligence into experiences.`)
- `--fps` — Frame rate (`60` default, or `30` for faster draft renders)
- `--duration` — Duration in seconds (`14.5` default)
- `--out` — Output MP4 path (default `output/flythrough.mp4`)

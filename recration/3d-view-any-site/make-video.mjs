#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import ffmpegPath from 'ffmpeg-static';
import { captureSite } from './src/capture.mjs';

const ROOT = path.resolve(import.meta.dirname);

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[key] = val;
    }
  }
  return args;
}

function runCmd(bin, args, cwd = ROOT) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { cwd, stdio: 'inherit' });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${bin} exited with ${code}`))));
  });
}

async function main() {
  const flags = parseArgs(process.argv);
  let url = flags.url;
  let brand = flags.brand;
  let line1 = flags.line1;
  let line2 = flags.line2;
  let italic = flags.italic;
  let fps = Number(flags.fps || 60);
  let duration = Number(flags.duration || 14.5);
  let outPath = path.resolve(ROOT, flags.out || 'output/flythrough.mp4');

  if (!url) {
    const rl = readline.createInterface({ input, output });
    console.log('\n=== 3D-VIEW ANY SITE — Cinematic Fly-Through Generator ===\n');
    url = (await rl.question('Website URL: ')).trim();
    if (!url) {
      console.error('URL is required.');
      process.exit(1);
    }
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    brand = (await rl.question('Brand name (leave blank to auto-detect): ')).trim();
    line1 = (await rl.question('Closing line 1 (default: BUILT IN SILENCE.): ')).trim() || 'BUILT IN SILENCE.';
    line2 = (await rl.question('Closing line 2 (default: DESIGNED TO RESONATE.): ')).trim() || 'DESIGNED TO RESONATE.';
    italic =
      (await rl.question('Italic tagline (default: Engineering intelligence into experiences.): ')).trim() ||
      'Engineering intelligence into experiences.';
    const fpsIn = (await rl.question('FPS (60 for final, 30 for fast draft) [60]: ')).trim();
    if (fpsIn) fps = Number(fpsIn) || 60;
    rl.close();
  } else {
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    line1 = line1 || 'BUILT IN SILENCE.';
    line2 = line2 || 'DESIGNED TO RESONATE.';
    italic = italic || 'Engineering intelligence into experiences.';
  }

  const workDir = path.join(ROOT, 'work');
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.mkdir(workDir, { recursive: true });
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  // 1. Capture live website
  const meta = await captureSite(url, workDir);
  const finalBrand = (brand || meta.guessedBrand || 'PORTFOLIO').toUpperCase();

  await fs.writeFile(
    path.join(workDir, 'config.json'),
    JSON.stringify({ url, brand: finalBrand, line1, line2, italic, fps, duration }, null, 2)
  );

  // 2. Prepare 3D textures & clean floor strips
  await runCmd('python', ['src/prepare-assets.py', workDir]);

  // 3. Generate synchronized ambient soundtrack
  const wavPath = path.join(workDir, 'soundtrack.wav');
  await runCmd('python', ['src/generate-audio.py', wavPath, String(duration)]);

  // 4. Render WebGL2 frames -> FFmpeg H.264 MP4
  console.log(`[4/4] Rendering ${Math.round(fps * duration)} frames (${fps} FPS, ${duration}s)...`);
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
  };
  const server = http.createServer(async (req, res) => {
    try {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, urlPath === '/' ? 'render/index.html' : urlPath);
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1152 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/render/index.html`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await window.readyPromise;
  });

  const totalFrames = Math.round(fps * duration);
  const ff = spawn(
    ffmpegPath,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(fps),
      '-i', '-',
      '-i', wavPath,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '15',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-t', String(duration),
      '-movflags', '+faststart',
      outPath,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    await page.evaluate(async (sec) => {
      window.seek(sec);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, t);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) {
      await new Promise((resolve) => ff.stdin.once('drain', resolve));
    }
    if (i % fps === 0 || i === totalFrames - 1) {
      console.log(`  Frame ${i + 1}/${totalFrames} (t=${t.toFixed(2)}s)`);
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });

  await browser.close();
  server.close();
  console.log('\nDone! Video saved to:', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

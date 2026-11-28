import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import http from 'node:http';

const ROOT = path.resolve(import.meta.dirname, '..');
const SIBLING_NM = path.resolve(ROOT, '..', 'recration', '3d-view-any-site', 'node_modules');

function findPkg(relPath) {
  const local = path.join(ROOT, 'node_modules', relPath);
  if (fs.existsSync(local)) return local;
  const sibling = path.join(SIBLING_NM, relPath);
  if (fs.existsSync(sibling)) return sibling;
  throw new Error(`Missing dependency: ${relPath}`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    text: 'Give your team superpowers\nHelp them unlock their potential\nBuild something extraordinary',
    width: 1920,
    height: 1080,
    fps: 60,
    out: path.join(ROOT, 'output', `typo_${Date.now()}.mp4`),
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--text' && args[i + 1]) opts.text = args[++i];
    else if (args[i] === '--text-file' && args[i + 1]) opts.text = fs.readFileSync(args[++i], 'utf8');
    else if (args[i] === '--width' && args[i + 1]) opts.width = Number(args[++i]);
    else if (args[i] === '--height' && args[i + 1]) opts.height = Number(args[++i]);
    else if (args[i] === '--fps' && args[i + 1]) opts.fps = Number(args[++i]);
    else if (args[i] === '--out' && args[i + 1]) opts.out = path.resolve(ROOT, args[++i]);
  }
  return opts;
}

// Serve ROOT over localhost so ES modules + render.html load cleanly in Playwright
function startStaticServer() {
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css' };
  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0];
    const rel = clean === '/' ? 'render.html' : clean.replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const opts = parseArgs();
  fs.mkdirSync(path.dirname(opts.out), { recursive: true });

  const { chromium } = await import(pathToFileURL(findPkg('playwright/index.mjs')).href);
  const ffmpegPath = (await import(pathToFileURL(findPkg('ffmpeg-static/index.js')).href)).default;

  const { server, port } = await startStaticServer();
  const chromePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: opts.width, height: opts.height }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.engineReady));

    const duration = await page.evaluate(async ({ text, width, height }) => {
      await window.engine.compile(text, width, height);
      return window.engine.getDuration();
    }, { text: opts.text, width: opts.width, height: opts.height });

    const totalFrames = Math.ceil(duration * opts.fps);
    console.log(`Rendering ${totalFrames} frames (${duration.toFixed(3)}s @ ${opts.fps}fps, ${opts.width}x${opts.height})...`);

    const ff = spawn(ffmpegPath, [
      '-y', '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(opts.fps),
      '-i', 'pipe:0', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', opts.out,
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate(({ frame, fps }) => window.engine.seekFrame(frame, fps), { frame: f, fps: opts.fps });
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % Math.max(1, Math.floor(totalFrames / 6)) === 0) {
        console.log(`Progress: ${Math.round((f / totalFrames) * 100)}% (${f}/${totalFrames})`);
      }
    }
    ff.stdin.end();

    await new Promise((resolve, reject) => {
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-500)}`))));
    });
    console.log(`Exported -> ${opts.out}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

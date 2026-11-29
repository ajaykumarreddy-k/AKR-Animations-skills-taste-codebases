import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import http from 'node:http';

const ROOT = path.resolve(import.meta.dirname, '..');
const SIBLING_NM = path.resolve(ROOT, '..', '3d-view-any-site', 'node_modules');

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
    ribbons: [
      { text: 'Welcome', color: '#000000', inkColor: '#FFFFFF' },
      { text: 'To', color: '#FF0000', inkColor: '#000000' },
      { text: 'Our', color: '#FF4FA3', inkColor: '#000000' },
      { text: 'New', color: '#00C853', inkColor: '#000000' },
      { text: 'Identity', color: '#8000FF', inkColor: '#000000' },
    ],
    closingText: 'Clim Studio',
    width: 1920,
    height: 1080,
    fps: 60,
    bgType: 'none',
    bgUrl: '',
    bgDimOpacity: 0.35,
    bgColor: '#FFFFFF',
    out: path.join(ROOT, 'output', `ribbon_${Date.now()}.mp4`),
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' && args[i + 1]) Object.assign(opts, JSON.parse(fs.readFileSync(args[++i], 'utf8')));
    else if (args[i] === '--out' && args[i + 1]) opts.out = path.resolve(ROOT, args[++i]);
  }
  return opts;
}

function startStaticServer() {
  const mime = {
    '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm',
  };
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = clean === '/' ? 'render.html' : clean.replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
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

    const duration = await page.evaluate((cfg) => window.setupComposition(cfg), opts);

    const subframes = opts.fps >= 60 ? 3 : 2;
    const totalSubframes = Math.round(duration * opts.fps * subframes);
    const subFps = opts.fps * subframes;
    console.log(`Rendering ${totalSubframes} subframes (${subframes}x motion blur @ ${opts.fps}fps, ${opts.width}x${opts.height})...`);

    const ff = spawn(ffmpegPath, [
      '-y', '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(subFps),
      '-i', 'pipe:0',
      '-vf', `tmix=frames=${subframes}:weights='${Array(subframes).fill(1).join(' ')}',fps=${opts.fps}`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', opts.out,
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    for (let sf = 0; sf < totalSubframes; sf++) {
      await page.evaluate(({ frame, fps }) => window.seekFrameDeterministic(frame, fps), { frame: sf, fps: subFps });
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (sf % Math.max(1, Math.floor(totalSubframes / 6)) === 0) {
        console.log(`Progress: ${Math.round((sf / totalSubframes) * 100)}% (${sf}/${totalSubframes})`);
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

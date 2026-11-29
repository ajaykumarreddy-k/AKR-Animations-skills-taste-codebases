import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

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
  const opts = { config: {}, width: 1920, height: 1080, fps: 60, out: path.join(ROOT, 'output', 'side_in_out_1080p.mp4') };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' && args[i + 1]) {
      const parsed = JSON.parse(fs.readFileSync(args[++i], 'utf8'));
      opts.config = parsed.config || parsed;
      if (parsed.width) opts.width = Number(parsed.width);
      if (parsed.height) opts.height = Number(parsed.height);
      if (parsed.fps) opts.fps = Number(parsed.fps);
    } else if (args[i] === '--width' && args[i + 1]) opts.width = Number(args[++i]);
    else if (args[i] === '--height' && args[i + 1]) opts.height = Number(args[++i]);
    else if (args[i] === '--fps' && args[i + 1]) opts.fps = Number(args[++i]);
    else if (args[i] === '--out' && args[i + 1]) opts.out = path.resolve(ROOT, args[++i]);
  }
  return opts;
}

function startStaticServer() {
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.woff2': 'font/woff2',
    '.m4a': 'audio/mp4',
  };
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rel = url.pathname === '/' ? '/render.html' : url.pathname;
    const fp = path.normalize(path.join(ROOT, rel));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    fs.createReadStream(fp).pipe(res);
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve(srv)));
}

async function main() {
  const opts = parseArgs();
  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  const pwMod = await import(pathToFileURL(findPkg('playwright/index.mjs')).href);
  const ffmpegPath = (await import(pathToFileURL(findPkg('ffmpeg-static/index.js')).href)).default;

  const srv = await startStaticServer();
  const port = srv.address().port;
  const launchOpts = { headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] };
  let browser;
  try { browser = await pwMod.chromium.launch(launchOpts); } catch { browser = await pwMod.chromium.launch({ ...launchOpts, channel: 'chrome' }); }

  const page = await browser.newPage({ viewport: { width: opts.width, height: opts.height }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__CZ_READY__ === true, { timeout: 60000 });
  await page.evaluate(({ w, h, cfg }) => window.setupComposition({ width: w, height: h, config: cfg }), {
    w: opts.width,
    h: opts.height,
    cfg: opts.config,
  });

  const duration = await page.evaluate(() => window.getDuration());
  const totalFrames = Math.round(duration * opts.fps);
  const subframes = 3;
  console.log(`Rendering ${totalFrames * subframes} subframes (${subframes}x motion blur @ ${opts.fps}fps, ${opts.width}x${opts.height})...`);

  let audioFile = null;
  if (opts.config?.audioMode === 'custom' && opts.config.audioUrl?.startsWith('/')) {
    const c = path.normalize(path.join(ROOT, opts.config.audioUrl));
    if (c.startsWith(ROOT) && fs.existsSync(c)) audioFile = c;
  } else if (opts.config?.audioMode !== 'mute') {
    const presetAudio = path.join(ROOT, 'assets', 'audio.m4a');
    if (fs.existsSync(presetAudio)) audioFile = presetAudio;
  }

  const ff = spawn(ffmpegPath, [
    '-y', '-f', 'image2pipe', '-vcodec', 'png', '-r', String(opts.fps * subframes), '-i', 'pipe:0',
    ...(audioFile ? ['-i', audioFile, '-c:a', 'aac', '-b:a', '128k', '-shortest'] : []),
    '-vf', `tmix=frames=${subframes}:weights='1 2 1',fps=${opts.fps}`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', opts.out,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); });

  for (let f = 0; f < totalFrames; f++) {
    for (let s = 0; s < subframes; s++) {
      const subT = Math.max(0, (f + (s - 1) * 0.25) / opts.fps);
      await page.evaluate((t) => window.seekFrameDeterministic(t), subT);
      const png = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (f % 120 === 0 || f === totalFrames - 1) console.log(`Progress: ${Math.round(((f + 1) / totalFrames) * 100)}% (${f + 1}/${totalFrames})`);
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await browser.close();
  srv.close();
  if (code !== 0) throw new Error(`ffmpeg failed (${code}): ${ffErr.slice(-500)}`);
  console.log(`Exported -> ${opts.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });

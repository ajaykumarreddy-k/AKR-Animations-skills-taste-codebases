import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const PORT = Number(process.env.PORT || 3458);

let activeJob = null;
const clients = new Set();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp4': 'video/mp4',
};

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: status\ndata: ${JSON.stringify({ busy: Boolean(activeJob) })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/export') {
    if (activeJob) {
      res.writeHead(409, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Export already running.' }));
      return;
    }
    const body = await readJson(req);
    const stamp = Date.now();
    const outDir = path.join(ROOT, 'output');
    await fs.mkdir(outDir, { recursive: true });
    const txtPath = path.join(outDir, `text_${stamp}.txt`);
    await fs.writeFile(txtPath, String(body.text || 'Typography'), 'utf8');

    const filename = `kinetic_${stamp}.mp4`;
    const outRel = `output/${filename}`;
    const child = spawn('node', [
      'src/export-cli.mjs',
      '--text-file', txtPath,
      '--width', String(Number(body.width) || 1920),
      '--height', String(Number(body.height) || 1080),
      '--fps', String(Number(body.fps) || 60),
      '--out', outRel,
    ], { cwd: ROOT });

    activeJob = { filename, child };
    broadcast('status', { busy: true });
    broadcast('log', { line: `Starting deterministic export (${body.width}x${body.height} @ ${body.fps}fps)...` });

    const onData = (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/).filter(Boolean)) broadcast('log', { line });
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    child.on('close', async (code) => {
      activeJob = null;
      broadcast('status', { busy: false });
      try { await fs.unlink(txtPath); } catch {}
      if (code === 0) broadcast('done', { videoUrl: `/output/${filename}`, downloadUrl: `/download/${filename}`, filename });
      else broadcast('error', { message: `Export exited with code ${code}` });
    });

    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ started: true, filename }));
    return;
  }

  if (req.method === 'GET' && (url.pathname.startsWith('/output/') || url.pathname.startsWith('/download/'))) {
    const isDl = url.pathname.startsWith('/download/');
    const name = path.basename(url.pathname);
    const filePath = path.join(ROOT, 'output', name);
    if (!existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
    const stat = statSync(filePath);
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
      ...(isDl ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    });
    createReadStream(filePath).pipe(res);
    return;
  }

  // Static files
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const target = path.join(ROOT, rel);
  if (existsSync(target) && statSync(target).isFile()) {
    const ext = path.extname(target);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    createReadStream(target).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Kinetic Typography Studio running at http://127.0.0.1:${PORT}`);
});

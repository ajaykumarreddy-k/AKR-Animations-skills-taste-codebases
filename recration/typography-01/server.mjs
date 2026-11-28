import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const PORT = Number(process.env.PORT || 3459);

let activeJob = null;
const clients = new Set();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(payload);
}

function readBody(req, maxBytes = 100 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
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

  if (req.method === 'POST' && url.pathname === '/api/upload-bg') {
    try {
      const rawName = decodeURIComponent(req.headers['x-filename'] || 'bg.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
      const buf = await readBody(req);
      const upDir = path.join(ROOT, 'uploads');
      await fs.mkdir(upDir, { recursive: true });
      const savedName = `${Date.now()}_${rawName}`;
      await fs.writeFile(path.join(upDir, savedName), buf);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ url: `/uploads/${savedName}` }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/export') {
    if (activeJob) {
      res.writeHead(409, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Export already running.' }));
      return;
    }
    const body = JSON.parse((await readBody(req, 2 * 1024 * 1024)).toString('utf8') || '{}');
    const stamp = Date.now();
    const outDir = path.join(ROOT, 'output');
    await fs.mkdir(outDir, { recursive: true });
    const cfgPath = path.join(outDir, `cfg_${stamp}.json`);
    await fs.writeFile(cfgPath, JSON.stringify(body, null, 2));

    const filename = `kinetic_${stamp}.mp4`;
    const child = spawn('node', ['src/export-cli.mjs', '--config', cfgPath, '--out', `output/${filename}`], { cwd: ROOT });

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
      try { await fs.unlink(cfgPath); } catch {}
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

  const rel = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, ''));
  const target = path.join(ROOT, rel);
  if (existsSync(target) && statSync(target).isFile()) {
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    createReadStream(target).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Typography-01 Studio running at http://127.0.0.1:${PORT}`);
});

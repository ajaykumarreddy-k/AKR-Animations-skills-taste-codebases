import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync, createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = import.meta.dirname;
const PORT = 3467;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const clients = new Set();
let activeJob = null;

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}

function readBody(req, limit = 80 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`event: status\ndata: ${JSON.stringify({ busy: Boolean(activeJob) })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/upload-media') {
    try {
      const rawName = decodeURIComponent(req.headers['x-filename'] || 'media.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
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

    const filename = `apple_in_${stamp}.mp4`;
    const child = spawn('node', ['src/export-cli.mjs', '--config', cfgPath, '--out', `output/${filename}`], { cwd: ROOT });

    activeJob = { filename, child };
    broadcast('status', { busy: true });
    broadcast('log', { line: `Exporting ${body.width || 736}x${body.height || 414} @ ${body.fps || 29.97}fps...` });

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

  let rel = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT) || !existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Apple In Studio listening on http://127.0.0.1:${PORT}`);
});

import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync, createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = import.meta.dirname;
const PORT = 3469;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
};

const clients = new Set();
let activeJob = null;

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}

function readBody(req, limit = 1024 * 1024) {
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
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: status\ndata: ${JSON.stringify({ busy: Boolean(activeJob) })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/export') {
    if (activeJob) { res.writeHead(409); res.end('Busy'); return; }
    const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
    const width = Number(body.width) || 720;
    const height = Number(body.height) || 540;
    const fps = Number(body.fps) || 60;
    await fs.mkdir(path.join(ROOT, 'output'), { recursive: true });
    const filename = `conceptzilla_${Date.now()}.mp4`;

    const child = spawn('node', ['src/export-cli.mjs', '--width', String(width), '--height', String(height), '--fps', String(fps), '--out', `output/${filename}`], { cwd: ROOT });
    activeJob = { filename, child };
    broadcast('status', { busy: true });
    broadcast('log', { line: `Exporting ${width}x${height} @ ${fps}fps...` });
    const onData = (c) => c.toString().split(/\r?\n/).filter(Boolean).forEach((line) => broadcast('log', { line }));
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('close', (code) => {
      activeJob = null;
      broadcast('status', { busy: false });
      if (code === 0) broadcast('done', { videoUrl: `/output/${filename}`, downloadUrl: `/download/${filename}`, filename });
      else broadcast('error', { message: `Exit ${code}` });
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

  const rel = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT) || !existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
  createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => console.log(`CONCEPTZILLA Studio listening on http://127.0.0.1:${PORT}`));

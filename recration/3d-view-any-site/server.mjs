import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const PORT = Number(process.env.PORT || 3456);

let activeJob = null;
const clients = new Set();

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    const html = await fs.readFile(path.join(ROOT, 'ui/index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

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

  if (req.method === 'POST' && url.pathname === '/api/render') {
    if (activeJob) {
      res.writeHead(409, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'A render job is already running.' }));
      return;
    }

    const body = await readJsonBody(req);
    const targetUrl = (body.url || '').trim();
    if (!targetUrl) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Website URL is required.' }));
      return;
    }

    const filename = `flythrough_${Date.now()}.mp4`;
    const outRel = `output/${filename}`;
    const args = [
      'make-video.mjs',
      '--url', targetUrl,
      '--line1', (body.line1 || 'BUILT IN SILENCE.').trim(),
      '--line2', (body.line2 || 'DESIGNED TO RESONATE.').trim(),
      '--italic', (body.italic || 'Engineering intelligence into experiences.').trim(),
      '--fps', String(Number(body.fps) || 60),
      '--duration', String(Number(body.duration) || 14.5),
      '--out', outRel,
    ];
    if (body.brand && body.brand.trim()) {
      args.push('--brand', body.brand.trim());
    }

    const child = spawn('node', args, { cwd: ROOT });
    activeJob = { filename, child };
    broadcast('status', { busy: true });
    broadcast('log', { line: `Starting render for ${targetUrl}...` });

    const onData = (chunk) => {
      const lines = chunk.toString().split(/\r?\n/).filter(Boolean);
      for (const line of lines) broadcast('log', { line });
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    child.on('close', (code) => {
      activeJob = null;
      broadcast('status', { busy: false });
      if (code === 0) {
        broadcast('done', { videoUrl: `/output/${filename}`, downloadUrl: `/download/${filename}`, filename });
      } else {
        broadcast('error', { message: `Render process exited with code ${code}` });
      }
    });

    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ started: true, filename }));
    return;
  }

  if (req.method === 'GET' && (url.pathname.startsWith('/output/') || url.pathname.startsWith('/download/'))) {
    const isDownload = url.pathname.startsWith('/download/');
    const name = path.basename(url.pathname);
    const filePath = path.join(ROOT, 'output', name);
    if (!existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const stat = statSync(filePath);
    const headers = {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
    };
    if (isDownload) {
      headers['Content-Disposition'] = `attachment; filename="${name}"`;
    }
    res.writeHead(200, headers);
    createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  const appUrl = `http://127.0.0.1:${PORT}`;
  console.log(`\n3D-View Any Site Studio running at ${appUrl}\n`);
  // Open default browser on Windows/macOS/Linux
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', appUrl], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [appUrl], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [appUrl], { detached: true, stdio: 'ignore' }).unref();
  }
});

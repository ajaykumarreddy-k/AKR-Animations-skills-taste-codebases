import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DEFAULT_CONFIG } from './src/default-config.mjs';
import { analyzeSite } from './src/analyze-site.mjs';

const ROOT = path.resolve(import.meta.dirname);
const PORT = Number(process.env.PORT || 3457);

let activeJob = null;
const clients = new Set();

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(payload);
}

function readJsonBody(req) {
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

  if (req.method === 'GET' && url.pathname === '/') {
    const html = await fs.readFile(path.join(ROOT, 'ui/index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/preview') {
    const html = await fs.readFile(path.join(ROOT, 'render/template.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/config') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(DEFAULT_CONFIG));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/analyze') {
    try {
      const body = await readJsonBody(req);
      if (!body.url || !body.url.trim()) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Website URL is required.' }));
        return;
      }
      const result = await analyzeSite(body.url);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message || 'Failed to analyze site.' }));
    }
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
    const config = body.config || DEFAULT_CONFIG;
    const quality = body.quality === 'draft' ? 'draft' : 'final';
    const stamp = Date.now();
    const outDir = path.join(ROOT, 'output');
    await fs.mkdir(outDir, { recursive: true });

    const cfgPath = path.join(outDir, `config_${stamp}.json`);
    await fs.writeFile(cfgPath, JSON.stringify(config, null, 2));

    const filename = `showreel_${stamp}.mp4`;
    const outRel = `output/${filename}`;
    const child = spawn('node', ['src/render-video.mjs', '--config', cfgPath, '--out', outRel, '--quality', quality], { cwd: ROOT });

    activeJob = { filename, child };
    broadcast('status', { busy: true });
    broadcast('log', { line: `Starting ${quality} render for ${config.brandName || 'Showreel'}...` });

    const onData = (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/).filter(Boolean)) {
        broadcast('log', { line });
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    child.on('close', async (code) => {
      activeJob = null;
      broadcast('status', { busy: false });
      try { await fs.unlink(cfgPath); } catch {}
      if (code === 0) {
        broadcast('done', { videoUrl: `/output/${filename}`, downloadUrl: `/download/${filename}`, filename });
      } else {
        broadcast('error', { message: `Render exited with code ${code}` });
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
    if (!existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
    const stat = statSync(filePath);
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
      ...(isDownload ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    });
    createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Lanch Test 1 Studio running at http://127.0.0.1:${PORT}`);
});

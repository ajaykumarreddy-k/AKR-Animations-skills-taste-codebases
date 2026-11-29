import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { loadPlaywright, loadFfmpegPath, getChromeExecutable } from './resolve-deps.mjs';
import { DEFAULT_CONFIG } from './default-config.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const TEMPLATE_URL = 'file:///' + path.join(ROOT, 'render', 'template.html').replace(/\\/g, '/');
const DURATION = 45.0;
const SCENE_HITS = [0.0, 1.5, 4.0, 6.75, 10.0, 15.0, 18.0, 22.0, 24.5, 28.0, 30.8, 34.8, 38.8, 42.5];

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { quality: 'final' };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' && args[i + 1]) out.config = args[++i];
    else if (args[i] === '--out' && args[i + 1]) out.out = args[++i];
    else if (args[i] === '--quality' && args[i + 1]) out.quality = args[++i];
  }
  return out;
}

async function synthesizeAudio(page, wavPath) {
  console.log('Synthesizing 120 BPM Web Audio soundtrack...');
  const base64Wav = await page.evaluate(async ({ duration, sceneHits }) => {
    const sr = 48000;
    const len = Math.ceil(duration * sr);
    const ctx = new OfflineAudioContext(2, len, sr);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(comp);

    const noiseBuf = ctx.createBuffer(1, sr * 0.5, sr);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    const beatDur = 0.5;
    const totalBeats = Math.floor(duration / beatDur);
    const bassNotes = [110.0, 87.31, 130.81, 98.0];
    const padChords = [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ];

    for (let b = 0; b < totalBeats; b++) {
      const t = b * beatDur;
      const inHook = t < 1.5;
      const inEnd = t >= 42.5;

      if (!inHook && t < 44.5) {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(0.65, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g).connect(master);
        osc.start(t); osc.stop(t + 0.25);
      }
      if (!inHook && !inEnd) {
        const ht = t + 0.25, src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.14, ht); g.gain.exponentialRampToValueAtTime(0.001, ht + 0.055);
        src.connect(hp).connect(g).connect(master); src.start(ht); src.stop(ht + 0.06);
      }
      if (t >= 4.0 && !inEnd && b % 2 === 1) {
        const src = ctx.createBufferSource(); src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.9;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        src.connect(bp).connect(g).connect(master); src.start(t); src.stop(t + 0.13);
      }
      if (t >= 4.0 && t < 44.0) {
        const freq = bassNotes[Math.floor(b / 4) % 4];
        for (let sub = 0; sub < 2; sub++) {
          const st = t + sub * 0.25, osc = ctx.createOscillator();
          osc.type = 'sawtooth'; osc.frequency.setValueAtTime(freq, st);
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
          lp.frequency.setValueAtTime(sub === 0 ? 520 : 780, st); lp.frequency.exponentialRampToValueAtTime(160, st + 0.2);
          const g = ctx.createGain(); g.gain.setValueAtTime(sub === 0 ? 0.16 : 0.22, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
          osc.connect(lp).connect(g).connect(master); osc.start(st); osc.stop(st + 0.23);
        }
      }
      if (b % 4 === 0 && t < 44.5) {
        padChords[Math.floor(b / 4) % 4].forEach((f) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'triangle'; osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.075, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
          osc.connect(g).connect(master); osc.start(t); osc.stop(t + 1.45);
        });
      }
    }

    sceneHits.forEach((ht) => {
      if (ht <= 0.05) return;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter(); lp.type = 'bandpass';
      lp.frequency.setValueAtTime(2200, ht); lp.frequency.exponentialRampToValueAtTime(300, ht + 0.18);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.24, ht); g.gain.exponentialRampToValueAtTime(0.001, ht + 0.22);
      src.connect(lp).connect(g).connect(master); src.start(ht); src.stop(ht + 0.23);
    });

    const rendered = await ctx.startRendering();
    const numCh = 2, numSamples = rendered.length, buf = new ArrayBuffer(44 + numSamples * numCh * 2), view = new DataView(buf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF'); view.setUint32(4, 36 + numSamples * numCh * 2, true); writeStr(8, 'WAVE');
    writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true); view.setUint32(28, sr * numCh * 2, true); view.setUint16(32, numCh * 2, true); view.setUint16(34, 16, true);
    writeStr(36, 'data'); view.setUint32(40, numSamples * numCh * 2, true);
    const L = rendered.getChannelData(0), R = rendered.getChannelData(1);
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7FFF, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7FFF, true);
      offset += 4;
    }
    const bytes = new Uint8Array(buf); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, { duration: DURATION, sceneHits: SCENE_HITS });

  fs.writeFileSync(wavPath, Buffer.from(base64Wav, 'base64'));
}

async function main() {
  const args = parseArgs();
  const cfg = args.config ? JSON.parse(fs.readFileSync(args.config, 'utf8')) : DEFAULT_CONFIG;
  const outMp4 = path.resolve(ROOT, args.out || `output/showreel_${Date.now()}.mp4`);
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });
  const wavPath = outMp4.replace(/\.mp4$/i, '.wav');

  const isDraft = args.quality === 'draft';
  const fps = isDraft ? 30 : 60;
  const subframes = isDraft ? 1 : 3;
  const totalSubframes = DURATION * fps * subframes;
  const subDt = 1 / (fps * subframes);

  const { chromium } = await loadPlaywright();
  const ffmpegPath = await loadFfmpegPath();
  const browser = await chromium.launch({ executablePath: getChromeExecutable(), headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await page.goto(TEMPLATE_URL, { waitUntil: 'load' });
    await page.evaluate(async (c) => {
      window.setConfig(c);
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    }, cfg);

    await synthesizeAudio(page, wavPath);

    const vf = subframes > 1
      ? `tmix=frames=${subframes}:weights='1 1 1',fps=${fps}`
      : `fps=${fps}`;

    const ffArgs = [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps * subframes),
      '-i', 'pipe:0', '-i', wavPath,
      '-vf', vf, '-c:v', 'libx264', '-preset', isDraft ? 'veryfast' : 'medium',
      '-crf', isDraft ? '20' : '16', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', outMp4,
    ];

    console.log(`Rendering ${fps}fps (${subframes}x subframes = ${totalSubframes} frames)...`);
    const ff = spawn(ffmpegPath, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    const t0 = Date.now();
    for (let sf = 0; sf < totalSubframes; sf++) {
      await page.evaluate((t) => window.seek(t), sf * subDt);
      const buf = await page.screenshot({ type: 'jpeg', quality: isDraft ? 88 : 94 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (sf % Math.max(1, Math.floor(totalSubframes / 10)) === 0) {
        console.log(`Progress: ${Math.round((sf / totalSubframes) * 100)}% (${sf}/${totalSubframes})`);
      }
    }
    ff.stdin.end();

    await new Promise((resolve, reject) => {
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-600)}`))));
    });
    if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
    console.log(`Render complete in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outMp4}`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

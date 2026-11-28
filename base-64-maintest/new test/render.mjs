import { chromium } from '../recration/3d-view-any-site/node_modules/playwright/index.mjs';
import ffmpegPath from '../recration/3d-view-any-site/node_modules/ffmpeg-static/index.js';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/') + '?render=1';
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const DURATION = 45.0;
const FPS = 60;
const SUBFRAMES = 3;

// Scene change timestamps (in seconds) for audio hits
const SCENE_HITS = [0.0, 1.5, 4.0, 6.75, 10.0, 15.0, 18.0, 22.0, 24.5, 28.0, 30.8, 34.8, 38.8, 42.5];

async function renderBeats(page) {
  const outDir = path.join(__dirname, 'beat_previews');
  fs.mkdirSync(outDir, { recursive: true });
  // Render 1 frame every 1.0s (45 frames) + key half-beat frames
  const times = [];
  for (let i = 0; i < 45; i++) times.push(i + 0.25);

  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    await page.evaluate((time) => window.seek(time), t);
    await page.screenshot({
      path: path.join(outDir, `beat_${String(i).padStart(2, '0')}.png`),
      type: 'png',
    });
  }

  // Build two 5x5 contact sheets for easy inspection
  await runFfmpeg([
    '-y', '-framerate', '1',
    '-i', path.join(outDir, 'beat_%02d.png'),
    '-vf', 'scale=384:216,tile=5x5',
    '-frames:v', '1',
    path.join(outDir, 'sheet_a.png'),
  ]);
  await runFfmpeg([
    '-y', '-framerate', '1', '-start_number', '25',
    '-i', path.join(outDir, 'beat_%02d.png'),
    '-vf', 'scale=384:216,tile=5x4',
    '-frames:v', '1',
    path.join(outDir, 'sheet_b.png'),
  ]);
  console.log('Beat contact sheets written to beat_previews/sheet_a.png & sheet_b.png');
}

async function synthesizeAudio(page) {
  const wavPath = path.join(__dirname, 'soundtrack.wav');
  const base64Wav = await page.evaluate(async ({ duration, sceneHits }) => {
    const sr = 48000;
    const len = Math.ceil(duration * sr);
    const ctx = new OfflineAudioContext(2, len, sr);

    // Master bus with gentle compression
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(comp);

    // Noise buffer for hats / snares / impacts
    const noiseBuf = ctx.createBuffer(1, sr * 0.5, sr);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // 120 BPM = 0.5s per beat -> 90 beats
    const beatDur = 0.5;
    const totalBeats = Math.floor(duration / beatDur);

    // Chord progression (4-bar loop: Am - F - C - G)
    const bassNotes = [110.0, 87.31, 130.81, 98.0]; // A2, F2, C3, G2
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

      // Kick on every beat (except very first 1s intro)
      if (!inHook && t < 44.5) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(0.65, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.25);
      }

      // Off-beat crisp closed hi-hat
      if (!inHook && !inEnd) {
        const ht = t + 0.25;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, ht);
        g.gain.exponentialRampToValueAtTime(0.001, ht + 0.055);
        src.connect(hp).connect(g).connect(master);
        src.start(ht);
        src.stop(ht + 0.06);
      }

      // Clap / snare on beats 2 & 4
      if (t >= 4.0 && !inEnd && (b % 2 === 1)) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        bp.Q.value = 0.9;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        src.connect(bp).connect(g).connect(master);
        src.start(t);
        src.stop(t + 0.13);
      }

      // Driving 8th-note synth bass after t >= 4.0
      if (t >= 4.0 && t < 44.0) {
        const barIdx = Math.floor(b / 4) % 4;
        const freq = bassNotes[barIdx];
        for (let sub = 0; sub < 2; sub++) {
          const st = t + sub * 0.25;
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, st);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(sub === 0 ? 520 : 780, st);
          lp.frequency.exponentialRampToValueAtTime(160, st + 0.2);
          const g = ctx.createGain();
          g.gain.setValueAtTime(sub === 0 ? 0.16 : 0.22, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
          osc.connect(lp).connect(g).connect(master);
          osc.start(st);
          osc.stop(st + 0.23);
        }
      }

      // Warm pluck chord on bar starts (every 4 beats)
      if (b % 4 === 0 && t < 44.5) {
        const barIdx = Math.floor(b / 4) % 4;
        const chord = padChords[barIdx];
        chord.forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.075, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
          osc.connect(g).connect(master);
          osc.start(t);
          osc.stop(t + 1.45);
        });
      }
    }

    // Scene change transient hits
    sceneHits.forEach((ht) => {
      if (ht <= 0.05) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(2200, ht);
      lp.frequency.exponentialRampToValueAtTime(300, ht + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, ht);
      g.gain.exponentialRampToValueAtTime(0.001, ht + 0.22);
      src.connect(lp).connect(g).connect(master);
      src.start(ht);
      src.stop(ht + 0.23);
    });

    const rendered = await ctx.startRendering();
    // Encode stereo float32 -> 16-bit PCM WAV
    const numCh = 2;
    const numSamples = rendered.length;
    const buf = new ArrayBuffer(44 + numSamples * numCh * 2);
    const view = new DataView(buf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * numCh * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * numCh * 2, true);

    const L = rendered.getChannelData(0);
    const R = rendered.getChannelData(1);
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const l = Math.max(-1, Math.min(1, L[i]));
      const r = Math.max(-1, Math.min(1, R[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7FFF, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7FFF, true);
      offset += 4;
    }

    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }, { duration: DURATION, sceneHits: SCENE_HITS });

  fs.writeFileSync(wavPath, Buffer.from(base64Wav, 'base64'));
  console.log('Synthesized soundtrack.wav');
  return wavPath;
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    proc.stderr.on('data', (d) => { err += d.toString(); });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}:\n${err.slice(-800)}`));
    });
  });
}

async function renderFull(page, wavPath) {
  const outMp4 = path.join(__dirname, 'lumail-showreel.mp4');
  const totalFrames = DURATION * FPS; // 2700
  const totalSubframes = totalFrames * SUBFRAMES; // 8100
  const subDt = 1 / (FPS * SUBFRAMES);

  const args = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS * SUBFRAMES),
    '-i', 'pipe:0',
    '-i', wavPath,
    '-vf', `tmix=frames=${SUBFRAMES}:weights='1 1 1',fps=${FPS}`,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    '-shortest',
    outMp4,
  ];

  const ff = spawn(ffmpegPath, args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); });

  const t0 = Date.now();
  for (let sf = 0; sf < totalSubframes; sf++) {
    const t = sf * subDt;
    await page.evaluate((time) => window.seek(time), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
    if (sf % 900 === 0) {
      const pct = ((sf / totalSubframes) * 100).toFixed(0);
      console.log(`Rendering ${pct}% (${sf}/${totalSubframes} subframes, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg render failed (${code}):\n${ffErr.slice(-1000)}`));
    });
  });
  console.log(`Done! Output: ${outMp4} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

async function main() {
  const mode = process.argv[2] || '--beats';
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(HTML_PATH, { waitUntil: 'load' });

  if (mode === '--beats') {
    await renderBeats(page);
  } else if (mode === '--audio') {
    await synthesizeAudio(page);
  } else if (mode === '--full') {
    const wavPath = await synthesizeAudio(page);
    await renderFull(page, wavPath);
  }
  await browser.close();
}

main().catch((err) => { console.error(err); process.exit(1); });

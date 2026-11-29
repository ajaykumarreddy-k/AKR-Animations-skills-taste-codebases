import { hexToRgb } from './renderer.js';

export function buildZoomTimeline(gsap, cfg, S, fastBoxW) {
  const bgRgb = hexToRgb(cfg.bgColor || '#F4F4F4');
  const zoomList = cfg.zoomWords && cfg.zoomWords.length ? cfg.zoomWords : ['find', 'your'];
  const typeLen = Math.max(1, (cfg.typeWord || "Can't").length);

  // Extra time if user adds > 2 zoom words
  const extraZoom = Math.max(0, zoomList.length - 2) * 0.52;
  const duration = Number((4.767 + extraZoom).toFixed(3));

  const state = {
    S,
    bg: [bgRgb[0], bgRgb[1], bgRgb[2]],
    camera: { x: 0, y: 0, scale: 1 },
    think: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    fastLayers: Array.from({ length: 6 }, () => ({
      visible: 0, x: 0, y: 0, scale: 1, opacity: 1, boxW: fastBoxW, boxH: 172 * S,
    })),
    cant: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1, chars: 1, cursorVis: 1 },
    zoomWords: zoomList.map(() => ({ visible: 0, x: 0, y: 0, scale: 1, opacity: 1 })),
    iphone: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    happens: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
  };

  const tl = gsap.timeline({ paused: true });
  tl.to({}, { duration }, 0);

  // PHASE 1: THINK (0.00s – 0.56s)
  tl.set(state.think, { visible: 1, x: 0, y: 20 * S, scale: 0.78, opacity: 1 }, 0.0);
  tl.to(state.think, { y: 0, scale: 1.03, duration: 0.22, ease: 'power3.out' }, 0.0);
  tl.to(state.think, { y: -14 * S, scale: 1.0, duration: 0.34, ease: 'power1.out' }, 0.22);
  tl.set(state.think, { visible: 0 }, 0.56);

  // PHASE 2: FAST 6-layer cascade (0.56s – 1.70s)
  const baseX = 72 * S, baseY = 48 * S, stepX = -34 * S, stepY = -26 * S;
  state.fastLayers.forEach((layer, idx) => {
    tl.set(layer, { visible: 1, x: baseX + idx * stepX * 0.35, y: baseY + idx * stepY * 0.35, scale: 1, opacity: 1 }, 0.56);
    tl.to(layer, { x: baseX + idx * stepX + 26 * S, y: baseY + idx * stepY, duration: 0.26, ease: 'power3.out' }, 0.56);
    tl.to(layer, { x: baseX + idx * stepX + 54 * S, duration: 0.28, ease: 'none' }, 0.82);
  });

  const collapseTimes = [1.56, 1.44, 1.34, 1.24, 1.15, 1.08];
  state.fastLayers.forEach((layer, idx) => {
    if (idx > 0) {
      tl.to(layer, { x: baseX + 92 * S, y: baseY, duration: 0.14, ease: 'power2.in' }, collapseTimes[idx]);
      tl.set(layer, { visible: 0 }, collapseTimes[idx] + 0.14);
    } else {
      tl.to(layer, { x: baseX + 120 * S, duration: 0.46, ease: 'power2.out' }, 1.10);
      tl.set(layer, { visible: 0 }, 1.68);
    }
  });

  // PHASE 3: TYPEWRITER (1.96s – 2.68s)
  tl.set(state.cant, { visible: 1, x: 0, y: 0, scale: 1, opacity: 1, chars: 1, cursorVis: 1 }, 1.96);
  const charStep = 0.36 / Math.max(1, typeLen);
  for (let c = 2; c <= typeLen; c++) {
    tl.set(state.cant, { chars: c }, 1.96 + (c - 1) * charStep);
  }
  tl.set(state.cant, { cursorVis: 0 }, 2.46);

  // PHASE 4: EXTREME OVERSIZED ZOOM SEQUENCE (2.68s .. 3.70s + extraZoom)
  tl.to(state.cant, { x: 110 * S, y: 375 * S, scale: 4.9, duration: 0.20, ease: 'power3.out' }, 2.68);
  tl.to(state.cant, { x: 65 * S, y: 390 * S, scale: 5.2, duration: 0.24, ease: 'power1.inOut' }, 2.88);
  tl.set(state.cant, { visible: 0 }, 3.12);

  let cursorT = 2.68;
  zoomList.forEach((_, idx) => {
    const zw = state.zoomWords[idx];
    const isLast = idx === zoomList.length - 1;

    if (!isLast) {
      tl.set(zw, { visible: 1, x: 0, y: -190 * S, scale: 1.0, opacity: 1 }, cursorT);
      tl.to(zw, { x: -40 * S, y: -180 * S, scale: 1.5, duration: 0.24, ease: 'power2.in' }, cursorT + 0.26);
      tl.to(zw, { x: -820 * S, y: 185 * S, scale: 6.2, duration: 0.20, ease: 'power3.out' }, cursorT + 0.50);
      tl.to(zw, { x: -860 * S, y: 210 * S, scale: 6.4, duration: 0.32, ease: 'none' }, cursorT + 0.70);
      tl.set(zw, { visible: 0 }, cursorT + 1.02);
      cursorT += 0.44;
    } else {
      tl.set(zw, { visible: 1, x: 320 * S, y: -100 * S, scale: 0.35, opacity: 1 }, cursorT);
      tl.to(zw, { x: 95 * S, y: 18 * S, scale: 1.0, duration: 0.18, ease: 'power3.out' }, cursorT + 0.02);
      tl.to(zw, { y: 54 * S, duration: 0.32, ease: 'none' }, cursorT + 0.20);
      tl.to(zw, { y: 720 * S, scale: 1.08, duration: 0.16, ease: 'power2.in' }, cursorT + 0.52);
      tl.set(zw, { visible: 0 }, cursorT + 0.68);
    }
  });

  // PHASE 5: REVEAL WORD (e.g. "iPhone?")
  const p5Start = 3.58 + extraZoom;
  tl.set(state.iphone, { visible: 1, x: 0, y: -210 * S, scale: 0.42, opacity: 1 }, p5Start);
  tl.to(state.iphone, { x: 0, y: 0, scale: 1.0, duration: 0.22, ease: 'power3.out' }, p5Start + 0.10);
  tl.to(state.iphone, { scale: 1.03, duration: 0.38, ease: 'none' }, p5Start + 0.32);
  tl.set(state.iphone, { visible: 0 }, p5Start + 0.70);

  // PHASE 6: BLACK END CARD
  const p6Start = p5Start + 0.70;
  tl.set(state.bg, { 0: 0, 1: 0, 2: 0 }, p6Start);
  tl.set(state.happens, { visible: 1, x: 0, y: 0, scale: 1, opacity: 1 }, p6Start);

  return {
    timeline: tl,
    state,
    duration,
    seek(t) { tl.seek(Math.max(0, Math.min(duration, t)), false); },
    seekFrame(frameIndex, fps = 30) { this.seek(frameIndex / fps); },
  };
}

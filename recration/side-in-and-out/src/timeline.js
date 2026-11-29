import { createWordEl, createCharSpans } from './layout.js';
import { hexToRgb01 } from './renderer.js';

const W = 960;
const H = 540;

const easeInOutCubic = (p) => {
  const x = Math.max(0, Math.min(1, p));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function buildBeatRow(beat) {
  const row = document.createElement('div');
  row.className = `cz-row font-${beat.fontFamily || 'BebasNeue'}`;

  const mainSize = beat.fontFamily === 'InterDisplay' || beat.fontFamily === 'GoogleSans' ? 92 : 124;
  const subSize = Math.round(mainSize * 0.72);

  let preChars = [];
  let sufChars = [];
  if (beat.prefix) {
    const pre = createCharSpans(beat.prefix, { fontSize: subSize, color: beat.fontColor });
    row.appendChild(pre.wrap);
    preChars = pre.chars;
  }
  const main = createWordEl(beat.text || '', { fontSize: mainSize, color: beat.fontColor });
  row.appendChild(main);
  if (beat.suffix) {
    const suf = createCharSpans(beat.suffix, { fontSize: subSize, color: beat.fontColor });
    row.appendChild(suf.wrap);
    sufChars = suf.chars;
  }
  return { row, preChars, main, sufChars };
}

export function buildEditableTimeline(gsap, { stageRoot, glBg, cfg }) {
  const tl = gsap.timeline({ paused: true });

  const layerA = document.createElement('div');
  layerA.className = 'cz-layer';
  layerA.style.zIndex = '10';

  const layerB = document.createElement('div');
  layerB.className = 'cz-layer';
  layerB.style.zIndex = '12';

  stageRoot.appendChild(layerA);
  stageRoot.appendChild(layerB);

  const cycles = Math.max(1, Number(cfg.repeatCycles) || 1);
  const allBeats = [];
  for (let c = 0; c < cycles; c++) {
    for (const b of cfg.beats) allBeats.push({ ...b });
  }

  const segments = [];
  let curT = 0;
  let prevRowObj = null;
  let prevLayer = layerA;

  allBeats.forEach((beat, idx) => {
    const dur = Math.max(0.4, Number(beat.duration) || 0.8);
    const start = curT;
    const end = curT + dur;
    const targetLayer = idx % 2 === 0 ? layerA : layerB;
    const obj = buildBeatRow(beat);
    gsap.set(obj.row, { opacity: 0, force3D: true });
    targetLayer.appendChild(obj.row);

    const transDur = Math.min(0.36, dur * 0.48);
    const prevBeat = idx > 0 ? allBeats[idx - 1] : null;
    const bgAlpha = cfg.bgType !== 'none' ? 0.0 : 1.0;

    if (idx === 0) {
      tl.set(obj.row, { opacity: 1, x: -16, y: 0 }, start)
        .to(obj.row, { x: 14, duration: dur * 0.85, ease: 'power2.out' }, start);
    } else if (beat.transition === 'word-reveal') {
      tl.set(prevRowObj.row, { opacity: 0 }, start)
        .set(obj.row, { opacity: 1, x: 32, y: 0 }, start);
      gsap.set(obj.preChars, { opacity: 0, x: -12, skewX: -14 });
      gsap.set(obj.sufChars, { opacity: 0, x: 10, skewX: -16 });
      tl.to(obj.row, { x: 0, duration: Math.min(0.65, dur * 0.7), ease: 'power3.out' }, start);
      obj.preChars.forEach((ch, ci) => {
        tl.to(ch, { opacity: 1, x: 0, skewX: 0, duration: 0.16, ease: 'power3.out' }, start + 0.02 + ci * 0.04);
      });
      const sufStart = start + 0.14;
      const step = Math.min(0.062, (dur * 0.68) / Math.max(1, obj.sufChars.length));
      obj.sufChars.forEach((ch, ci) => {
        tl.to(ch, { opacity: 1, x: 0, skewX: 0, duration: 0.15, ease: 'power3.out' }, sufStart + ci * step);
      });
    } else if (beat.transition === 'rtl') {
      tl.set(obj.row, { opacity: 1, x: 0, y: 0 }, start)
        .set(prevRowObj.row, { opacity: 0 }, start + transDur);
    } else if (beat.transition === 'ltr') {
      tl.set(obj.row, { opacity: 1, x: -160, y: 0 }, start)
        .to(prevRowObj.row, { x: 300, duration: transDur, ease: 'power3.inOut' }, start)
        .to(obj.row, { x: 0, duration: transDur, ease: 'power3.out' }, start + 0.02)
        .set(prevRowObj.row, { opacity: 0 }, start + transDur);
    } else if (beat.transition === 'top-down') {
      tl.set(obj.row, { opacity: 1, x: 0, y: -120 }, start)
        .to(prevRowObj.row, { y: 210, duration: transDur, ease: 'power3.inOut' }, start)
        .to(obj.row, { y: 0, duration: transDur, ease: 'power3.out' }, start + 0.02)
        .set(prevRowObj.row, { opacity: 0 }, start + transDur);
    } else {
      // 'fold' — 3D rotationX fold-flip
      tl.to(prevRowObj.row, {
        y: -38,
        rotationX: 82,
        skewX: -12,
        opacity: 0,
        duration: transDur * 0.9,
        ease: 'power2.in',
        transformPerspective: 700,
      }, start)
        .fromTo(obj.row, {
          opacity: 0,
          y: 38,
          rotationX: -82,
          skewX: 12,
          transformPerspective: 700,
        }, {
          opacity: 1,
          y: 0,
          rotationX: 0,
          skewX: 0,
          duration: transDur * 1.1,
          ease: 'power3.out',
          transformPerspective: 700,
        }, start + transDur * 0.25);
    }

    segments.push({
      start,
      end,
      transDur,
      transition: idx === 0 ? 'none' : beat.transition,
      bg: [...hexToRgb01(beat.bgColor), bgAlpha],
      prevBg: prevBeat ? [...hexToRgb01(prevBeat.bgColor), bgAlpha] : [...hexToRgb01(beat.bgColor), bgAlpha],
      targetLayer,
      prevLayer,
    });

    prevRowObj = obj;
    prevLayer = targetLayer;
    curT = end;
  });

  const totalDuration = curT;

  function renderBackground(t) {
    const seg = segments.find((s) => t >= s.start && t < s.end) || segments[segments.length - 1];
    if (!seg) return;

    const inTrans = t < seg.start + seg.transDur;
    if (inTrans && seg.transition === 'rtl') {
      const p = easeInOutCubic((t - seg.start) / seg.transDur);
      const wx = W * (1 - p);
      seg.prevLayer.style.zIndex = '10';
      seg.prevLayer.style.clipPath = `inset(0px ${(W - wx).toFixed(2)}px 0px 0px)`;
      seg.targetLayer.style.zIndex = '12';
      seg.targetLayer.style.clipPath = `inset(0px 0px 0px ${wx.toFixed(2)}px)`;
      glBg.render({ bg: seg.prevBg, wipeCol: seg.bg, wipeRect: [wx, 0, W - wx, H] });
    } else if (inTrans && seg.transition === 'ltr') {
      const p = easeInOutCubic((t - seg.start) / seg.transDur);
      const wx = W * p;
      seg.prevLayer.style.zIndex = '10';
      seg.prevLayer.style.clipPath = `inset(0px 0px 0px ${wx.toFixed(2)}px)`;
      seg.targetLayer.style.zIndex = '14';
      seg.targetLayer.style.clipPath = `inset(0px ${(W - wx).toFixed(2)}px 0px 0px)`;
      glBg.render({ bg: seg.prevBg, wipeCol: seg.bg, wipeRect: [0, 0, wx, H] });
    } else if (inTrans && seg.transition === 'top-down') {
      const p = easeInOutCubic((t - seg.start) / seg.transDur);
      const wy = H * p;
      seg.prevLayer.style.zIndex = '10';
      seg.prevLayer.style.clipPath = `inset(${wy.toFixed(2)}px 0px 0px 0px)`;
      seg.targetLayer.style.zIndex = '14';
      seg.targetLayer.style.clipPath = `inset(0px 0px ${(H - wy).toFixed(2)}px 0px)`;
      glBg.render({ bg: seg.prevBg, wipeCol: seg.bg, wipeRect: [0, 0, W, wy] });
    } else {
      layerA.style.zIndex = seg.targetLayer === layerA ? '12' : '10';
      layerB.style.zIndex = seg.targetLayer === layerB ? '12' : '10';
      layerA.style.clipPath = 'inset(0px 0px 0px 0px)';
      layerB.style.clipPath = 'inset(0px 0px 0px 0px)';
      glBg.render({ bg: seg.bg, wipeCol: seg.bg, wipeRect: [0, 0, 0, 0] });
    }
  }

  return { tl, renderBackground, duration: totalDuration };
}

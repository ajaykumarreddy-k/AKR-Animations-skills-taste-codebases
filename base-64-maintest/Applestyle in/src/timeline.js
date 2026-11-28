import { buildPhrase, createAppleLogoSvg } from './typography.js';

export const DURATION = 53.25;

const easeOutCubic = (p) => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
const easeInOutCubic = (p) => {
  const x = Math.max(0, Math.min(1, p));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export function buildAppleTimeline(gsap, { panels, imagery, glFront, glBack }) {
  const tl = gsap.timeline({ paused: true });

  function addTextPanel(id, parts, opts = {}) {
    const inset = Boolean(opts.inset);
    const p = panels.createPanel(id, {
      zIndex: opts.zIndex ?? 10,
      bg: opts.bg ?? '#F6F6F6',
      radius: inset ? 14 : (opts.radius ?? 0),
      x: opts.initX ?? (inset ? 4 : 0),
      y: opts.initY ?? (inset ? 4 : 0),
      w: opts.w ?? (inset ? 728 : 736),
      h: opts.h ?? (inset ? 406 : 414),
      opacity: opts.initOpacity ?? 0,
    });
    const { wrap, spans } = buildPhrase(parts, { weight: 500, ...opts });
    p.appendChild(wrap);
    if (opts.footnote) {
      const fn = document.createElement('div');
      fn.className = 'ty-footnote';
      fn.textContent = opts.footnote;
      p.appendChild(fn);
    }
    return { panel: p, wrap, spans };
  }

  const clipSchedule = [];
  function driveClip(start, end, clipName, layer = 'back', rectFn = { x: 0, y: 0, w: 736, h: 414 }) {
    clipSchedule.push({ start, end, clip: clipName, layer, rectFn });
  }

  // SECTION A — Product Introduction (0.00s - 6.64s)
  const pIntro = panels.createPanel('intro_bg', { zIndex: 5, bg: '#F6F6F6', radius: 0, opacity: 1 });
  const tMac = buildPhrase([{ text: 'MacBook Air' }], { fontSize: 52, weight: 500 });
  const tLean = buildPhrase([{ text: 'Lean.', blue: true }], { fontSize: 52, weight: 500 });
  const tMean = buildPhrase([{ text: 'Mean.', blue: true }], { fontSize: 52, weight: 500 });
  const tM3 = buildPhrase([{ text: 'M3 machine.', blue: true }], { fontSize: 52, weight: 500 });
  for (const x of [tMac, tLean, tMean, tM3]) {
    x.wrap.style.position = 'absolute';
    gsap.set(x.wrap, { opacity: 0, scale: 0.96 });
    pIntro.appendChild(x.wrap);
  }

  tl.to(tMac.wrap, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, 0.0)
    .to(tMac.wrap, { opacity: 0, duration: 0.14, ease: 'power2.in' }, 0.72)
    .to(tLean.wrap, { opacity: 1, scale: 1, duration: 0.20, ease: 'power2.out' }, 0.86)
    .to(tLean.wrap, { scale: 1.03, duration: 0.65, ease: 'none' }, 1.00)
    .to(tLean.wrap, { opacity: 0, duration: 0.12 }, 1.65)
    .to(tMean.wrap, { opacity: 1, scale: 1, duration: 0.20, ease: 'power2.out' }, 1.77)
    .to(tMean.wrap, { scale: 1.03, duration: 0.62, ease: 'none' }, 1.90)
    .to(tMean.wrap, { opacity: 0, duration: 0.12 }, 2.52)
    .to(tM3.wrap, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, 2.64)
    .to(tM3.wrap, { scale: 1.04, duration: 0.76, ease: 'none' }, 2.75)
    .to(tM3.wrap, { opacity: 0, duration: 0.14 }, 3.44)
    .set(pIntro, { opacity: 0 }, 3.56);

  driveClip(3.55, 6.64, 'intro_macbooks', 'back');

  // SECTION B — Two Perfect Sizes + Display & Color (6.64s - 18.89s)
  const sSizes = addTextPanel('sizes_text', [
    { text: 'Two' }, { text: 'perfect', blue: true }, { text: 'sizes' },
  ], { zIndex: 12, fontSize: 44, weight: 500 });
  gsap.set(sSizes.spans, { opacity: 0, y: 6 });
  tl.set(sSizes.panel, { opacity: 1 }, 6.64)
    .to(sSizes.spans[0], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 6.64)
    .to(sSizes.spans[1], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 6.86)
    .to(sSizes.spans[2], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 7.08)
    .set(sSizes.panel, { opacity: 0 }, 7.80);

  driveClip(7.80, 11.71, 'sizes_macbooks', 'back');

  const sRetina = addTextPanel('retina_text', [
    { text: 'Brilliant' }, { text: 'Liquid', blue: true }, { text: 'Retina', blue: true }, { text: 'display' },
  ], { zIndex: 12, fontSize: 42, weight: 500 });
  gsap.set(sRetina.spans, { opacity: 0, y: 6 });
  tl.set(sRetina.panel, { opacity: 1 }, 11.71)
    .to(sRetina.spans[0], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 11.72)
    .to(sRetina.spans[1], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 12.02)
    .to(sRetina.spans[2], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 12.22)
    .to(sRetina.spans[3], { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 12.44)
    .to(sRetina.wrap, { opacity: 0, duration: 0.30 }, 13.75)
    .set(sRetina.panel, { opacity: 0 }, 14.85);

  driveClip(13.00, 14.85, 'fashion_macbook', 'front');

  const sColor = addTextPanel('color_text', [
    { text: 'Amazing' }, { text: 'color', blue: true }, { text: 'and' }, { text: 'detail', blue: true },
  ], { zIndex: 12, fontSize: 42, weight: 500 });
  gsap.set(sColor.spans, { opacity: 0, y: 6 });
  tl.set(sColor.panel, { opacity: 1 }, 14.85)
    .to([sColor.spans[0], sColor.spans[1]], { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, 14.85)
    .to([sColor.spans[2], sColor.spans[3]], { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, 15.22)
    .set(sColor.panel, { opacity: 0 }, 16.65);

  driveClip(16.65, 19.00, 'fan_macbooks', 'back', (t) => {
    if (t < 18.62) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 18.62) / 0.36);
    return { x: 0, y: Math.round(-120 * p), w: 736, h: 414 };
  });

  // SECTION C — Supercharged by M3 (18.62s - 21.39s)
  const sSuper = addTextPanel('supercharged', [
    { text: 'Supercharged by', blue: true },
  ], { zIndex: 15, inset: true, fontSize: 64, weight: 500, initY: 414 });
  tl.set(sSuper.panel, { opacity: 1 }, 18.62)
    .to(sSuper.panel, { y: 4, duration: 0.36, ease: 'power3.out' }, 18.62)
    .to(sSuper.wrap, { scale: 1.03, duration: 0.90, ease: 'none' }, 19.00)
    .set(sSuper.panel, { opacity: 0 }, 20.09);

  driveClip(20.09, 21.39, 'm3_chip', 'back');

  // SECTION D — Apps run lightning fast + Battery Life (21.39s - 29.50s)
  const sApps = addTextPanel('apps_fast', [
    { text: 'Apps run' }, { text: 'lightning fast', blue: true },
  ], { zIndex: 14, fontSize: 44, weight: 500 });
  gsap.set(sApps.spans[1], { opacity: 0, x: 8 });
  tl.set(sApps.panel, { opacity: 1 }, 21.39)
    .to(sApps.spans[1], { opacity: 1, x: 0, duration: 0.24, ease: 'power2.out' }, 21.82)
    .set(sApps.panel, { opacity: 0 }, 23.06);

  driveClip(23.06, 23.86, 'apps_game', 'back');
  driveClip(23.86, 25.30, 'apps_jazz', 'back', (t) => {
    if (t < 24.92) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 24.92) / 0.36);
    return { x: Math.round(-732 * p), y: 0, w: 736, h: 414 };
  });

  const sBat = addTextPanel('battery', [
    { text: 'Up to' }, { text: '14' }, { text: 'hours battery life' },
  ], {
    zIndex: 14,
    inset: true,
    fontSize: 42,
    weight: 500,
    initX: 736,
    footnote: 'Battery life varies by use and configuration.',
  });
  gsap.set(sBat.spans[2], { opacity: 0 });
  const batProxy = { num: 14 };
  tl.set(sBat.panel, { opacity: 1 }, 24.92)
    .to(sBat.panel, { x: 4, duration: 0.36, ease: 'power3.out' }, 24.92)
    .to(batProxy, {
      num: 18,
      duration: 0.55,
      ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(batProxy.num);
        sBat.spans[1].textContent = String(v);
        if (v >= 18) sBat.spans[1].classList.add('ty-blue');
        else sBat.spans[1].classList.remove('ty-blue');
      },
    }, 25.18)
    .to(sBat.spans[2], { opacity: 1, duration: 0.20, ease: 'power2.out' }, 25.40)
    .to(sBat.wrap, { opacity: 0, duration: 0.25 }, 27.00)
    .set(sBat.panel, { opacity: 0 }, 28.90);

  driveClip(26.20, 29.50, 'battery_editor', 'front');

  const sAdv = addTextPanel('adv_camera', [
    { text: 'Advanced', blue: true }, { text: 'camera' },
  ], { zIndex: 25, inset: true, fontSize: 62, weight: 500, initY: 414 });
  sAdv.panel.style.justifyContent = 'flex-start';
  gsap.set(sAdv.wrap, { y: 24 });
  tl.set(sAdv.panel, { opacity: 1 }, 28.90)
    .to(sAdv.panel, { y: 332, duration: 0.30, ease: 'power3.out' }, 28.90)
    .to(sAdv.panel, { y: 4, duration: 0.32, ease: 'power3.inOut' }, 29.20)
    .to(sAdv.wrap, { y: 170, duration: 0.32, ease: 'power3.inOut' }, 29.20)
    .to(sAdv.panel, { x: -736, duration: 0.36, ease: 'power3.inOut' }, 29.50)
    .set(sAdv.panel, { opacity: 0 }, 29.90);

  // SECTION E — Camera & Spatial Audio (29.50s - 38.94s)
  const sSound = addTextPanel('and_sound', [
    { text: 'and sound', blue: true },
  ], { zIndex: 18, inset: true, fontSize: 54, weight: 500, initX: 736 });
  tl.set(sSound.panel, { opacity: 1 }, 29.50)
    .to(sSound.panel, { x: 4, duration: 0.36, ease: 'power3.out' }, 29.50)
    .to(sSound.panel, { x: -736, duration: 0.36, ease: 'power3.inOut' }, 30.88)
    .set(sSound.panel, { opacity: 0 }, 31.26);

  driveClip(30.88, 32.63, 'camera_notch', 'back', (t) => {
    if (t < 31.24) {
      const p = easeInOutCubic((t - 30.88) / 0.36);
      return { x: Math.round(736 * (1 - p)), y: 0, w: 736, h: 414 };
    }
    return { x: 0, y: 0, w: 736, h: 414 };
  });

  const sFT = addTextPanel('facetime_text', [
    { text: '1080p' }, { text: 'FaceTime', blue: true }, { text: 'HD camera' },
  ], { zIndex: 14, fontSize: 44, weight: 500 });
  gsap.set(sFT.spans[2], { opacity: 0, x: 8 });
  tl.set(sFT.panel, { opacity: 1 }, 32.63)
    .fromTo([sFT.spans[0], sFT.spans[1]], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.20 }, 32.63)
    .to(sFT.spans[2], { opacity: 1, x: 0, duration: 0.22, ease: 'power2.out' }, 33.10)
    .set(sFT.panel, { opacity: 0 }, 34.17);

  driveClip(34.17, 35.34, 'facetime_call', 'back', (t) => {
    if (t < 34.95) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 34.95) / 0.36);
    return { x: Math.round(-732 * p), y: 0, w: 736, h: 414 };
  });

  const sSpatial = addTextPanel('spatial_text', [
    { text: 'Immersive sound with' }, { text: 'Spatial Audio', blue: true },
  ], { zIndex: 18, inset: true, fontSize: 38, weight: 500, initX: 736 });
  gsap.set(sSpatial.spans[1], { opacity: 0 });
  tl.set(sSpatial.panel, { opacity: 1 }, 34.95)
    .to(sSpatial.panel, { x: 4, duration: 0.36, ease: 'power3.out' }, 34.95)
    .to(sSpatial.spans[1], { opacity: 1, duration: 0.22 }, 35.75)
    .set(sSpatial.panel, { opacity: 0 }, 37.07);

  driveClip(37.07, 39.26, 'spatial_audio', 'back');

  // SECTION F — Connectivity & Ports (38.90s - 46.11s)
  const sConn = addTextPanel('connections', [
    { text: 'Fast, easy connections', blue: true },
  ], { zIndex: 18, inset: true, fontSize: 58, weight: 500, initY: 414 });
  tl.set(sConn.panel, { opacity: 1 }, 38.90)
    .to(sConn.panel, { y: 4, duration: 0.34, ease: 'power3.out' }, 38.90)
    .to(sConn.wrap, { scale: 1.03, duration: 0.85, ease: 'none' }, 39.25)
    .set(sConn.panel, { opacity: 0 }, 40.14);

  const pPortsBg = panels.createPanel('ports_bg', { zIndex: 6, bg: '#F6F6F6', radius: 0, opacity: 0 });
  tl.set(pPortsBg, { opacity: 1 }, 40.14)
    .set(pPortsBg, { opacity: 0 }, 43.28);

  const sTB = addTextPanel('thunderbolt', [
    { text: 'Two' }, { text: 'Thunderbolt', blue: true }, { text: 'ports' },
  ], { zIndex: 16, bg: 'transparent', radius: 0, fontSize: 44, weight: 500 });
  sTB.wrap.style.marginBottom = '56px';
  gsap.set(sTB.wrap, { opacity: 0, y: 12 });
  tl.set(sTB.panel, { opacity: 1 }, 40.14)
    .to(sTB.wrap, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }, 40.28)
    .set(sTB.panel, { opacity: 0 }, 41.52);
  driveClip(40.14, 41.86, 'ports_tb', 'back', (t) => {
    if (t < 41.52) return { x: 0, y: 235, w: 736, h: 179 };
    const p = easeInOutCubic((t - 41.52) / 0.34);
    return { x: Math.round(736 * p), y: 235, w: 736, h: 179 };
  });

  const sJack = addTextPanel('headphone_jack', [
    { text: 'Headphone', blue: true }, { text: 'jack' },
  ], { zIndex: 16, bg: 'transparent', radius: 0, fontSize: 44, weight: 500 });
  sJack.wrap.style.marginTop = '48px';
  gsap.set(sJack.wrap, { opacity: 0, y: -10 });
  tl.set(sJack.panel, { opacity: 1 }, 41.52)
    .to(sJack.wrap, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }, 41.62)
    .to(sJack.panel, { x: -732, duration: 0.34, ease: 'power3.out' }, 42.94)
    .set(sJack.panel, { opacity: 0 }, 43.30);
  driveClip(41.52, 43.28, 'ports_jack', 'back', (t) => {
    if (t < 41.86) {
      const p = easeInOutCubic((t - 41.52) / 0.34);
      return { x: Math.round(-736 * (1 - p)), y: 0, w: 736, h: 185 };
    }
    if (t >= 42.94) {
      const p = easeOutCubic((t - 42.94) / 0.34);
      return { x: Math.round(-732 * p), y: 0, w: 736, h: 185 };
    }
    return { x: 0, y: 0, w: 736, h: 185 };
  });

  const sMagText = addTextPanel('magsafe_text', [
    { text: 'MagSafe', blue: true }, { text: 'charging' },
  ], { zIndex: 18, inset: true, fontSize: 44, weight: 500, initX: 736 });
  tl.set(sMagText.panel, { opacity: 1 }, 42.94)
    .to(sMagText.panel, { x: 4, duration: 0.34, ease: 'power3.out' }, 42.94)
    .to(sMagText.panel, { x: -736, duration: 0.36, ease: 'power3.inOut' }, 44.36)
    .set(sMagText.panel, { opacity: 0 }, 44.74);

  driveClip(44.36, 46.30, 'ports_magsafe', 'back', (t) => {
    if (t < 44.72) {
      const p = easeInOutCubic((t - 44.36) / 0.36);
      return { x: Math.round(736 * (1 - p)), y: 0, w: 736, h: 414 };
    }
    return { x: 0, y: 0, w: 736, h: 414 };
  });

  // SECTION G — Final Product Reveal & Apple Logo (45.98s - 53.25s)
  const sFinalMac = addTextPanel('final_macbook', [
    { text: 'MacBook Air' },
  ], { zIndex: 18, inset: true, fontSize: 52, weight: 500, initY: 414 });
  tl.set(sFinalMac.panel, { opacity: 1 }, 45.98)
    .to(sFinalMac.panel, { y: 4, duration: 0.32, ease: 'power3.out' }, 45.98)
    .to(sFinalMac.wrap, { scale: 1.14, duration: 1.40, ease: 'power1.inOut' }, 46.30)
    .set(sFinalMac.panel, { opacity: 0 }, 47.75);

  driveClip(47.75, 48.95, 'closing_kbd', 'back');
  driveClip(48.95, 51.45, 'closing_macbooks', 'back');

  const pLogo = panels.createPanel('apple_logo_end', { zIndex: 20, bg: '#F5F5F5', radius: 0, opacity: 0 });
  const logoSvg = createAppleLogoSvg(86);
  pLogo.appendChild(logoSvg);
  tl.set(pLogo, { opacity: 1 }, 51.45)
    .fromTo(logoSvg, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'power2.out' }, 51.45);

  function renderHardware(t) {
    glBack.clear();
    glFront.clear();
    for (const item of clipSchedule) {
      if (t >= item.start && t < item.end) {
        const img = imagery.getFrameByTime(item.clip, t);
        const target = item.layer === 'front' ? glFront : glBack;
        const rect = typeof item.rectFn === 'function' ? item.rectFn(t) : item.rectFn;
        target.drawImage(img, { ...rect, alpha: 1 });
      }
    }
  }

  return { tl, renderHardware };
}

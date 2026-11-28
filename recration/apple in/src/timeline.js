import { buildPhrase, parseAccentPhrase, createAppleLogoSvg } from './typography.js';

export const DURATION = 53.25;

const easeOutCubic = (p) => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
const easeInOutCubic = (p) => {
  const x = Math.max(0, Math.min(1, p));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export function buildAppleTimeline(gsap, { panels, imagery, glFront, glBack, cfg }) {
  const tl = gsap.timeline({ paused: true });
  const { theme, texts } = cfg;
  const hasCustomBg = theme.bgType === 'image' || theme.bgType === 'video';
  const flatBg = hasCustomBg ? 'transparent' : theme.panelBg;
  const cardBg = hasCustomBg ? 'rgba(246, 246, 246, 0.88)' : theme.panelBg;

  function addTextPanel(id, phraseInput, opts = {}) {
    const inset = Boolean(opts.inset);
    const parts = Array.isArray(phraseInput) ? phraseInput : parseAccentPhrase(phraseInput);
    const p = panels.createPanel(id, {
      zIndex: opts.zIndex ?? 10,
      bg: opts.bg ?? (inset ? cardBg : flatBg),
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

  function revealWords(spans, startT, step = 0.2) {
    if (!spans || spans.length === 0) return;
    gsap.set(spans, { opacity: 0, y: 6 });
    spans.forEach((sp, i) => {
      tl.to(sp, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, startT + i * step);
    });
  }

  const clipSchedule = [];
  function driveClip(start, end, clipName, layer = 'back', rectFn = { x: 0, y: 0, w: 736, h: 414 }) {
    clipSchedule.push({ start, end, clip: clipName, layer, rectFn });
  }

  // SECTION A — Product Introduction (0.00s - 6.64s)
  const pIntro = panels.createPanel('intro_bg', { zIndex: 5, bg: flatBg, radius: 0, opacity: 1 });
  const tMac = buildPhrase(parseAccentPhrase(texts.intro1), { fontSize: 52, weight: 500 });
  const tLean = buildPhrase(parseAccentPhrase(texts.intro2), { fontSize: 52, weight: 500 });
  const tMean = buildPhrase(parseAccentPhrase(texts.intro3), { fontSize: 52, weight: 500 });
  const tM3 = buildPhrase(parseAccentPhrase(texts.intro4), { fontSize: 52, weight: 500 });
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
  const sSizes = addTextPanel('sizes_text', texts.sizes, { zIndex: 12, fontSize: 44, weight: 500 });
  tl.set(sSizes.panel, { opacity: 1 }, 6.64).set(sSizes.panel, { opacity: 0 }, 7.80);
  revealWords(sSizes.spans, 6.64, 0.22);

  driveClip(7.80, 11.71, 'sizes_macbooks', 'back');

  const sRetina = addTextPanel('retina_text', texts.retina, { zIndex: 12, fontSize: 42, weight: 500 });
  tl.set(sRetina.panel, { opacity: 1 }, 11.71)
    .to(sRetina.wrap, { opacity: 0, duration: 0.30 }, 13.75)
    .set(sRetina.panel, { opacity: 0 }, 14.85);
  revealWords(sRetina.spans, 11.72, 0.24);

  driveClip(13.00, 14.85, 'fashion_macbook', 'front');

  const sColor = addTextPanel('color_text', texts.color, { zIndex: 12, fontSize: 42, weight: 500 });
  tl.set(sColor.panel, { opacity: 1 }, 14.85).set(sColor.panel, { opacity: 0 }, 16.65);
  revealWords(sColor.spans, 14.85, 0.16);

  driveClip(16.65, 19.00, 'fan_macbooks', 'back', (t) => {
    if (t < 18.62) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 18.62) / 0.36);
    return { x: 0, y: Math.round(-120 * p), w: 736, h: 414 };
  });

  // SECTION C — Supercharged by M3 (18.62s - 21.39s)
  const sSuper = addTextPanel('supercharged', texts.supercharged, { zIndex: 15, inset: true, fontSize: 64, weight: 500, initY: 414 });
  tl.set(sSuper.panel, { opacity: 1 }, 18.62)
    .to(sSuper.panel, { y: 4, duration: 0.36, ease: 'power3.out' }, 18.62)
    .to(sSuper.wrap, { scale: 1.03, duration: 0.90, ease: 'none' }, 19.00)
    .set(sSuper.panel, { opacity: 0 }, 20.09);

  driveClip(20.09, 21.39, 'm3_chip', 'back');

  // SECTION D — Apps run lightning fast + Battery Life (21.39s - 29.50s)
  const sApps = addTextPanel('apps_fast', texts.apps, { zIndex: 14, fontSize: 44, weight: 500 });
  const appSplit = Math.min(2, Math.max(1, Math.floor(sApps.spans.length / 2)));
  const appTail = sApps.spans.slice(appSplit);
  if (appTail.length) gsap.set(appTail, { opacity: 0, x: 8 });
  tl.set(sApps.panel, { opacity: 1 }, 21.39)
    .to(appTail, { opacity: 1, x: 0, duration: 0.24, ease: 'power2.out' }, 21.82)
    .set(sApps.panel, { opacity: 0 }, 23.06);

  driveClip(23.06, 23.86, 'apps_game', 'back');
  driveClip(23.86, 25.30, 'apps_jazz', 'back', (t) => {
    if (t < 24.92) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 24.92) / 0.36);
    return { x: Math.round(-732 * p), y: 0, w: 736, h: 414 };
  });

  const batStart = Number(texts.batStart) || 14;
  const batEnd = Number(texts.batEnd) || 18;
  const sBat = addTextPanel('battery', [
    ...parseAccentPhrase(texts.batPrefix),
    { text: String(batStart), blue: false },
    ...parseAccentPhrase(texts.batSuffix),
  ], {
    zIndex: 14,
    inset: true,
    fontSize: 42,
    weight: 500,
    initX: 736,
    footnote: texts.batFootnote,
  });
  const numIdx = parseAccentPhrase(texts.batPrefix).length;
  const batTail = sBat.spans.slice(numIdx + 1);
  if (batTail.length) gsap.set(batTail, { opacity: 0 });
  const batProxy = { num: batStart };
  tl.set(sBat.panel, { opacity: 1 }, 24.92)
    .to(sBat.panel, { x: 4, duration: 0.36, ease: 'power3.out' }, 24.92)
    .to(batProxy, {
      num: batEnd,
      duration: 0.55,
      ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(batProxy.num);
        if (sBat.spans[numIdx]) {
          sBat.spans[numIdx].textContent = String(v);
          if (v === batEnd) sBat.spans[numIdx].classList.add('ty-blue');
          else sBat.spans[numIdx].classList.remove('ty-blue');
        }
      },
    }, 25.18)
    .to(batTail, { opacity: 1, duration: 0.20, ease: 'power2.out' }, 25.40)
    .to(sBat.wrap, { opacity: 0, duration: 0.25 }, 27.00)
    .set(sBat.panel, { opacity: 0 }, 28.90);

  driveClip(26.20, 29.50, 'battery_editor', 'front');

  const sAdv = addTextPanel('adv_camera', texts.advCamera, { zIndex: 25, inset: true, fontSize: 62, weight: 500, initY: 414 });
  sAdv.panel.style.justifyContent = 'flex-start';
  gsap.set(sAdv.wrap, { y: 24 });
  tl.set(sAdv.panel, { opacity: 1 }, 28.90)
    .to(sAdv.panel, { y: 332, duration: 0.30, ease: 'power3.out' }, 28.90)
    .to(sAdv.panel, { y: 4, duration: 0.32, ease: 'power3.inOut' }, 29.20)
    .to(sAdv.wrap, { y: 170, duration: 0.32, ease: 'power3.inOut' }, 29.20)
    .to(sAdv.panel, { x: -736, duration: 0.36, ease: 'power3.inOut' }, 29.50)
    .set(sAdv.panel, { opacity: 0 }, 29.90);

  // SECTION E — Camera & Spatial Audio (29.50s - 38.94s)
  const sSound = addTextPanel('and_sound', texts.andSound, { zIndex: 18, inset: true, fontSize: 54, weight: 500, initX: 736 });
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

  const sFT = addTextPanel('facetime_text', texts.facetime, { zIndex: 14, fontSize: 44, weight: 500 });
  const ftHead = sFT.spans.slice(0, 2);
  const ftTail = sFT.spans.slice(2);
  if (ftHead.length) gsap.set(ftHead, { opacity: 0, y: 8 });
  if (ftTail.length) gsap.set(ftTail, { opacity: 0, x: 8 });
  tl.set(sFT.panel, { opacity: 1 }, 32.63)
    .to(ftHead, { opacity: 1, y: 0, duration: 0.20 }, 32.63)
    .to(ftTail, { opacity: 1, x: 0, duration: 0.22, ease: 'power2.out' }, 33.10)
    .set(sFT.panel, { opacity: 0 }, 34.17);

  driveClip(34.17, 35.34, 'facetime_call', 'back', (t) => {
    if (t < 34.95) return { x: 0, y: 0, w: 736, h: 414 };
    const p = easeOutCubic((t - 34.95) / 0.36);
    return { x: Math.round(-732 * p), y: 0, w: 736, h: 414 };
  });

  const sSpatial = addTextPanel('spatial_text', texts.spatial, { zIndex: 18, inset: true, fontSize: 38, weight: 500, initX: 736 });
  const spTail = sSpatial.spans.slice(Math.max(1, sSpatial.spans.length - 2));
  if (spTail.length) gsap.set(spTail, { opacity: 0 });
  tl.set(sSpatial.panel, { opacity: 1 }, 34.95)
    .to(sSpatial.panel, { x: 4, duration: 0.36, ease: 'power3.out' }, 34.95)
    .to(spTail, { opacity: 1, duration: 0.22 }, 35.75)
    .set(sSpatial.panel, { opacity: 0 }, 37.07);

  driveClip(37.07, 39.26, 'spatial_audio', 'back');

  // SECTION F — Connectivity & Ports (38.90s - 46.11s)
  const sConn = addTextPanel('connections', texts.connections, { zIndex: 18, inset: true, fontSize: 58, weight: 500, initY: 414 });
  tl.set(sConn.panel, { opacity: 1 }, 38.90)
    .to(sConn.panel, { y: 4, duration: 0.34, ease: 'power3.out' }, 38.90)
    .to(sConn.wrap, { scale: 1.03, duration: 0.85, ease: 'none' }, 39.25)
    .set(sConn.panel, { opacity: 0 }, 40.14);

  const pPortsBg = panels.createPanel('ports_bg', { zIndex: 6, bg: flatBg, radius: 0, opacity: 0 });
  tl.set(pPortsBg, { opacity: 1 }, 40.14).set(pPortsBg, { opacity: 0 }, 43.28);

  const sTB = addTextPanel('thunderbolt', texts.thunderbolt, { zIndex: 16, bg: 'transparent', radius: 0, fontSize: 44, weight: 500 });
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

  const sJack = addTextPanel('headphone_jack', texts.headphone, { zIndex: 16, bg: 'transparent', radius: 0, fontSize: 44, weight: 500 });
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

  const sMagText = addTextPanel('magsafe_text', texts.magsafe, { zIndex: 18, inset: true, fontSize: 44, weight: 500, initX: 736 });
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

  // SECTION G — Final Product Reveal & End Logo (45.98s - 53.25s)
  const sFinalMac = addTextPanel('final_macbook', texts.closingBrand, { zIndex: 18, inset: true, fontSize: 52, weight: 500, initY: 414 });
  tl.set(sFinalMac.panel, { opacity: 1 }, 45.98)
    .to(sFinalMac.panel, { y: 4, duration: 0.32, ease: 'power3.out' }, 45.98)
    .to(sFinalMac.wrap, { scale: 1.14, duration: 1.40, ease: 'power1.inOut' }, 46.30)
    .set(sFinalMac.panel, { opacity: 0 }, 47.75);

  driveClip(47.75, 48.95, 'closing_kbd', 'back');
  driveClip(48.95, 51.45, 'closing_macbooks', 'back');

  const pLogo = panels.createPanel('apple_logo_end', { zIndex: 20, bg: flatBg, radius: 0, opacity: 0 });
  if (texts.showEndLogo) {
    let logoEl;
    if (texts.customLogoUrl) {
      logoEl = document.createElement('img');
      logoEl.src = texts.customLogoUrl;
      logoEl.style.maxWidth = '140px';
      logoEl.style.maxHeight = '100px';
      logoEl.style.objectFit = 'contain';
    } else {
      logoEl = createAppleLogoSvg(86, [theme.accentStart, theme.accentMid, theme.accentEnd]);
    }
    pLogo.appendChild(logoEl);
    tl.set(pLogo, { opacity: 1 }, 51.45)
      .fromTo(logoEl, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'power2.out' }, 51.45);
  } else {
    tl.set(pLogo, { opacity: 1 }, 51.45);
  }

  function getActiveSources(t) {
    const active = [];
    for (const item of clipSchedule) {
      if (t >= item.start && t < item.end) {
        const src = imagery.getSourceByTime(item.clip, t, t - item.start);
        if (src) active.push({ item, src });
      }
    }
    return active;
  }

  function renderHardware(t) {
    glBack.clear();
    glFront.clear();
    for (const { item, src } of getActiveSources(t)) {
      const target = item.layer === 'front' ? glFront : glBack;
      const rect = typeof item.rectFn === 'function' ? item.rectFn(t) : item.rectFn;
      target.drawSource(src, { ...rect, alpha: 1 });
    }
  }

  return { tl, renderHardware, getActiveSources };
}

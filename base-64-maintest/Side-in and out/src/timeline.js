import { createWordEl, createCharSpans } from './layout.js';

export const DURATION = 10.40;
const CYCLE = 5.20;
const LIME = '#CFFD00';

const easeInOutCubic = (p) => {
  const x = Math.max(0, Math.min(1, p));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export function buildConceptzillaTimeline(gsap, { stageRoot, glBg }) {
  const tl = gsap.timeline({ paused: true });

  const layerA = document.createElement('div');
  layerA.className = 'cz-layer';
  layerA.style.zIndex = '10';

  const layerB = document.createElement('div');
  layerB.className = 'cz-layer';
  layerB.style.zIndex = '12';

  stageRoot.appendChild(layerA);
  stageRoot.appendChild(layerB);

  function buildCycle(offset) {
    const wZilla = createWordEl('CONCEPTZILLA', { fontSize: 108, color: LIME });
    const wConceptClip = createWordEl('CONCEPT', { fontSize: 108, color: '#000000' });

    const ideaRow = document.createElement('div');
    ideaRow.className = 'cz-idea-row';
    const wA = createCharSpans('A', { fontSize: 78, color: '#000000' });
    const wConceptMain = createWordEl('CONCEPT', { fontSize: 108, color: '#000000' });
    wConceptMain.style.position = 'relative';
    const wRest = createCharSpans('IS AN IDEA', { fontSize: 78, color: '#000000' });
    ideaRow.appendChild(wA.wrap);
    ideaRow.appendChild(wConceptMain);
    ideaRow.appendChild(wRest.wrap);

    const wWrapped = createWordEl('WRAPPED', { fontSize: 102, color: '#FFFFFF', className: 'cz-narrow' });
    const wIn = createWordEl('IN', { fontSize: 102, color: '#000000', className: 'cz-narrow' });

    const designRow = document.createElement('div');
    designRow.className = 'cz-design-row';
    const dA = createWordEl('A', { fontSize: 76, color: '#FFFFFF', className: 'cz-narrow' });
    dA.style.position = 'relative';
    const dDesign = createWordEl('DESIGN', { fontSize: 102, color: '#FFFFFF', className: 'cz-narrow' });
    dDesign.style.position = 'relative';
    designRow.appendChild(dA);
    designRow.appendChild(dDesign);

    const wZillaReturn = createWordEl('CONCEPTZILLA', { fontSize: 108, color: LIME });

    for (const el of [wZilla, wWrapped, designRow, wZillaReturn]) {
      gsap.set(el, { opacity: 0, force3D: true });
      layerA.appendChild(el);
    }
    for (const el of [wConceptClip, ideaRow, wIn]) {
      gsap.set(el, { opacity: 0, force3D: true });
      layerB.appendChild(el);
    }

    const t0 = offset;

    // --- PHASE 1: CONCEPTZILLA -> CONCEPT (0.00 - 0.58s) ---
    tl.set(wZilla, { opacity: 1, x: offset === 0 ? -14 : 0 }, t0)
      .to(wZilla, { x: 12, duration: 0.52, ease: 'power2.out' }, t0)
      .set(wConceptClip, { opacity: 1, x: 0 }, t0 + 0.22)
      .set(wZilla, { opacity: 0 }, t0 + 0.58);

    // --- PHASE 2: CONCEPT -> A CONCEPT IS AN IDEA (0.62 - 1.98s) ---
    tl.set(wConceptClip, { opacity: 0 }, t0 + 0.94)
      .set(ideaRow, { opacity: 1, x: 32, y: 0 }, t0 + 0.94);

    gsap.set(wA.chars, { opacity: 0, x: -12, skewX: -14 });
    gsap.set(wRest.chars, { opacity: 0, x: 10, skewX: -16 });

    tl.to(ideaRow, { x: 0, duration: 0.68, ease: 'power3.out' }, t0 + 0.96)
      .to(wA.chars, { opacity: 1, x: 0, skewX: 0, duration: 0.18, ease: 'power3.out' }, t0 + 0.98);

    wRest.chars.forEach((ch, idx) => {
      tl.to(ch, {
        opacity: 1,
        x: 0,
        skewX: 0,
        duration: 0.16,
        ease: 'power3.out',
      }, t0 + 1.10 + idx * 0.062);
    });

    // --- PHASE 3: WRAPPED (Top-Down Black Wipe, 1.98 - 2.74s) ---
    tl.set(wWrapped, { opacity: 1, x: 0, y: -115 }, t0 + 1.98)
      .to(ideaRow, { y: 195, duration: 0.34, ease: 'power3.inOut' }, t0 + 1.98)
      .to(wWrapped, { y: 0, duration: 0.34, ease: 'power3.out' }, t0 + 2.00)
      .set(ideaRow, { opacity: 0 }, t0 + 2.34);

    // --- PHASE 4: IN (Left-to-Right White Wipe, 2.74 - 3.64s) ---
    tl.set(wIn, { opacity: 1, x: -140, y: 0 }, t0 + 2.74)
      .to(wWrapped, { x: 270, duration: 0.36, ease: 'power3.inOut' }, t0 + 2.74)
      .to(wIn, { x: 0, duration: 0.36, ease: 'power3.out' }, t0 + 2.76)
      .set(wWrapped, { opacity: 0 }, t0 + 3.12);

    // --- PHASE 5: A DESIGN (Top-Down Black Wipe, 3.64 - 4.46s) ---
    tl.set(designRow, { opacity: 1, x: 0, y: -115, rotationX: 0, skewX: 0, scaleY: 1, transformPerspective: 700 }, t0 + 3.64)
      .to(wIn, { y: 195, duration: 0.34, ease: 'power3.inOut' }, t0 + 3.64)
      .to(designRow, { y: 0, duration: 0.34, ease: 'power3.out' }, t0 + 3.66)
      .set(wIn, { opacity: 0 }, t0 + 4.00);

    // --- PHASE 6: A DESIGN -> CONCEPTZILLA (Smooth 3D Fold-Flip, 4.46 - 5.20s) ---
    tl.to(designRow, {
      y: -36,
      rotationX: 82,
      skewX: -12,
      opacity: 0,
      duration: 0.34,
      ease: 'power2.in',
      transformPerspective: 700,
    }, t0 + 4.46)
      .fromTo(wZillaReturn, {
        opacity: 0,
        y: 36,
        rotationX: -82,
        skewX: 12,
        transformPerspective: 700,
      }, {
        opacity: 1,
        y: 0,
        rotationX: 0,
        skewX: 0,
        duration: 0.42,
        ease: 'power3.out',
        transformPerspective: 700,
      }, t0 + 4.58)
      .set(wZillaReturn, { opacity: offset === 0 ? 0 : 1 }, t0 + CYCLE);
  }

  buildCycle(0);
  buildCycle(CYCLE);

  // Pure stateless per-frame background & clipPath evaluation (zero wipe lag)
  function renderBackground(t) {
    const local = t >= CYCLE ? t - CYCLE : t;

    if (local >= 0.22 && local < 0.58) {
      const p = easeInOutCubic((local - 0.22) / 0.36);
      const wx = 720 * (1 - p);
      layerA.style.zIndex = '10';
      layerA.style.clipPath = `inset(0px ${(720 - wx).toFixed(2)}px 0px 0px)`;
      layerB.style.zIndex = '12';
      layerB.style.clipPath = `inset(0px 0px 0px ${wx.toFixed(2)}px)`;
      glBg.render({ bg: [0, 0, 0], wipeCol: [1, 1, 1], wipeRect: [wx, 0, 720 - wx, 540] });
    } else if (local >= 0.58 && local < 1.98) {
      layerA.style.zIndex = '10';
      layerA.style.clipPath = 'inset(0px 0px 0px 0px)';
      layerB.style.zIndex = '12';
      layerB.style.clipPath = 'inset(0px 0px 0px 0px)';
      glBg.render({ bg: [1, 1, 1], wipeCol: [1, 1, 1], wipeRect: [0, 0, 0, 0] });
    } else if (local >= 1.98 && local < 2.34) {
      const p = easeInOutCubic((local - 1.98) / 0.36);
      const wy = 540 * p;
      layerA.style.zIndex = '14';
      layerA.style.clipPath = `inset(0px 0px ${(540 - wy).toFixed(2)}px 0px)`;
      layerB.style.zIndex = '12';
      layerB.style.clipPath = `inset(${wy.toFixed(2)}px 0px 0px 0px)`;
      glBg.render({ bg: [1, 1, 1], wipeCol: [0, 0, 0], wipeRect: [0, 0, 720, wy] });
    } else if (local >= 2.34 && local < 2.74) {
      layerA.style.zIndex = '10';
      layerA.style.clipPath = 'inset(0px 0px 0px 0px)';
      layerB.style.zIndex = '12';
      layerB.style.clipPath = 'inset(0px 0px 0px 0px)';
      glBg.render({ bg: [0, 0, 0], wipeCol: [0, 0, 0], wipeRect: [0, 0, 0, 0] });
    } else if (local >= 2.74 && local < 3.12) {
      const p = easeInOutCubic((local - 2.74) / 0.38);
      const wx = 720 * p;
      layerA.style.zIndex = '10';
      layerA.style.clipPath = `inset(0px 0px 0px ${wx.toFixed(2)}px)`;
      layerB.style.zIndex = '14';
      layerB.style.clipPath = `inset(0px ${(720 - wx).toFixed(2)}px 0px 0px)`;
      glBg.render({ bg: [0, 0, 0], wipeCol: [1, 1, 1], wipeRect: [0, 0, wx, 540] });
    } else if (local >= 3.12 && local < 3.64) {
      layerA.style.zIndex = '10';
      layerA.style.clipPath = 'inset(0px 0px 0px 0px)';
      layerB.style.zIndex = '12';
      layerB.style.clipPath = 'inset(0px 0px 0px 0px)';
      glBg.render({ bg: [1, 1, 1], wipeCol: [1, 1, 1], wipeRect: [0, 0, 0, 0] });
    } else if (local >= 3.64 && local < 4.00) {
      const p = easeInOutCubic((local - 3.64) / 0.36);
      const wy = 540 * p;
      layerA.style.zIndex = '14';
      layerA.style.clipPath = `inset(0px 0px ${(540 - wy).toFixed(2)}px 0px)`;
      layerB.style.zIndex = '12';
      layerB.style.clipPath = `inset(${wy.toFixed(2)}px 0px 0px 0px)`;
      glBg.render({ bg: [1, 1, 1], wipeCol: [0, 0, 0], wipeRect: [0, 0, 720, wy] });
    } else {
      layerA.style.zIndex = '10';
      layerA.style.clipPath = 'inset(0px 0px 0px 0px)';
      layerB.style.zIndex = '12';
      layerB.style.clipPath = 'inset(0px 0px 0px 0px)';
      glBg.render({ bg: [0, 0, 0], wipeCol: [0, 0, 0], wipeRect: [0, 0, 0, 0] });
    }
  }

  return { tl, renderBackground };
}

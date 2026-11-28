export const DURATION = 4.767;

export function buildVideo3Timeline(gsap, unitScale = 1.0) {
  const S = unitScale; // 1.0 at 1920x1080 (16:9)
  const state = {
    bg: [0.957, 0.957, 0.957], // #F4F4F4
    camera: { x: 0, y: 0, scale: 1 },
    think: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    fastLayers: Array.from({ length: 6 }, () => ({
      visible: 0, x: 0, y: 0, scale: 1, opacity: 1, boxW: 520 * S, boxH: 172 * S,
    })),
    cant: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1, chars: 1, cursorVis: 1 },
    find: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    your: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    iphone: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
    happens: { visible: 0, x: 0, y: 0, scale: 1, opacity: 1 },
  };

  const tl = gsap.timeline({ paused: true });
  tl.to({}, { duration: DURATION }, 0);

  // PHASE 1: THINK (0.00s – 0.56s)
  tl.set(state.think, { visible: 1, x: 0, y: 20 * S, scale: 0.78, opacity: 1 }, 0.0);
  tl.to(state.think, { y: 0, scale: 1.03, duration: 0.22, ease: 'power3.out' }, 0.0);
  tl.to(state.think, { y: -14 * S, scale: 1.0, duration: 0.34, ease: 'power1.out' }, 0.22);
  tl.set(state.think, { visible: 0 }, 0.56);

  // PHASE 2: FAST 6-layer neon-green cascade (0.56s – 1.70s)
  const baseX = 72 * S;
  const baseY = 48 * S;
  const stepX = -34 * S;
  const stepY = -26 * S;

  state.fastLayers.forEach((layer, idx) => {
    tl.set(layer, { visible: 1, x: baseX + idx * stepX * 0.35, y: baseY + idx * stepY * 0.35, scale: 1, opacity: 1 }, 0.56);
    tl.to(layer, {
      x: baseX + idx * stepX + 26 * S,
      y: baseY + idx * stepY,
      duration: 0.26,
      ease: 'power3.out',
    }, 0.56);
    tl.to(layer, {
      x: baseX + idx * stepX + 54 * S,
      duration: 0.28,
      ease: 'none',
    }, 0.82);
  });

  const collapseTimes = [1.56, 1.44, 1.34, 1.24, 1.15, 1.08];
  state.fastLayers.forEach((layer, idx) => {
    if (idx > 0) {
      tl.to(layer, {
        x: baseX + 92 * S,
        y: baseY,
        duration: 0.14,
        ease: 'power2.in',
      }, collapseTimes[idx]);
      tl.set(layer, { visible: 0 }, collapseTimes[idx] + 0.14);
    } else {
      tl.to(layer, { x: baseX + 120 * S, duration: 0.46, ease: 'power2.out' }, 1.10);
      tl.set(layer, { visible: 0 }, 1.68);
    }
  });

  // PHASE 3: TYPEWRITER REVEAL "Can't" (1.96s – 2.68s)
  tl.set(state.cant, { visible: 1, x: 0, y: 0, scale: 1, opacity: 1, chars: 1, cursorVis: 1 }, 1.96);
  tl.set(state.cant, { chars: 2 }, 2.035);
  tl.set(state.cant, { chars: 3 }, 2.11);
  tl.set(state.cant, { chars: 4 }, 2.185);
  tl.set(state.cant, { chars: 5 }, 2.26);
  tl.set(state.cant, { cursorVis: 0 }, 2.46);

  // PHASE 4: EXTREME OVERSIZED TYPOGRAPHY ZOOM (2.68s – 3.70s) — 16:9 widescreen
  tl.to(state.cant, { x: 110 * S, y: 375 * S, scale: 4.9, duration: 0.20, ease: 'power3.out' }, 2.68);
  tl.to(state.cant, { x: 65 * S, y: 390 * S, scale: 5.2, duration: 0.24, ease: 'power1.inOut' }, 2.88);
  tl.set(state.cant, { visible: 0 }, 3.12);

  // "find" sits cleanly above "an'", then zooms far-left so "d" stays clear of "your" in 16:9
  tl.set(state.find, { visible: 1, x: 0, y: -190 * S, scale: 1.0, opacity: 1 }, 2.68);
  tl.to(state.find, { x: -40 * S, y: -180 * S, scale: 1.5, duration: 0.24, ease: 'power2.in' }, 2.94);
  tl.to(state.find, { x: -820 * S, y: 185 * S, scale: 6.2, duration: 0.20, ease: 'power3.out' }, 3.18);
  tl.to(state.find, { x: -860 * S, y: 210 * S, scale: 6.4, duration: 0.32, ease: 'none' }, 3.38);
  tl.set(state.find, { visible: 0 }, 3.70);

  // "your" enters right, centers cleanly at x=+95 in 16:9, then drops out before iPhone?
  tl.set(state.your, { visible: 1, x: 320 * S, y: -100 * S, scale: 0.35, opacity: 1 }, 3.12);
  tl.to(state.your, { x: 95 * S, y: 18 * S, scale: 1.0, duration: 0.18, ease: 'power3.out' }, 3.14);
  tl.to(state.your, { y: 54 * S, duration: 0.32, ease: 'none' }, 3.32);
  tl.to(state.your, { y: 720 * S, scale: 1.08, duration: 0.16, ease: 'power2.in' }, 3.64);
  tl.set(state.your, { visible: 0 }, 3.80);

  // PHASE 5: "iPhone?" (3.58s – 4.28s)
  tl.set(state.iphone, { visible: 1, x: 0, y: -210 * S, scale: 0.42, opacity: 1 }, 3.58);
  tl.to(state.iphone, { x: 0, y: 0, scale: 1.0, duration: 0.22, ease: 'power3.out' }, 3.68);
  tl.to(state.iphone, { scale: 1.03, duration: 0.38, ease: 'none' }, 3.90);
  tl.set(state.iphone, { visible: 0 }, 4.28);

  // PHASE 6: BLACK END CARD "(it happens)" (4.28s – 4.767s)
  tl.set(state.bg, { 0: 0, 1: 0, 2: 0 }, 4.28);
  tl.set(state.happens, { visible: 1, x: 0, y: 0, scale: 1, opacity: 1 }, 4.28);

  return {
    timeline: tl,
    state,
    duration: DURATION,
    seek(t) { tl.seek(Math.max(0, Math.min(DURATION, t)), false); },
    seekFrame(frameIndex, fps = 30) { this.seek(frameIndex / fps); },
  };
}

/**
 * 4. Animation Generation System — Video Project 2 Exact 5.10s Motion Blueprint
 * Phases:
 *   0.00–0.85s : Oversized Word 0 ("Welcome") enters from left + tracks
 *   0.85–1.35s : Oversized Word 1 ("To") sweeps in
 *   1.35–1.80s : Oversized Word 2 ("Our") sweeps up
 *   1.80–2.48s : Oversized Word 3 ("New") tracks horizontally
 *   2.48–3.70s : All main words converge from tilted strips -> compact horizontal phrase -> collapse
 *   3.70–5.10s : Oversized closing reveal ("Clim" -> "Studio") -> compact lockup ("Clim — Studio")
 */

export const REF_DURATION = 5.10;

export function generateTimelineSpec(layout) {
  const { mainRow, closingHero, closingCompact } = layout;
  const words = mainRow.items;
  const mCount = words.length;
  const duration = REF_DURATION;

  const events = [];
  const cameraKeyframes = [
    { time: 0.0, duration: 0.0, x: 0, y: 0, scale: 1.0, ease: 'none' },
    { time: 0.0, duration: 2.45, x: 0, y: 0, scale: 1.0, ease: 'none' },
    { time: 2.45, duration: 0.55, x: 0, y: 0, scale: 1.04, ease: 'power2.out' },
    { time: 3.00, duration: 0.35, x: 0, y: 0, scale: 1.08, ease: 'none' },
    { time: 3.35, duration: 0.35, x: 0, y: 0, scale: 1.0, ease: 'power2.inOut' },
    { time: 3.70, duration: 0.55, x: 0, y: 0, scale: 1.04, ease: 'power2.out' },
    { time: 4.30, duration: 0.48, x: 0, y: 0, scale: 0.98, ease: 'power2.out' },
    { time: 4.80, duration: 0.30, x: 0, y: 0, scale: 1.0, ease: 'power3.out' },
  ];

  // Phase 1–4: Solo oversized sequential sweeps for up to the first (mCount - 1) words (max 4 solo slots across 0.00..2.48s)
  const soloCount = Math.min(4, Math.max(1, mCount - 1));
  const soloSlots = soloCount === 1
    ? [[0.0, 2.48]]
    : soloCount === 2
      ? [[0.0, 1.05], [1.05, 2.48]]
      : soloCount === 3
        ? [[0.0, 0.72], [0.72, 1.42], [1.42, 2.48]]
        : [[0.0, 0.65], [0.65, 1.10], [1.10, 1.55], [1.55, 2.48]];

  const soloPresets = [
    // Slot 0 ("Welcome"): Black — sweeps in from left, glides smoothly off top (-740)
    { sx: -460, sy: 60, ex: 20, ey: 0, exitY: -740, sRot: -0.18, eRot: 0.02, sScale: 3.5, eScale: 3.2, curve: 190 },
    // Slot 1 ("To"): Red — enters from bottom (+720) in lockstep with Black's exit
    { sx: -60, sy: 720, ex: 10, ey: 0, exitY: -740, sRot: 0.16, eRot: 0.02, sScale: 3.4, eScale: 3.2, curve: -200 },
    // Slot 2 ("Our"): Pink — enters from bottom (+720) in lockstep with Red's exit
    { sx: -40, sy: 720, ex: 0, ey: 0, exitY: -740, sRot: -0.18, eRot: -0.06, sScale: 3.4, eScale: 3.2, curve: -190 },
    // Slot 3 ("New"): Green — enters from bottom (+720) in lockstep with Pink's exit
    { sx: -80, sy: 720, ex: 60, ey: 0, exitY: -740, sRot: -0.16, eRot: -0.04, sScale: 3.4, eScale: 3.2, curve: 175 },
  ];

  for (let i = 0; i < soloCount; i++) {
    const [t0, t1] = soloSlots[i];
    const p = soloPresets[i % soloPresets.length];
    const w = words[i];
    const soloRibW = Math.max(1500, w.width + w.fontSize * 7.8);
    const soloRibH = w.fontSize * 2.95;
    const exitStart = i < soloCount - 1 ? Math.max(t0 + 0.18, t1 - 0.03) : t1;

    events.push({
      group: 'main',
      index: i,
      startTime: t0,
      duration: Math.min(0.38, (exitStart - t0)),
      from: { x: p.sx, y: p.sy, scale: p.sScale, rot: p.sRot, opacity: 1, ribbonW: soloRibW, ribbonH: soloRibH, ribbonCurve: p.curve },
      to: { x: p.ex, y: p.ey, scale: p.eScale, rot: p.eRot, opacity: 1, ribbonW: soloRibW, ribbonH: soloRibH, ribbonCurve: p.curve * 0.88 },
      ease: 'power3.out',
    });

    // Lockstep power3.out exit matching incoming ribbon speed -> settles cleanly before 2.0s
    if (i < soloCount - 1) {
      events.push({
        group: 'main',
        index: i,
        startTime: exitStart,
        duration: 0.36,
        from: null,
        to: { x: p.ex - 60, y: p.exitY, scale: p.eScale, rot: p.eRot, opacity: 1, ribbonW: soloRibW, ribbonH: soloRibH, ribbonCurve: p.curve * 0.85 },
        ease: 'power3.out',
        hideAt: exitStart + 0.36,
      });
    }
  }

  // Phase 5 (2.48s – 3.70s): Convergence from curved strips -> flat compact horizontal strip bar
  words.forEach((w, idx) => {
    const isLastSolo = idx === soloCount - 1;
    const isSolo = idx < soloCount;
    const tilt = (idx - (mCount - 1) / 2) * 0.05;
    const startX = isSolo ? w.compactX * 1.45 - 80 : w.compactX + 280;
    const startY = isSolo ? -110 + idx * 16 : 80;
    const compactRibW = w.width + w.fontSize * 0.42;
    const compactRibH = w.fontSize * 1.48;

    events.push({
      group: 'main',
      index: idx,
      startTime: 2.48,
      duration: 0.56,
      from: isLastSolo ? null : {
        x: startX, y: startY, scale: 1.45, rot: tilt - 0.08,
        opacity: 0,
        ribbonW: Math.max(720, w.width + w.fontSize * 3.2),
        ribbonH: w.fontSize * 2.1,
        ribbonCurve: (idx % 2 === 0 ? 75 : -75),
      },
      midOpacityTime: isLastSolo ? 0 : 0.18,
      to: { x: w.compactX, y: 0, scale: 1.0, rot: 0, opacity: 1, ribbonW: compactRibW, ribbonH: compactRibH, ribbonCurve: 0 },
      ease: 'power3.inOut',
    });

    // Collapse / transition away (3.34s – 3.70s)
    events.push({
      group: 'main',
      index: idx,
      startTime: 3.34,
      duration: 0.35,
      from: null,
      to: { x: w.compactX * 0.15, y: 0, scale: 0.14, rot: 0, opacity: 0 },
      ease: 'power3.in',
      hideAt: 3.70,
    });
  });

  // Phase 6 (3.70s – 5.10s): Closing Hero Reveals ("Clim" -> "Studio") -> Compact Lockup ("Clim — Studio")
  const cCount = closingHero.length;
  if (cCount >= 2) {
    // Word 0 ("Clim"): 3.72s – 4.28s
    events.push({
      group: 'hero',
      index: 0,
      startTime: 3.72,
      duration: 0.24,
      from: { x: 0, y: 30, scale: 0.82, rot: 0, opacity: 0 },
      midOpacityTime: 0.06,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 },
      ease: 'back.out(1.25)',
      hideAt: 4.30,
    });
    // Word 1 ("Studio"): 4.30s – 4.78s
    events.push({
      group: 'hero',
      index: 1,
      startTime: 4.30,
      duration: 0.22,
      from: { x: 0, y: 0, scale: 1.12, rot: 0, opacity: 0 },
      midOpacityTime: 0.05,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 },
      ease: 'power3.out',
      hideAt: 4.80,
    });
  } else if (cCount === 1) {
    events.push({
      group: 'hero',
      index: 0,
      startTime: 3.72,
      duration: 0.28,
      from: { x: 0, y: 20, scale: 0.84, rot: 0, opacity: 0 },
      midOpacityTime: 0.06,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 },
      ease: 'back.out(1.25)',
      hideAt: 4.80,
    });
  }

  // Final compact lockup ("Clim — Studio"): 4.80s – 5.10s
  closingCompact.items.forEach((item, idx) => {
    events.push({
      group: 'lockup',
      index: idx,
      startTime: 4.80,
      duration: 0.24,
      from: { x: item.compactX * 1.4, y: 0, scale: 1.35, rot: 0, opacity: 0 },
      midOpacityTime: 0.06,
      to: { x: item.compactX, y: 0, scale: 1.0, rot: 0, opacity: 1 },
      ease: 'power3.out',
    });
  });

  return { duration, events, cameraKeyframes, layout };
}

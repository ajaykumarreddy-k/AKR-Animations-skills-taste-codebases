export function generateTimelineSpec(layout) {
  const { mainRow, closingHero, closingCompact } = layout;
  const words = mainRow.items;
  const mCount = words.length;

  // Dynamic N-ribbon solo phase: up to (mCount - 1) solo ribbons if mCount >= 2, or 1 if mCount === 1
  const soloCount = mCount === 1 ? 1 : mCount <= 5 ? Math.max(1, mCount - 1) : mCount;
  const soloEnd = soloCount <= 4 ? 2.48 : Number((soloCount * 0.56).toFixed(2));
  const convStart = soloEnd;
  const convEnd = convStart + 0.56;
  const collapseStart = convEnd + 0.30;
  const collapseEnd = collapseStart + 0.36;
  const heroStart = collapseEnd + 0.02;
  const hasClosing = closingHero.length > 0;
  const duration = hasClosing ? Number((heroStart + 1.38).toFixed(3)) : Number((collapseEnd + 0.2).toFixed(3));

  const events = [];
  const cameraKeyframes = [
    { time: 0.0, duration: 0.0, x: 0, y: 0, scale: 1.0, ease: 'none' },
    { time: convStart, duration: 0.56, x: 0, y: 0, scale: 1.04, ease: 'power2.out' },
    { time: convEnd, duration: 0.30, x: 0, y: 0, scale: 1.08, ease: 'none' },
    { time: collapseStart, duration: 0.36, x: 0, y: 0, scale: 1.0, ease: 'power2.inOut' },
  ];

  // Build N solo slots cleanly
  const soloSlots = [];
  if (soloCount === 4) {
    soloSlots.push([0.0, 0.65], [0.65, 1.10], [1.10, 1.55], [1.55, soloEnd]);
  } else {
    const step = soloEnd / soloCount;
    for (let i = 0; i < soloCount; i++) {
      soloSlots.push([Number((i * step).toFixed(3)), Number(((i + 1) * step).toFixed(3))]);
    }
  }

  const soloPresets = [
    { sx: -460, sy: 60, ex: 20, ey: 0, exitY: -740, sRot: -0.18, eRot: 0.02, sScale: 3.5, eScale: 3.2, curve: 190 },
    { sx: -60, sy: 720, ex: 10, ey: 0, exitY: -740, sRot: 0.16, eRot: 0.02, sScale: 3.4, eScale: 3.2, curve: -200 },
    { sx: -40, sy: 720, ex: 0, ey: 0, exitY: -740, sRot: -0.18, eRot: -0.06, sScale: 3.4, eScale: 3.2, curve: -190 },
    { sx: -80, sy: 720, ex: 60, ey: 0, exitY: -740, sRot: -0.16, eRot: -0.04, sScale: 3.4, eScale: 3.2, curve: 175 },
  ];

  for (let i = 0; i < soloCount; i++) {
    const [t0, t1] = soloSlots[i];
    const p = soloPresets[i % soloPresets.length];
    const w = words[i];
    const soloRibW = Math.max(1500, w.width + w.fontSize * 7.8);
    const soloRibH = w.fontSize * 2.95;
    const exitStart = i < soloCount - 1 ? Math.max(t0 + 0.16, t1 - 0.03) : t1;

    events.push({
      group: 'main',
      index: i,
      startTime: t0,
      duration: Math.min(0.38, exitStart - t0),
      from: { x: i === 0 ? p.sx : p.sx, y: p.sy, scale: p.sScale, rot: p.sRot, opacity: 1, ribbonW: soloRibW, ribbonH: soloRibH, ribbonCurve: p.curve },
      to: { x: p.ex, y: p.ey, scale: p.eScale, rot: p.eRot, opacity: 1, ribbonW: soloRibW, ribbonH: soloRibH, ribbonCurve: p.curve * 0.88 },
      ease: 'power3.out',
    });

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

  // Convergence into N-color compact horizontal strip bar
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
      startTime: convStart,
      duration: 0.56,
      from: isLastSolo ? null : {
        x: startX, y: startY, scale: 1.45, rot: tilt - 0.08,
        opacity: 0,
        ribbonW: Math.max(720, w.width + w.fontSize * 3.2),
        ribbonH: w.fontSize * 2.1,
        ribbonCurve: idx % 2 === 0 ? 75 : -75,
      },
      midOpacityTime: isLastSolo ? 0 : 0.18,
      to: { x: w.compactX, y: 0, scale: 1.0, rot: 0, opacity: 1, ribbonW: compactRibW, ribbonH: compactRibH, ribbonCurve: 0 },
      ease: 'power3.inOut',
    });

    events.push({
      group: 'main',
      index: idx,
      startTime: collapseStart,
      duration: 0.35,
      from: null,
      to: { x: w.compactX * 0.15, y: 0, scale: 0.14, rot: 0, opacity: 0 },
      ease: 'power3.in',
      hideAt: collapseEnd,
    });
  });

  // Closing Hero Reveals + Compact Lockup
  if (closingHero.length >= 2) {
    events.push({
      group: 'hero', index: 0, startTime: heroStart, duration: 0.24,
      from: { x: 0, y: 30, scale: 0.82, rot: 0, opacity: 0 }, midOpacityTime: 0.06,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 }, ease: 'back.out(1.25)', hideAt: heroStart + 0.58,
    });
    events.push({
      group: 'hero', index: 1, startTime: heroStart + 0.58, duration: 0.22,
      from: { x: 0, y: 0, scale: 1.12, rot: 0, opacity: 0 }, midOpacityTime: 0.05,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 }, ease: 'power3.out', hideAt: heroStart + 1.08,
    });
  } else if (closingHero.length === 1) {
    events.push({
      group: 'hero', index: 0, startTime: heroStart, duration: 0.28,
      from: { x: 0, y: 20, scale: 0.84, rot: 0, opacity: 0 }, midOpacityTime: 0.06,
      to: { x: 0, y: 0, scale: 1.0, rot: 0, opacity: 1 }, ease: 'back.out(1.25)', hideAt: heroStart + 1.08,
    });
  }

  if (hasClosing) {
    closingCompact.items.forEach((item, idx) => {
      events.push({
        group: 'lockup', index: idx, startTime: heroStart + 1.08, duration: 0.24,
        from: { x: item.compactX * 1.4, y: 0, scale: 1.35, rot: 0, opacity: 0 }, midOpacityTime: 0.06,
        to: { x: item.compactX, y: 0, scale: 1.0, rot: 0, opacity: 1 }, ease: 'power3.out',
      });
    });
  }

  return { duration, events, cameraKeyframes, layout };
}

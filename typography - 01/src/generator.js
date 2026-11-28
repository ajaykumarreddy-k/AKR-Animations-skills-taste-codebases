/**
 * 4. Animation Generation System — Continuous Zoom-Through Choreography
 * Sequence per line:
 *   Zoom OUT from Line[i].firstWord -> Progressive reveal of Line[i] ->
 *   Camera tracks to Line[i].lastWord -> Zoom INTO & THROUGH Line[i].lastWord ->
 *   (seamlessly emerges zooming OUT from Line[i+1].firstWord!)
 */

export const REF_DURATION = 7.433;

export function generateTimelineSpec(layout) {
  const { scenes } = layout;
  const n = scenes.length;
  const duration = n <= 3 ? REF_DURATION : Number((n * 2.45).toFixed(3));

  const wordEvents = [];
  const cameraKeyframes = [];

  if (n === 1) {
    const sc = scenes[0];
    const first = sc.words[0];
    const last = sc.words[sc.words.length - 1];

    cameraKeyframes.push(
      { time: 0.0, duration: 0.0, x: first.x, y: 0, scale: 3.4, ease: 'none' },
      { time: 0.0, duration: 0.7, x: first.x, y: 0, scale: 1.05, ease: 'power3.out' },
      { time: 0.7, duration: 1.4, x: 0, y: 0, scale: 1.0, ease: 'power2.out' },
      { time: 2.2, duration: 2.2, x: last.x, y: 0, scale: 2.2, ease: 'power3.inOut' },
      { time: 4.5, duration: 1.4, x: 0, y: 0, scale: 0.98, ease: 'power3.out' },
      { time: 5.9, duration: 1.3, x: last.x * 0.5, y: 0, scale: 1.35, ease: 'power2.inOut' }
    );

    sc.words.forEach((w, idx) => {
      wordEvents.push({
        sceneIndex: 0,
        wordIndex: idx,
        target: w.text,
        startTime: idx === 0 ? 0.0 : 0.45 + idx * 0.22,
        duration: 0.36,
        initialScale: idx === 0 ? 1.0 : 0.76,
        finalScale: 1.0,
        initialPos: { x: w.x + (idx === 0 ? 0 : 24), y: idx === 0 ? 0 : 10 },
        finalPos: { x: w.x, y: 0 },
        opacity: 1,
        easing: 'back.out(1.25)',
        type: idx === 0 ? 'zoom-out-reveal' : 'pop',
      });
    });

    return { duration, wordEvents, cameraKeyframes, scenes };
  }

  // Distribute timeline smoothly across all lines (default 3 lines -> 7.433s)
  const segDur = duration / n;

  scenes.forEach((sc, sIdx) => {
    const tStart = sIdx * segDur;
    const tEnd = (sIdx + 1) * segDur;
    const isFirstScene = sIdx === 0;
    const isLastScene = sIdx === n - 1;

    const first = sc.words[0];
    const last = sc.words[sc.words.length - 1];
    const wordCount = sc.words.length;

    // 1) Camera choreography for this line
    if (isFirstScene) {
      // First line: pop in on first word, pull out to phrase, then zoom INTO/THROUGH last word
      const revealEnd = tStart + segDur * 0.56;
      const zoomThroughStart = tStart + segDur * 0.58;
      const zoomThroughDur = tEnd - zoomThroughStart;

      cameraKeyframes.push(
        { time: tStart, duration: 0.0, x: first.x, y: 0, scale: 1.55, ease: 'none' },
        { time: tStart, duration: segDur * 0.24, x: first.x * 0.5, y: 0, scale: 1.04, ease: 'power3.out' },
        { time: tStart + segDur * 0.24, duration: revealEnd - (tStart + segDur * 0.24), x: 0, y: 0, scale: 0.98, ease: 'power2.out' },
        { time: zoomThroughStart, duration: zoomThroughDur, x: last.x, y: 0, scale: 4.8, ease: 'power3.in' }
      );
    } else if (!isLastScene) {
      // Middle lines: emerge zooming OUT from first word -> reveal phrase -> zoom INTO/THROUGH last word
      const zoomOutDur = segDur * 0.34;
      const revealEnd = tStart + segDur * 0.62;
      const zoomThroughStart = tStart + segDur * 0.64;
      const zoomThroughDur = tEnd - zoomThroughStart;

      cameraKeyframes.push(
        { time: tStart, duration: 0.0, x: first.x, y: 0, scale: 3.8, ease: 'none' },
        { time: tStart, duration: zoomOutDur, x: first.x * 0.35, y: 0, scale: 1.0, ease: 'power3.out' },
        { time: tStart + zoomOutDur, duration: revealEnd - (tStart + zoomOutDur), x: last.x * 0.25, y: 0, scale: 1.02, ease: 'power2.out' },
        { time: zoomThroughStart, duration: zoomThroughDur, x: last.x, y: 0, scale: 4.8, ease: 'power3.in' }
      );
    } else {
      // Final line: zoom OUT from first word ("Build" 3.8 -> 1.0), then crisp pop animations on remaining words & gentle settle
      const zoomOutDur = segDur * 0.36;
      const settleStart = tStart + segDur * 0.36;
      const settleDur = segDur * 0.56;

      cameraKeyframes.push(
        { time: tStart, duration: 0.0, x: first.x, y: 0, scale: 3.8, ease: 'none' },
        { time: tStart, duration: zoomOutDur, x: first.x * 0.3, y: 0, scale: 1.02, ease: 'power3.out' },
        { time: settleStart, duration: settleDur, x: 0, y: 0, scale: 0.98, ease: 'power2.out' }
      );
    }

    // 2) Word reveal events for this line
    const staggerSpan = segDur * 0.46;
    const step = wordCount > 1 ? staggerSpan / (wordCount - 1) : 0;

    sc.words.forEach((w, wIdx) => {
      const isFirstWord = wIdx === 0;
      const wStart = isFirstWord
        ? tStart
        : tStart + Math.min(segDur * 0.18 + (wIdx - 1) * step, segDur * 0.56);

      wordEvents.push({
        sceneIndex: sIdx,
        wordIndex: wIdx,
        target: w.text,
        startTime: wStart,
        duration: isFirstWord ? (isFirstScene ? 0.34 : 0.22) : 0.32,
        exitTime: isLastScene ? duration + 1 : tEnd,
        exitFadeDur: 0.16,
        initialScale: isFirstWord ? (isFirstScene ? 1.18 : 1.0) : (isLastScene ? 0.66 : 0.76),
        finalScale: 1.0,
        initialPos: { x: w.x + (isFirstWord ? 0 : 22), y: isFirstWord ? 0 : (isLastScene ? 16 : 10) },
        finalPos: { x: w.x, y: 0 },
        opacity: 1,
        easing: isFirstWord ? 'power3.out' : (isLastScene ? 'back.out(1.6)' : 'back.out(1.2)'),
        type: isFirstWord ? (isFirstScene ? 'entrance' : 'zoom-out-handoff') : 'pop',
      });
    });
  });

  return { duration, wordEvents, cameraKeyframes, scenes };
}

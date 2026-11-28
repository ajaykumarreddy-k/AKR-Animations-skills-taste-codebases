/**
 * 5. GSAP Timeline Orchestration & Virtual Camera
 * Supports smooth zoom-through opacity handoffs between lines.
 */

export function buildGsapTimeline(gsap, spec) {
  const camera = { x: 0, y: 0, scale: 1 };
  const wordStates = spec.scenes.map((sc) =>
    sc.words.map((w) => ({
      text: w.text,
      sceneIndex: sc.sceneIndex,
      fontSize: w.fontSize,
      width: w.width,
      height: w.height,
      x: w.x,
      y: w.y,
      scale: 0,
      opacity: 0,
      visible: 0,
    }))
  );

  const tl = gsap.timeline({ paused: true });
  tl.to({}, { duration: spec.duration }, 0);

  // Camera keyframes
  for (const kf of spec.cameraKeyframes) {
    if (kf.duration === 0) {
      tl.set(camera, { x: kf.x, y: kf.y, scale: kf.scale }, kf.time);
    } else {
      tl.to(camera, {
        x: kf.x,
        y: kf.y,
        scale: kf.scale,
        duration: kf.duration,
        ease: kf.ease,
      }, kf.time);
    }
  }

  // Word entrance & smooth exit fade
  for (const ev of spec.wordEvents) {
    const st = wordStates[ev.sceneIndex][ev.wordIndex];
    const wordTl = gsap.timeline();

    wordTl.set(st, {
      visible: 1,
      x: ev.initialPos.x,
      y: ev.initialPos.y,
      scale: ev.initialScale,
      opacity: ev.type === 'zoom-out-handoff' ? 0.15 : 0,
    }, 0);

    wordTl.to(st, {
      x: ev.finalPos.x,
      y: ev.finalPos.y,
      scale: ev.finalScale,
      opacity: ev.opacity,
      duration: ev.duration,
      ease: ev.easing,
    }, 0);

    tl.add(wordTl, ev.startTime);

    if (ev.exitTime !== undefined && ev.exitTime < spec.duration) {
      const fadeDur = ev.exitFadeDur || 0.15;
      tl.to(st, {
        opacity: 0,
        duration: fadeDur,
        ease: 'power2.in',
      }, Math.max(ev.startTime + ev.duration, ev.exitTime - fadeDur));
      tl.set(st, { visible: 0 }, ev.exitTime);
    }
  }

  return {
    timeline: tl,
    camera,
    wordStates,
    duration: spec.duration,
    seek(t) {
      tl.seek(Math.max(0, Math.min(spec.duration, t)), false);
    },
    seekFrame(frameIndex, fps = 60) {
      this.seek(frameIndex / fps);
    },
  };
}

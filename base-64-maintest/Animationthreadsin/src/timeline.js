/**
 * 5. GSAP Timeline Orchestration & Virtual Camera
 */

const RIBBON_PALETTE = ['#000000', '#FF0000', '#FF4FA3', '#00C853', '#8000FF'];

export function buildGsapTimeline(gsap, spec) {
  const camera = { x: 0, y: 0, scale: 1 };

  const makeStates = (arr, withRibbons = false) =>
    arr.map((w, idx) => ({
      text: w.text,
      fontSize: w.fontSize,
      width: w.width,
      height: w.height,
      x: 0,
      y: 0,
      scale: 1,
      rot: 0,
      opacity: 0,
      visible: 0,
      ribbonColor: withRibbons ? RIBBON_PALETTE[idx % RIBBON_PALETTE.length] : null,
      inkColor: withRibbons && idx % RIBBON_PALETTE.length === 0 ? '#FFFFFF' : '#000000',
      ribbonW: w.width + w.fontSize * 0.45,
      ribbonH: w.fontSize * 1.45,
      ribbonCurve: 0,
    }));

  const groups = {
    main: makeStates(spec.layout.mainRow.items, true),
    hero: makeStates(spec.layout.closingHero, false),
    lockup: makeStates(spec.layout.closingCompact.items, false),
  };

  const tl = gsap.timeline({ paused: true });
  tl.to({}, { duration: spec.duration }, 0);

  for (const kf of spec.cameraKeyframes) {
    if (kf.duration === 0) tl.set(camera, { x: kf.x, y: kf.y, scale: kf.scale }, kf.time);
    else tl.to(camera, { x: kf.x, y: kf.y, scale: kf.scale, duration: kf.duration, ease: kf.ease }, kf.time);
  }

  for (const ev of spec.events) {
    const st = groups[ev.group][ev.index];
    if (!st) continue;

    if (ev.from) {
      const fromProps = {
        visible: 1,
        x: ev.from.x,
        y: ev.from.y,
        scale: ev.from.scale,
        rot: ev.from.rot,
        opacity: ev.from.opacity,
      };
      if (ev.from.ribbonW !== undefined) fromProps.ribbonW = ev.from.ribbonW;
      if (ev.from.ribbonH !== undefined) fromProps.ribbonH = ev.from.ribbonH;
      if (ev.from.ribbonCurve !== undefined) fromProps.ribbonCurve = ev.from.ribbonCurve;
      tl.set(st, fromProps, ev.startTime);

      if (ev.midOpacityTime && ev.from.opacity < 1) {
        tl.to(st, { opacity: 1, duration: ev.midOpacityTime, ease: 'power1.out' }, ev.startTime);
      }
    }

    const toProps = {
      x: ev.to.x,
      y: ev.to.y,
      scale: ev.to.scale,
      rot: ev.to.rot,
      opacity: ev.to.opacity,
      duration: ev.duration,
      ease: ev.ease,
    };
    if (ev.to.ribbonW !== undefined) toProps.ribbonW = ev.to.ribbonW;
    if (ev.to.ribbonH !== undefined) toProps.ribbonH = ev.to.ribbonH;
    if (ev.to.ribbonCurve !== undefined) toProps.ribbonCurve = ev.to.ribbonCurve;
    tl.to(st, toProps, ev.startTime);

    if (ev.fadeOutAt !== null && ev.fadeOutAt !== undefined) {
      const fd = ev.fadeOutDur || 0.06;
      tl.to(st, { opacity: 0, duration: fd, ease: 'power1.in' }, ev.fadeOutAt - fd);
      tl.set(st, { visible: 0 }, ev.fadeOutAt);
    }

    if (ev.hideAt !== undefined) {
      tl.set(st, { visible: 0, opacity: 0 }, ev.hideAt);
    }
  }

  return {
    timeline: tl,
    camera,
    groups,
    duration: spec.duration,
    seek(t) { tl.seek(Math.max(0, Math.min(spec.duration, t)), false); },
    seekFrame(frameIndex, fps = 30) { this.seek(frameIndex / fps); },
  };
}

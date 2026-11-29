import { waitForFonts } from './measure.js';
import { computeLayout } from './layout.js';
import { generateTimelineSpec } from './generator.js';
import { buildGsapTimeline } from './timeline.js';
import { RibbonTextRenderer } from './renderer.js';

export class RibbonTextEngine {
  constructor(canvas, gsap) {
    this.canvas = canvas;
    this.gsap = gsap;
    this.renderer = new RibbonTextRenderer(canvas);
    this.ctrl = null;
    this.spec = null;
    this.currentTime = 0;
  }

  async compile(ribbons, closingText, width = 1920, height = 1080, bgStyle = {}) {
    await waitForFonts();
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer.setBgStyle(bgStyle);

    const layout = computeLayout(ribbons, closingText, width, height);
    const spec = generateTimelineSpec(layout);
    const ctrl = buildGsapTimeline(this.gsap, spec);

    this.renderer.prepareLayout(layout);
    this.spec = spec;
    this.ctrl = ctrl;
    this.seek(this.currentTime);
    return spec;
  }

  setBgStyle(bgStyle) {
    this.renderer.setBgStyle(bgStyle);
    if (this.ctrl) this.renderer.render(this.ctrl.camera, this.ctrl.groups);
  }

  seek(t) {
    if (!this.ctrl) return;
    this.currentTime = Math.max(0, Math.min(this.ctrl.duration, t));
    this.ctrl.seek(this.currentTime);
    this.renderer.render(this.ctrl.camera, this.ctrl.groups);
  }

  seekFrame(frameIndex, fps = 60) {
    this.seek(frameIndex / fps);
  }

  getDuration() {
    return this.spec ? this.spec.duration : 5.10;
  }
}

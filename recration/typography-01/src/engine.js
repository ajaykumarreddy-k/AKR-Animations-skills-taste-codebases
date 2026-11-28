import { parseText } from './parser.js';
import { waitForFonts } from './measure.js';
import { computeLayout } from './layout.js';
import { generateTimelineSpec } from './generator.js';
import { buildGsapTimeline } from './timeline.js';
import { WebGLTypographyRenderer } from './renderer.js';

export class KineticTypographyEngine {
  constructor(canvas, gsap) {
    this.canvas = canvas;
    this.gsap = gsap;
    this.renderer = new WebGLTypographyRenderer(canvas);
    this.ctrl = null;
    this.spec = null;
    this.currentTime = 0;
  }

  async compile(rawText, width = 1920, height = 1080, style = {}) {
    await waitForFonts();
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer.setStyle(style);

    const parsed = parseText(rawText);
    const layout = computeLayout(parsed, width, height);
    const spec = generateTimelineSpec(layout);
    const ctrl = buildGsapTimeline(this.gsap, spec);

    this.renderer.prepareScenes(layout.scenes);
    this.spec = spec;
    this.ctrl = ctrl;
    this.seek(0);
    return spec;
  }

  setStyle(style) {
    this.renderer.setStyle(style);
    if (this.ctrl && this.spec) {
      this.renderer.render(this.ctrl.camera, this.ctrl.wordStates, this.spec.scenes);
    }
  }

  seek(t) {
    if (!this.ctrl || !this.spec) return;
    this.currentTime = Math.max(0, Math.min(this.spec.duration, t));
    this.ctrl.seek(this.currentTime);
    this.renderer.render(this.ctrl.camera, this.ctrl.wordStates, this.spec.scenes);
  }

  seekFrame(frameIndex, fps = 60) {
    this.seek(frameIndex / fps);
  }

  getDuration() {
    return this.spec ? this.spec.duration : 7.433;
  }
}

import { parseInput } from './parser.js';
import { waitForFonts } from './measure.js';
import { computeLayout } from './layout.js';
import { generateTimelineSpec } from './generator.js';
import { buildGsapTimeline } from './timeline.js';
import { WebGLTypographyRenderer } from './renderer.js';

export class AnimationThreadsEngine {
  constructor(canvas, gsap) {
    this.canvas = canvas;
    this.gsap = gsap;
    this.renderer = new WebGLTypographyRenderer(canvas);
    this.ctrl = null;
    this.spec = null;
    this.currentTime = 0;
  }

  async compile(rawText, width = 1920, height = 1080) {
    await waitForFonts();
    this.canvas.width = width;
    this.canvas.height = height;

    const parsed = parseInput(rawText);
    const layout = computeLayout(parsed, width, height);
    const spec = generateTimelineSpec(layout);
    const ctrl = buildGsapTimeline(this.gsap, spec);

    this.renderer.prepareLayout(layout);
    this.spec = spec;
    this.ctrl = ctrl;
    this.seek(0);
    return spec;
  }

  seek(t) {
    if (!this.ctrl) return;
    this.currentTime = Math.max(0, Math.min(this.ctrl.duration, t));
    this.ctrl.seek(this.currentTime);
    this.renderer.render(this.ctrl.camera, this.ctrl.groups);
  }

  seekFrame(frameIndex, fps = 30) {
    this.seek(frameIndex / fps);
  }

  getDuration() {
    return this.spec ? this.spec.duration : 5.10;
  }
}

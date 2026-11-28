import { waitForFonts } from './measure.js';
import { Video3Renderer } from './renderer.js';
import { buildVideo3Timeline, DURATION } from './timeline.js';

export class Video3Engine {
  constructor(canvas, gsap) {
    this.canvas = canvas;
    this.gsap = gsap;
    this.renderer = new Video3Renderer(canvas);
    this.ctrl = null;
    this.currentTime = 0;
  }

  async compile(width = 1920, height = 1080) {
    await waitForFonts();
    this.canvas.width = width;
    this.canvas.height = height;
    const S = height / 1080;

    this.renderer.uploadText('think', 'Think', Math.round(112 * S), '700');
    this.renderer.uploadText('fast', 'FAST', Math.round(148 * S), 'italic 800');
    ['C', 'Ca', 'Can', "Can'", "Can't"].forEach((sub, idx) => {
      this.renderer.uploadText(`cant_${idx + 1}`, sub, Math.round(142 * S), '700');
    });
    this.renderer.uploadText('find', 'find', Math.round(136 * S), '700');
    this.renderer.uploadText('your', 'your', Math.round(184 * S), '700');
    this.renderer.uploadText('iphone', 'iPhone?', Math.round(144 * S), '700');
    this.renderer.uploadText('happens', '(it happens)', Math.round(52 * S), '700');

    this.ctrl = buildVideo3Timeline(this.gsap, S);
    this.seek(0);
    return DURATION;
  }

  seek(t) {
    if (!this.ctrl) return;
    this.currentTime = Math.max(0, Math.min(DURATION, t));
    this.ctrl.seek(this.currentTime);
    this.renderer.render(this.ctrl.state);
  }

  seekFrame(frameIndex, fps = 30) {
    this.seek(frameIndex / fps);
  }

  getDuration() {
    return DURATION;
  }
}

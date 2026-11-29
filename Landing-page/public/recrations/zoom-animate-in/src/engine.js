import { waitForFonts } from './measure.js';
import { ZoomAnimateRenderer } from './renderer.js';
import { buildZoomTimeline } from './timeline.js';

export const DEFAULT_CONFIG = {
  thinkWord: 'Think',
  fastWord: 'FAST',
  fastColor: '#00F000',
  typeWord: "Can't",
  zoomWords: ['find', 'your'],
  revealWord: 'iPhone?',
  endText: '(it happens)',
  bgColor: '#F4F4F4',
  inkColor: '#000000',
};

export class ZoomAnimateEngine {
  constructor(canvas, gsap) {
    this.canvas = canvas;
    this.gsap = gsap;
    this.renderer = new ZoomAnimateRenderer(canvas);
    this.ctrl = null;
    this.cfg = { ...DEFAULT_CONFIG };
    this.currentTime = 0;
  }

  async compile(config = {}, width = 1920, height = 1080, bgStyle = {}) {
    await waitForFonts();
    this.cfg = { ...DEFAULT_CONFIG, ...config };
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer.setTransparent(bgStyle.transparent);
    const S = Math.min(width / 1920, height / 1080) || (height / 1080);

    this.renderer.uploadText('think', this.cfg.thinkWord || 'Think', Math.round(112 * S), '700');
    const fastEntry = this.renderer.uploadText('fast', this.cfg.fastWord || 'FAST', Math.round(148 * S), 'italic 800');
    const fastBoxW = Math.max(480 * S, fastEntry.textW + 130 * S);

    const tw = this.cfg.typeWord || "Can't";
    for (let i = 1; i <= tw.length; i++) {
      this.renderer.uploadText(`cant_${i}`, tw.slice(0, i), Math.round(142 * S), '700');
    }

    const zw = this.cfg.zoomWords && this.cfg.zoomWords.length ? this.cfg.zoomWords : ['find', 'your'];
    zw.forEach((word, idx) => {
      const isLast = idx === zw.length - 1;
      this.renderer.uploadText(`zoom_${idx}`, word || 'word', Math.round((isLast ? 184 : 136) * S), '700');
    });

    this.renderer.uploadText('iphone', this.cfg.revealWord || 'iPhone?', Math.round(144 * S), '700');
    this.renderer.uploadText('happens', this.cfg.endText || '(it happens)', Math.round(52 * S), '700');

    this.ctrl = buildZoomTimeline(this.gsap, this.cfg, S, fastBoxW);
    this.seek(this.currentTime);
    return this.ctrl.duration;
  }

  setTransparent(enabled) {
    this.renderer.setTransparent(enabled);
    if (this.ctrl) this.renderer.render(this.ctrl.state, this.cfg);
  }

  seek(t) {
    if (!this.ctrl) return;
    this.currentTime = Math.max(0, Math.min(this.ctrl.duration, t));
    this.ctrl.seek(this.currentTime);
    this.renderer.render(this.ctrl.state, this.cfg);
  }

  seekFrame(frameIndex, fps = 30) {
    this.seek(frameIndex / fps);
  }

  getDuration() {
    return this.ctrl ? this.ctrl.duration : 4.767;
  }
}

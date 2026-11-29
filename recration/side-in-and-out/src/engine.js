import { DEFAULT_CONFIG, mergeConfig } from './config.js';
import { waitForFonts } from './measure.js';
import { WebGL2WipeRenderer } from './renderer.js';
import { buildEditableTimeline } from './timeline.js';

export class SideInOutEngine {
  constructor({ stageEl, canvasEl, gsap }) {
    this.stageEl = stageEl;
    this.glBg = new WebGL2WipeRenderer(canvasEl);
    this.gsap = gsap;
    this.cfg = mergeConfig(DEFAULT_CONFIG);
    this.ctrl = null;
    this.currentTime = 0;
  }

  async init() {
    await waitForFonts();
    this.compile(this.cfg);
  }

  compile(partialCfg) {
    this.cfg = mergeConfig(partialCfg);
    this.stageEl.querySelectorAll('.cz-layer').forEach((n) => n.remove());
    this.ctrl = buildEditableTimeline(this.gsap, {
      stageRoot: this.stageEl,
      glBg: this.glBg,
      cfg: this.cfg,
    });
    this.seek(Math.min(this.currentTime, this.getDuration()));
  }

  getDuration() {
    return this.ctrl ? this.ctrl.duration : 10.40;
  }

  seek(t) {
    this.currentTime = Math.max(0, Math.min(this.getDuration(), t));
    if (!this.ctrl) return;
    this.ctrl.tl.time(this.currentTime, false);
    this.ctrl.renderBackground(this.currentTime);
  }
}

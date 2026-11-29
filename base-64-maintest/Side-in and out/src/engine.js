import { waitForFonts } from './measure.js';
import { WebGL2WipeRenderer } from './renderer.js';
import { buildConceptzillaTimeline, DURATION } from './timeline.js';

export class ConceptzillaEngine {
  constructor({ stageEl, canvasEl, gsap }) {
    this.stageEl = stageEl;
    this.glBg = new WebGL2WipeRenderer(canvasEl);
    this.gsap = gsap;
    this.ctrl = null;
    this.currentTime = 0;
  }

  async init() {
    await waitForFonts();
    this.ctrl = buildConceptzillaTimeline(this.gsap, {
      stageRoot: this.stageEl,
      glBg: this.glBg,
    });
    this.seek(0);
  }

  getDuration() {
    return DURATION;
  }

  seek(t) {
    this.currentTime = Math.max(0, Math.min(DURATION, t));
    if (!this.ctrl) return;
    this.ctrl.tl.time(this.currentTime, false);
    this.ctrl.renderBackground(this.currentTime);
  }
}

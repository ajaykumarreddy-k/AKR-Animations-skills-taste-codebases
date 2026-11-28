import { ModularPanelSystem } from './panels.js';
import { ProductImagery } from './product-imagery.js';
import { WebGL2Compositor } from './renderer.js';
import { buildAppleTimeline, DURATION } from './timeline.js';

export class AppleStyleEngine {
  constructor({ stageEl, panelsEl, canvasBack, canvasFront, gsap }) {
    this.stageEl = stageEl;
    this.panels = new ModularPanelSystem(panelsEl);
    this.imagery = new ProductImagery('/assets/clips');
    this.glBack = new WebGL2Compositor(canvasBack);
    this.glFront = new WebGL2Compositor(canvasFront);
    this.gsap = gsap;
    this.ctrl = null;
    this.currentTime = 0;
  }

  async init() {
    await this.imagery.loadAll();
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    this.ctrl = buildAppleTimeline(this.gsap, {
      panels: this.panels,
      imagery: this.imagery,
      glBack: this.glBack,
      glFront: this.glFront,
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
    this.ctrl.renderHardware(this.currentTime);
  }
}

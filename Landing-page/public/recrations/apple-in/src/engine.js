import { DEFAULT_CONFIG, mergeConfig } from './config.js';
import { ModularPanelSystem } from './panels.js';
import { ProductImagery } from './product-imagery.js';
import { WebGL2Compositor } from './renderer.js';
import { buildAppleTimeline, DURATION } from './timeline.js';

export class AppleStyleEngine {
  constructor({ stageEl, panelsEl, canvasBack, canvasFront, gsap }) {
    this.stageEl = stageEl;
    this.panelsEl = panelsEl;
    this.panels = new ModularPanelSystem(panelsEl);
    this.imagery = new ProductImagery('/recrations/apple-in/assets/clips');
    this.glBack = new WebGL2Compositor(canvasBack);
    this.glFront = new WebGL2Compositor(canvasFront);
    this.gsap = gsap;
    this.cfg = mergeConfig(DEFAULT_CONFIG);
    this.ctrl = null;
    this.currentTime = 0;
  }

  async init() {
    await this.imagery.loadPresets();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await this.compile(this.cfg);
  }

  async compile(partialCfg) {
    this.cfg = mergeConfig(partialCfg);
    const { theme } = this.cfg;
    const root = document.documentElement.style;
    root.setProperty('--panel-bg', theme.panelBg);
    root.setProperty('--gutter-bg', theme.gutterBg);
    root.setProperty('--ty-ink', theme.textColor);
    root.setProperty(
      '--ty-accent-grad',
      `linear-gradient(90deg, ${theme.accentStart} 0%, ${theme.accentMid} 52%, ${theme.accentEnd} 100%)`
    );

    await this.imagery.syncCustomProducts(this.cfg.products);
    this.panelsEl.innerHTML = '';
    this.panels = new ModularPanelSystem(this.panelsEl);
    this.ctrl = buildAppleTimeline(this.gsap, {
      panels: this.panels,
      imagery: this.imagery,
      glBack: this.glBack,
      glFront: this.glFront,
      cfg: this.cfg,
    });
    this.seek(this.currentTime);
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

  async seekDeterministic(t) {
    this.currentTime = Math.max(0, Math.min(DURATION, t));
    if (!this.ctrl) return;
    this.ctrl.tl.time(this.currentTime, false);
    const active = this.ctrl.getActiveSources(this.currentTime);
    const videoWaits = [];
    for (const { src } of active) {
      if (src.isVideo && src.el && src.el.duration > 0) {
        const targetT = src.localTimeSec % src.el.duration;
        if (Math.abs(src.el.currentTime - targetT) > 0.015) {
          videoWaits.push(
            new Promise((resolve) => {
              const onSeeked = () => resolve();
              src.el.addEventListener('seeked', onSeeked, { once: true });
              src.el.currentTime = targetT;
            })
          );
        }
      }
    }
    if (videoWaits.length) await Promise.all(videoWaits);
    this.ctrl.renderHardware(this.currentTime);
  }
}

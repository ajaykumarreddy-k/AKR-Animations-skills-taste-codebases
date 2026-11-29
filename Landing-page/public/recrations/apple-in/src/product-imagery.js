// Customizable Product Imagery Loader (Preset Clips + Swappable Custom Images/Videos + Removal)
export class ProductImagery {
  constructor(baseUrl = '/recrations/apple-in/assets/clips') {
    this.baseUrl = baseUrl;
    this.manifest = {};
    this.presetFrames = new Map();
    this.customMedia = new Map(); // slotId -> { mode, url, el }
  }

  async loadPresets() {
    if (this.presetFrames.size > 0) return;
    const res = await fetch(`${this.baseUrl}/manifest.json`);
    this.manifest = await res.json();
    const tasks = [];
    for (const [name, info] of Object.entries(this.manifest)) {
      const arr = new Array(info.count);
      this.presetFrames.set(name, arr);
      for (let i = 0; i < info.count; i++) {
        const idxStr = String(i).padStart(4, '0');
        const url = `${this.baseUrl}/${name}/${idxStr}.${info.ext}`;
        tasks.push(
          new Promise((resolve, reject) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => { arr[i] = img; resolve(); };
            img.onerror = () => reject(new Error(`Failed to load ${url}`));
            img.src = url;
          })
        );
      }
    }
    await Promise.all(tasks);
  }

  async syncCustomProducts(productsConfig = {}) {
    const tasks = [];
    for (const [slotId, spec] of Object.entries(productsConfig)) {
      if (!spec || spec.mode === 'preset' || spec.mode === 'none' || !spec.url) {
        this.customMedia.set(slotId, { mode: spec?.mode || 'preset', url: '', el: null });
        continue;
      }
      const existing = this.customMedia.get(slotId);
      if (existing && existing.mode === spec.mode && existing.url === spec.url && existing.el) {
        continue;
      }
      if (spec.mode === 'image') {
        tasks.push(
          new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              this.customMedia.set(slotId, { mode: 'image', url: spec.url, el: img });
              resolve();
            };
            img.onerror = () => {
              this.customMedia.set(slotId, { mode: 'none', url: '', el: null });
              resolve();
            };
            img.src = spec.url;
          })
        );
      } else if (spec.mode === 'video') {
        tasks.push(
          new Promise((resolve) => {
            const vid = document.createElement('video');
            vid.crossOrigin = 'anonymous';
            vid.muted = true;
            vid.playsInline = true;
            vid.loop = true;
            vid.preload = 'auto';
            const done = () => {
              this.customMedia.set(slotId, { mode: 'video', url: spec.url, el: vid });
              resolve();
            };
            vid.addEventListener('loadeddata', done, { once: true });
            vid.addEventListener('error', () => {
              this.customMedia.set(slotId, { mode: 'none', url: '', el: null });
              resolve();
            }, { once: true });
            vid.src = spec.url;
            vid.load();
          })
        );
      }
    }
    await Promise.all(tasks);
  }

  getSourceByTime(slotId, tSec, localTimeSec = 0) {
    const custom = this.customMedia.get(slotId);
    if (custom) {
      if (custom.mode === 'none') return null;
      if (custom.mode === 'image' && custom.el) return { el: custom.el, isCustom: true };
      if (custom.mode === 'video' && custom.el) return { el: custom.el, isVideo: true, localTimeSec, isCustom: true };
    }
    const arr = this.presetFrames.get(slotId);
    const info = this.manifest[slotId];
    if (!arr || !info || arr.length === 0) return null;
    const f1 = Math.round(tSec * 29.97) + 1;
    const idx = Math.max(0, Math.min(arr.length - 1, f1 - info.startFrame));
    return { el: arr[idx], isCustom: false };
  }
}

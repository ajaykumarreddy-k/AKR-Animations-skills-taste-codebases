// Deterministic Product Imagery Loader & Frame Sampler
export class ProductImagery {
  constructor(baseUrl = '/assets/clips') {
    this.baseUrl = baseUrl;
    this.manifest = {};
    this.frames = new Map(); // clipName -> HTMLImageElement[]
  }

  async loadAll() {
    const res = await fetch(`${this.baseUrl}/manifest.json`);
    this.manifest = await res.json();
    const tasks = [];
    for (const [name, info] of Object.entries(this.manifest)) {
      const arr = new Array(info.count);
      this.frames.set(name, arr);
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

  getFrame(clipName, progress01) {
    const arr = this.frames.get(clipName);
    if (!arr || arr.length === 0) return null;
    const clamped = Math.max(0, Math.min(1, progress01));
    const idx = Math.min(arr.length - 1, Math.round(clamped * (arr.length - 1)));
    return arr[idx];
  }

  getFrameByTime(clipName, tSec) {
    const arr = this.frames.get(clipName);
    const info = this.manifest[clipName];
    if (!arr || !info || arr.length === 0) return null;
    const f1 = Math.round(tSec * 29.97) + 1;
    const idx = Math.max(0, Math.min(arr.length - 1, f1 - info.startFrame));
    return arr[idx];
  }
}

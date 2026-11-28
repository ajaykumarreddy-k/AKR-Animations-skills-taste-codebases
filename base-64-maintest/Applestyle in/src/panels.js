// Modular Rounded Panel Layout System (#CBCBCB outer gutter, #F6F6F6 rounded panels)
export class ModularPanelSystem {
  constructor(rootEl) {
    this.root = rootEl;
    this.panels = new Map();
  }

  createPanel(id, { zIndex = 10, bg = '#F6F6F6', radius = 12, x = 0, y = 0, w = 736, h = 414, opacity = 1 } = {}) {
    const el = document.createElement('div');
    el.className = 'mod-panel';
    el.dataset.panelId = id;
    el.style.zIndex = String(zIndex);
    el.style.background = bg;
    el.style.borderRadius = `${radius}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.opacity = String(opacity);
    this.root.appendChild(el);
    this.panels.set(id, el);
    return el;
  }

  get(id) {
    return this.panels.get(id);
  }
}

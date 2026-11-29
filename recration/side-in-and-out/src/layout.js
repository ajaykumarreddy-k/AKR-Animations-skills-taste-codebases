// Word Layout & Character Span Builder
export function createWordEl(text, { fontSize = 118, color = '#FFFFFF', className = '' } = {}) {
  const el = document.createElement('div');
  el.className = `cz-word ${className}`.trim();
  el.style.fontSize = `${fontSize}px`;
  el.style.color = color;
  el.textContent = text;
  return el;
}

export function createCharSpans(text, { fontSize = 84, color = '#000000' } = {}) {
  const wrap = document.createElement('span');
  wrap.className = 'cz-sub';
  wrap.style.fontSize = `${fontSize}px`;
  wrap.style.color = color;
  const chars = [];
  for (const ch of text) {
    const sp = document.createElement('span');
    sp.className = 'cz-ch';
    sp.textContent = ch === ' ' ? '\u00A0' : ch;
    wrap.appendChild(sp);
    chars.push(sp);
  }
  return { wrap, chars };
}

// Customizable Apple-style typography system with *accent* token support
export function parseAccentPhrase(input) {
  const tokens = String(input || '').trim().split(/\s+/).filter(Boolean);
  return tokens.map((tok) => {
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return { text: tok.slice(1, -1), blue: true };
    }
    return { text: tok, blue: false };
  });
}

export function makeTextSpan(text, { blue = false, className = '' } = {}) {
  const span = document.createElement('span');
  span.textContent = text;
  span.className = `ty-word ${blue ? 'ty-blue' : ''} ${className}`.trim();
  return span;
}

export function buildPhrase(parts, { fontSize = 36, weight = 500, letterSpacing = '-0.032em', gap = '0.26em' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'ty-phrase';
  wrap.style.fontSize = `${fontSize}px`;
  wrap.style.fontWeight = String(weight);
  wrap.style.letterSpacing = letterSpacing;
  wrap.style.gap = gap;
  const spans = [];
  for (const part of parts) {
    const sp = makeTextSpan(part.text, part);
    wrap.appendChild(sp);
    spans.push(sp);
  }
  return { wrap, spans };
}

export function createAppleLogoSvg(size = 86, [c1, c2, c3] = ['#7AB8FF', '#3E72FF', '#1145D4']) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 170 170');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.style.display = 'block';

  const defs = document.createElementNS(ns, 'defs');
  const grad = document.createElementNS(ns, 'linearGradient');
  grad.setAttribute('id', 'appleBlueGrad');
  grad.setAttribute('x1', '0%');
  grad.setAttribute('y1', '0%');
  grad.setAttribute('x2', '100%');
  grad.setAttribute('y2', '100%');
  for (const [offset, color] of [['0%', c1], ['55%', c2], ['100%', c3]]) {
    const stop = document.createElementNS(ns, 'stop');
    stop.setAttribute('offset', offset);
    stop.setAttribute('stop-color', color);
    grad.appendChild(stop);
  }
  defs.appendChild(grad);
  svg.appendChild(defs);

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', 'url(#appleBlueGrad)');
  path.setAttribute(
    'd',
    'M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.04-7.96-9.18-17.19-12.42-27.68-3.44-11.22-5.16-21.97-5.16-32.25 0-12.11 3.04-21.84 9.13-29.18 6.08-7.34 13.73-11.12 22.95-11.34 4.8 0 10.17 1.38 16.12 4.12 5.95 2.75 9.79 4.17 11.53 4.28 1.34 0 5.58-1.64 12.74-4.91 7.15-3.27 13.19-4.65 18.11-4.14 13.4 1.08 23.48 6.38 30.22 15.9-12.01 7.28-17.91 17.45-17.7 30.51.22 10.21 3.94 18.71 11.17 25.49 5.02 4.74 10.89 7.64 17.61 8.71-1.38 4.35-2.89 8.48-4.52 12.39zM119.22 31.01c0 8.05-2.94 15.58-8.82 22.58-7.08 8.31-15.65 13.11-24.97 12.37-.15-.96-.23-1.98-.23-3.07 0-7.74 3.35-16.01 9.33-22.84 2.98-3.43 6.76-6.28 11.35-8.55 4.58-2.25 8.91-3.51 12.99-3.77.23 1.12.35 2.21.35 3.28z'
  );
  svg.appendChild(path);
  return svg;
}

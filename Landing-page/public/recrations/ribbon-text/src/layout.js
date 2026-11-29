import { measureWord } from './measure.js';

function layoutRow(itemsInput, targetWidth, baseFontSize) {
  let fontSize = baseFontSize;
  const spaceRatio = 0.36;
  let measured = itemsInput.map((it) => ({ ...it, m: measureWord(it.text, fontSize, 700) }));
  let totalW = measured.reduce((s, item) => s + item.m.width, 0) + Math.max(0, itemsInput.length - 1) * fontSize * spaceRatio;

  if (totalW > targetWidth) {
    fontSize = Math.max(20, Math.floor(fontSize * (targetWidth / totalW)));
    measured = itemsInput.map((it) => ({ ...it, m: measureWord(it.text, fontSize, 700) }));
    totalW = measured.reduce((s, item) => s + item.m.width, 0) + Math.max(0, itemsInput.length - 1) * fontSize * spaceRatio;
  }

  const gap = fontSize * spaceRatio;
  let cx = -totalW / 2;
  const items = measured.map((item, idx) => {
    const x = cx + item.m.width / 2;
    cx += item.m.width + gap;
    return {
      id: idx,
      text: item.text,
      color: item.color || '#000000',
      inkColor: item.inkColor || '#000000',
      fontSize,
      width: item.m.width,
      height: item.m.height,
      compactX: x,
    };
  });

  return { items, fontSize, totalW };
}

export function computeLayout(ribbons, closingText, viewportWidth, viewportHeight) {
  const safeRibbons = (ribbons && ribbons.length ? ribbons : [{ text: 'Welcome', color: '#000000', inkColor: '#FFFFFF' }])
    .map((r) => ({ text: String(r.text || 'Text').trim() || 'Text', color: r.color || '#000000', inkColor: r.inkColor || '#000000' }));

  const closingWords = String(closingText || 'Clim Studio').trim().split(/\s+/).filter(Boolean);
  const minDim = Math.min(viewportWidth, viewportHeight);

  const mainRow = layoutRow(safeRibbons, viewportWidth * 0.68, Math.round(minDim * 0.068));

  const heroSafeW = viewportWidth * 0.78;
  const heroBase = Math.round(minDim * 0.28);
  const closingHero = closingWords.map((text, idx) => {
    let fs = heroBase;
    let m = measureWord(text, fs, 700);
    if (m.width > heroSafeW) {
      fs = Math.max(40, Math.floor(fs * (heroSafeW / m.width)));
      m = measureWord(text, fs, 700);
    }
    return { id: idx, text, fontSize: fs, width: m.width, height: m.height };
  });

  const lockupWords = (closingWords.length >= 2
    ? [closingWords[0], '—', ...closingWords.slice(1)]
    : closingWords.length ? closingWords : ['Studio']
  ).map((t) => ({ text: t, inkColor: '#000000' }));

  const closingCompact = layoutRow(lockupWords, viewportWidth * 0.36, Math.round(minDim * 0.036));

  return { viewportWidth, viewportHeight, mainRow, closingHero, closingCompact };
}

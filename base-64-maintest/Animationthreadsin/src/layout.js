/**
 * 3. Automatic Layout System
 * Computes compact horizontal phrase layout for mainWords and oversized + compact
 * layouts for closingWords, adapting deterministically to any aspect ratio.
 */
import { measureWord } from './measure.js';

function layoutRow(words, targetWidth, baseFontSize) {
  let fontSize = baseFontSize;
  const spaceRatio = 0.34;
  let measured = words.map((text) => ({ text, m: measureWord(text, fontSize, 700) }));
  let totalW = measured.reduce((s, item) => s + item.m.width, 0) + Math.max(0, words.length - 1) * fontSize * spaceRatio;

  if (totalW > targetWidth) {
    fontSize = Math.max(24, Math.floor(fontSize * (targetWidth / totalW)));
    measured = words.map((text) => ({ text, m: measureWord(text, fontSize, 700) }));
    totalW = measured.reduce((s, item) => s + item.m.width, 0) + Math.max(0, words.length - 1) * fontSize * spaceRatio;
  }

  const gap = fontSize * spaceRatio;
  let cx = -totalW / 2;
  const items = measured.map((item, idx) => {
    const x = cx + item.m.width / 2;
    cx += item.m.width + gap;
    return {
      id: idx,
      text: item.text,
      fontSize,
      width: item.m.width,
      height: item.m.height,
      compactX: x,
      compactY: 0,
    };
  });

  return { items, fontSize, totalW };
}

export function computeLayout(parsed, viewportWidth, viewportHeight) {
  const minDim = Math.min(viewportWidth, viewportHeight);
  const safeCompactW = viewportWidth * 0.62;
  const compactBase = Math.round(minDim * 0.068);

  const mainRow = layoutRow(parsed.mainWords, safeCompactW, compactBase);

  // Individual oversized layout for closing words (e.g. Clim, Studio)
  const heroSafeW = viewportWidth * 0.78;
  const heroBase = Math.round(minDim * 0.28);
  const closingHero = parsed.closingWords.map((text, idx) => {
    let fs = heroBase;
    let m = measureWord(text, fs, 700);
    if (m.width > heroSafeW) {
      fs = Math.max(40, Math.floor(fs * (heroSafeW / m.width)));
      m = measureWord(text, fs, 700);
    }
    return { id: idx, text, fontSize: fs, width: m.width, height: m.height };
  });

  // Compact final lockup (e.g. "Clim — Studio")
  const lockupWords = parsed.closingWords.length >= 2
    ? [parsed.closingWords[0], '—', ...parsed.closingWords.slice(1)]
    : parsed.closingWords;
  const closingCompact = layoutRow(lockupWords, viewportWidth * 0.34, Math.round(minDim * 0.036));

  return {
    viewportWidth,
    viewportHeight,
    mainRow,
    closingHero,
    closingCompact,
  };
}

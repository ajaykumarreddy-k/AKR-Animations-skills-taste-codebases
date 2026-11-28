/**
 * 3. Automatic Composition & Layout System
 * Deterministically groups arbitrary parsed lines into balanced visual scenes,
 * chooses optimal font sizes for any aspect ratio (1920x1080, 1080x1920, 1440x1440),
 * handles very long words without awkward breaks, and prevents overlaps.
 */
import { measureWord } from './measure.js';

function splitLongLine(words, maxWordsPerGroup = 4) {
  if (words.length <= maxWordsPerGroup) return [words];
  const groups = [];
  let i = 0;
  while (i < words.length) {
    const remaining = words.length - i;
    const take = remaining <= maxWordsPerGroup ? remaining : Math.ceil(remaining / Math.ceil(remaining / maxWordsPerGroup));
    groups.push(words.slice(i, i + take));
    i += take;
  }
  return groups;
}

export function computeLayout(parsed, viewportWidth, viewportHeight) {
  const safeW = viewportWidth * 0.86;
  const isPortrait = viewportHeight > viewportWidth;
  const baseFontSize = Math.round(Math.min(viewportWidth, viewportHeight) * (isPortrait ? 0.112 : 0.115));

  // Keep each input line as its own scene unless it has > 6 words
  const rawChunks = [];
  for (const line of parsed.lines) {
    const subGroups = splitLongLine(line.words, isPortrait ? 4 : 6);
    for (const grp of subGroups) {
      rawChunks.push(grp);
    }
  }

  // Group into scenes matching the 7-phase rhythm (adaptable to 1..N chunks)
  const scenes = rawChunks.map((words, sceneIdx) => {
    // Determine font size so the full phrase fits comfortably inside safeW
    let fontSize = baseFontSize;
    const totalChars = words.reduce((acc, w) => acc + w.text.length, 0) + words.length;
    if (totalChars > 24) fontSize = Math.round(baseFontSize * 0.82);
    if (words.length === 1 && words[0].text.length <= 8) fontSize = Math.round(baseFontSize * 1.35);

    const spaceWidth = fontSize * 0.36;
    let measured = words.map((w) => ({
      ...w,
      metrics: measureWord(w.text, fontSize, 700),
    }));

    let totalWidth = measured.reduce((s, m) => s + m.metrics.width, 0) + Math.max(0, measured.length - 1) * spaceWidth;

    // Scale down deterministically if phrase or single ultra-long word exceeds safeW
    if (totalWidth > safeW) {
      const ratio = safeW / totalWidth;
      fontSize = Math.max(28, Math.floor(fontSize * ratio));
      const adjSpace = fontSize * 0.36;
      measured = words.map((w) => ({
        ...w,
        metrics: measureWord(w.text, fontSize, 700),
      }));
      totalWidth = measured.reduce((s, m) => s + m.metrics.width, 0) + Math.max(0, measured.length - 1) * adjSpace;
    }

    const finalSpace = fontSize * 0.36;
    let cursorX = -totalWidth / 2;
    const positionedWords = measured.map((m) => {
      const centerX = cursorX + m.metrics.width / 2;
      cursorX += m.metrics.width + finalSpace;
      return {
        text: m.text,
        globalIndex: m.globalIndex,
        isImportant: m.isImportant,
        fontSize,
        width: m.metrics.width,
        height: m.metrics.height,
        x: centerX,
        y: 0,
      };
    });

    // Identify focal word for camera zoom/tracking
    let focalWord = positionedWords[positionedWords.length - 1];
    for (const pw of positionedWords) {
      if (pw.isImportant) focalWord = pw;
    }

    return {
      sceneIndex: sceneIdx,
      words: positionedWords,
      totalWidth,
      fontSize,
      focalWord,
    };
  });

  return { scenes, viewportWidth, viewportHeight };
}

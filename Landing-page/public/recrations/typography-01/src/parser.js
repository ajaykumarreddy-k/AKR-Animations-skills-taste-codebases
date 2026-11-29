const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'for',
  'with', 'by', 'from', 'your', 'their', 'our', 'my', 'its', 'is', 'are', 'be',
  'them', 'this', 'that', 'these', 'those', 'into', 'out'
]);

export function parseText(rawText) {
  const cleanedLines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);

  if (cleanedLines.length === 0) {
    return {
      lines: [{ index: 0, text: 'Typography', words: [{ text: 'Typography', index: 0, globalIndex: 0, weight: 1, isImportant: true }] }],
      totalWords: 1,
    };
  }

  let globalIndex = 0;
  const lines = cleanedLines.map((lineText, lineIndex) => {
    const rawWords = lineText.split(' ').filter(Boolean);
    const scored = rawWords.map((w, idx) => {
      const bare = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      const isStop = STOP_WORDS.has(bare);
      const lenScore = Math.min(1, bare.length / 10);
      const posScore = idx === rawWords.length - 1 ? 0.35 : idx === 0 ? 0.2 : 0.05;
      return {
        text: w,
        index: idx,
        globalIndex: globalIndex++,
        weight: (isStop ? 0.2 : 0.65) + lenScore * 0.4 + posScore,
        isStop,
        isImportant: false,
      };
    });

    let bestIdx = 0;
    for (let i = 1; i < scored.length; i++) {
      if (scored[i].weight > scored[bestIdx].weight) bestIdx = i;
    }
    if (scored[bestIdx]) scored[bestIdx].isImportant = true;

    return { index: lineIndex, text: lineText, words: scored };
  });

  return { lines, totalWords: globalIndex };
}

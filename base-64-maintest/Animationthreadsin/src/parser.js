/**
 * 1. Text Parsing System
 * Parses arbitrary user input into main phrase words + closing reveal words.
 * Default: Line 1 = "Welcome To Our New Identity", Line 2 = "Clim Studio".
 */

export function parseInput(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      mainWords: ['Welcome', 'To', 'Our', 'New', 'Identity'],
      closingWords: ['Clim', 'Studio'],
    };
  }

  if (lines.length === 1) {
    const words = lines[0].split(' ').filter(Boolean);
    if (words.length <= 2) {
      return { mainWords: words, closingWords: words };
    }
    return {
      mainWords: words,
      closingWords: words.slice(-2),
    };
  }

  // Last line is closing reveal (e.g. "Clim Studio"); all preceding lines form main phrase
  const closingWords = lines[lines.length - 1].split(' ').filter(Boolean);
  const mainWords = lines.slice(0, -1).join(' ').split(' ').filter(Boolean);

  return { mainWords, closingWords };
}

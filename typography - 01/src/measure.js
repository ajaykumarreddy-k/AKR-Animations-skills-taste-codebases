/**
 * 2. Typography Measurement System
 * Explicitly loads Google Sans 700 before measuring, and applies tight
 * editorial letter-spacing (-0.03em) matching the WebGL texture renderer.
 */

export const FONT_FAMILY = "'Google Sans', 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
export const LETTER_SPACING = '-0.03em';

const measureCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const measureCtx = measureCanvas ? measureCanvas.getContext('2d') : null;

export async function waitForFonts() {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.load(`700 96px ${FONT_FAMILY}`);
    } catch {}
    await document.fonts.ready;
  }
}

export function measureWord(text, fontSize, fontWeight = 700) {
  if (!measureCtx) {
    return {
      width: text.length * fontSize * 0.54,
      height: fontSize * 1.15,
      ascent: fontSize * 0.85,
      descent: fontSize * 0.22,
    };
  }
  measureCtx.font = `${fontWeight} ${fontSize}px ${FONT_FAMILY}`;
  if ('letterSpacing' in measureCtx) measureCtx.letterSpacing = LETTER_SPACING;
  const metrics = measureCtx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.78;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.22;
  return {
    width: Math.max(8, metrics.width),
    height: ascent + descent,
    ascent,
    descent,
  };
}

export const FONT_FAMILY = "'Google Sans', 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
export const LETTER_SPACING = '-0.03em';

const measureCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const measureCtx = measureCanvas ? measureCanvas.getContext('2d') : null;

export async function waitForFonts() {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load(`700 96px ${FONT_FAMILY}`),
        document.fonts.load(`italic 800 96px ${FONT_FAMILY}`),
      ]);
    } catch {}
    await document.fonts.ready;
  }
}

export function measureText(text, fontSize, fontStyle = '700') {
  if (!measureCtx) return { width: text.length * fontSize * 0.54, height: fontSize * 1.15 };
  measureCtx.font = `${fontStyle} ${fontSize}px ${FONT_FAMILY}`;
  if ('letterSpacing' in measureCtx) measureCtx.letterSpacing = LETTER_SPACING;
  const m = measureCtx.measureText(text);
  const ascent = m.actualBoundingBoxAscent || fontSize * 0.78;
  const descent = m.actualBoundingBoxDescent || fontSize * 0.22;
  return { width: Math.max(4, m.width), height: ascent + descent };
}

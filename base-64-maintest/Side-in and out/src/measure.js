// Typography Measurement System (Canvas 2D + DOM font readiness)
const measureCanvas = document.createElement('canvas');
const mCtx = measureCanvas.getContext('2d');

export async function waitForFonts() {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.load('400 100px "SixCaps"');
    await document.fonts.load('400 100px "BebasNeue"');
    await document.fonts.ready;
  }
}

export function measureTextWidth(text, fontSize, fontFamily = '"SixCaps", sans-serif') {
  mCtx.font = `400 ${fontSize}px ${fontFamily}`;
  return mCtx.measureText(text).width;
}

import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function captureSite(url, workDir) {
  const chunksDir = path.join(workDir, 'chunks');
  await fs.mkdir(chunksDir, { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  console.log('[1/4] Navigating to', url);
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);

  // Scroll through once to trigger lazy images & scroll animations
  const totalHeight = await page.evaluate(() =>
    Math.min(18000, Math.max(document.body.scrollHeight, document.documentElement.scrollHeight))
  );
  for (let y = 0; y <= totalHeight; y += 500) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await page.waitForTimeout(140);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);

  // Auto-detect site metadata, hero elements, cards, thumbnails, and chips
  const detected = await page.evaluate(() => {
    const rectOf = (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.left + window.scrollX),
        y: Math.round(r.top + window.scrollY),
        w: Math.round(r.width),
        h: Math.round(r.height),
        radius: parseFloat(getComputedStyle(el).borderRadius) || 0,
      };
    };

    const overlaps = (a, b, pad = 10) =>
      !(a.x + a.w - pad <= b.x || b.x + b.w - pad <= a.x || a.y + a.h - pad <= b.y || b.y + b.h - pad <= a.y);

    // Metadata / Brand
    const title = document.title || '';
    const h1 = document.querySelector('h1')?.innerText?.trim() || '';
    const hostBrand = location.hostname.replace(/^www\./, '').split('.')[0].toUpperCase();
    const guessedBrand = (h1 && h1.length < 36 ? h1 : title.split(/[—|–-]/)[0].trim()) || hostBrand;

    // 1. Hero chips/images (y < 1050, moderate size)
    const chips = [];
    document.querySelectorAll('img, svg').forEach((el) => {
      const r = rectOf(el);
      if (r.y >= 120 && r.y + r.h <= 1050 && r.w >= 36 && r.w <= 340 && r.h >= 36 && r.h <= 280) {
        if (!chips.some((c) => overlaps(c, r, 6))) chips.push(r);
      }
    });

    // 2. Cards (rounded or shadowed or bordered containers below hero, 240 <= w <= 1280, 140 <= h <= 760)
    const cardCandidates = [];
    document.querySelectorAll('article, section > div, main div, a').forEach((el) => {
      const r = rectOf(el);
      if (r.y < 950 || r.w < 240 || r.w > 1280 || r.h < 150 || r.h > 760) return;
      const st = getComputedStyle(el);
      const hasCardStyle =
        (parseFloat(st.borderRadius) || 0) >= 8 ||
        (st.boxShadow && st.boxShadow !== 'none') ||
        (st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent');
      if (!hasCardStyle) return;
      // Skip full-bleed background wrappers
      if (r.w > 1340) return;
      cardCandidates.push({ el, rect: r });
    });

    // Deduplicate nested/overlapping cards (prefer medium-large cards)
    const cards = [];
    for (const c of cardCandidates) {
      if (cards.length >= 12) break;
      if (!cards.some((existing) => overlaps(existing.rect, c.rect, 24))) {
        // Find an inner thumbnail inside this card
        let thumb = null;
        const innerImgs = [...c.el.querySelectorAll('img, canvas, video')];
        for (const im of innerImgs) {
          const ir = rectOf(im);
          if (ir.w >= 140 && ir.h >= 100 && ir.w < c.rect.w * 0.92) {
            thumb = ir;
            break;
          }
        }
        cards.push({ rect: c.rect, thumb });
      }
    }

    return {
      title,
      guessedBrand: guessedBrand.slice(0, 32).toUpperCase(),
      chips: chips.slice(0, 8),
      cards: cards.map((c) => ({ card: c.rect, thumb: c.thumb })),
    };
  });

  // Capture seamless CDP chunks (each <= 5000 CSS px = 10000 px @ 2x, well under Skia 16384px limit)
  const cdp = await context.newCDPSession(page);
  const chunkH = 5000;
  const chunks = [];
  let idx = 0;
  for (let y = 0; y < totalHeight; y += chunkH) {
    const h = Math.min(chunkH, totalHeight - y);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      fromSurface: true,
      clip: { x: 0, y, width: 1440, height: h, scale: 2 },
    });
    const file = `chunk_${idx}.png`;
    await fs.writeFile(path.join(chunksDir, file), Buffer.from(data, 'base64'));
    chunks.push({ file, yCss: y, hCss: h });
    idx++;
  }

  const captureMeta = {
    url,
    width: 1440,
    height: totalHeight,
    dpr: 2,
    chunks,
    ...detected,
  };
  await fs.writeFile(path.join(workDir, 'capture-meta.json'), JSON.stringify(captureMeta, null, 2));
  console.log(`Captured ${totalHeight}px (${chunks.length} chunks), detected ${detected.chips.length} hero elements & ${detected.cards.length} cards`);

  await browser.close();
  return captureMeta;
}

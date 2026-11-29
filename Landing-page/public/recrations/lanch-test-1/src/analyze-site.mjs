import { loadPlaywright, getChromeExecutable } from './resolve-deps.mjs';
import { DEFAULT_CONFIG } from './default-config.mjs';

function normalizeUrl(raw) {
  let u = raw.trim();
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return new URL(u).href;
}

function rgbToHex(rgb) {
  const m = rgb && rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return null;
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 35 || max < 40 || min > 225) return null;
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function cleanText(s, max = 64) {
  if (!s) return '';
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).trim() + '…' : t;
}

export async function analyzeSite(rawUrl) {
  const targetUrl = normalizeUrl(rawUrl);
  const parsed = new URL(targetUrl);
  const domain = parsed.hostname.replace(/^www\./, '');
  const fallbackBrand = domain.split('.')[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch({ executablePath: getChromeExecutable(), headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(1600);

    const data = await page.evaluate(() => {
      const ogSite = document.querySelector('meta[property="og:site_name"]')?.content?.trim() || '';
      const title = document.title?.trim() || '';
      const h1 = document.querySelector('h1')?.innerText?.trim().replace(/\s+/g, ' ') || '';
      const metaDesc =
        document.querySelector('meta[name="description"]')?.content?.trim() ||
        document.querySelector('meta[property="og:description"]')?.content?.trim() || '';
      const themeColor = document.querySelector('meta[name="theme-color"]')?.content?.trim() || '';

      const candidates = [];
      document.querySelectorAll('a, button, [role="button"]').forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') candidates.push(cs.backgroundColor);
        if (cs.color) candidates.push(cs.color);
      });

      const headings = Array.from(document.querySelectorAll('h2, h3'))
        .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
        .filter((t) => t.length >= 6 && t.length <= 68)
        .slice(0, 8);

      const ctas = Array.from(document.querySelectorAll('a, button'))
        .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
        .filter((t) => t.length >= 4 && t.length <= 32)
        .slice(0, 8);

      const bodyText = (document.body?.innerText || '').slice(0, 3000);
      return { ogSite, title, h1, metaDesc, themeColor, candidates: candidates.slice(0, 40), headings, ctas, bodyText };
    });

    let brandName = data.ogSite || (data.title ? data.title.split(/[|\-–—:]/)[0].trim() : '');
    if (!brandName || brandName.length > 26) brandName = fallbackBrand;
    const brandSlug = brandName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'app';

    let accentColor = null;
    if (data.themeColor && /^#[0-9a-f]{6}$/i.test(data.themeColor)) accentColor = data.themeColor.toUpperCase();
    if (!accentColor) {
      for (const c of data.candidates) {
        const hex = rgbToHex(c);
        if (hex) { accentColor = hex; break; }
      }
    }

    const stop = new Set(['the', 'your', 'with', 'that', 'this', 'from', 'for', 'and', 'build', 'make', 'more', 'best', 'platform', 'tools', 'into', 'just', 'every']);
    const words = (data.h1 || data.metaDesc || data.title || '')
      .toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/)
      .filter((w) => w.length >= 4 && !stop.has(w));
    const topic = words[0] || 'workflow';
    const topicCap = topic.charAt(0).toUpperCase() + topic.slice(1);

    const h0 = cleanText(data.headings[0] || '', 44);
    const h1Line = cleanText(data.h1 || data.metaDesc || `${brandName} built for speed.`, 58);
    const h2Line = cleanText(data.headings[1] || `Built with ${brandName}.`, 44);
    const h3Line = cleanText(data.headings[2] || `Zero manual friction.`, 44);
    const ctaText = cleanText(data.ctas.find((c) => /start|try|get|launch|create|book|demo|free/i.test(c)) || `Start with ${brandName}`, 28);

    const config = {
      ...DEFAULT_CONFIG,
      brandName,
      domain,
      logoLetter: (brandName.replace(/[^a-zA-Z0-9]/g, '')[0] || 'A').toUpperCase(),
      accentColor: accentColor || '#F2381A',

      hookIntro: "Let's talk",
      hookAccent: `${topic}.`,
      hookHero: topicCap,

      s2Caption: `Legacy ${topic} tools haven't really changed since`,
      s2FromYear: 2026,
      s2ToYear: 2014,

      s3Title: h0 || `Setup ${topic}`,
      s3StepLabel: 'Step 3 of 7',
      s3Step1: `Configure ${topic}`,
      s3Step2: 'Connect 14 settings',
      s3Step3: 'Wait for export',
      s3Step4: 'Manual review',
      s3Caption: `Same manual ${topic}. Same slow steps.`,
      s3CaptionAccent: 'Since 2014.',

      s4Line1: `Hours lost every week on manual ${topic}.`,
      s4Line2Accent: '80%',
      s4Line2Rest: 'of that work can be automated.',
      s4Line3Prefix: 'You still pay for',
      s4Line3Accent: 'every wasted hour.',

      s5Left1: 'Calculating the cost...',
      s5Left2: 'Your stack grew. So did the bill.',
      s5Prices: '49, 89, 149, 228, 328, 612',

      s6Caption1: 'Your team ships fast now.',
      s6Cmd: `run ${brandName.toLowerCase()} --target "${topic}"`,
      s6OldTool: `Legacy ${topic} v6.2`,
      s6Caption2: `And old ${topic} tools can't`,
      s6Caption2Accent: 'keep up.',
      s6ErrTitle: 'Error: no automation.',
      s6ErrSub: 'Slow UI. Manual steps. No API.',

      s7Word1: 'well..',
      s7Word2: 'now',
      s7Word3: 'it can.',

      s8Tagline: h1Line.replace(/\.$/, ''),
      s8TaglineAccent: `with ${brandName}.`,

      s9Title: 'Built for the stack you',
      s9TitleAccent: 'already use.',
      s9Nodes: ['Claude Code', 'Codex', 'ChatGPT', 'Cursor'],
      s9ToolsCount: 126,
      s9ToolsSuffix: 'workflows · API · CLI',

      s10Cmd: `launch ${topic} with ${brandName.toLowerCase()}`,
      s10Log1Cmd: `${brandSlug}.analyze`,
      s10Log1Arg: `(url: "${domain}")`,
      s10Log1Res: '312 items ready',
      s10Log2Cmd: `${brandSlug}.optimize`,
      s10Log2Arg: `(mode: "auto")`,
      s10Log2Res: '312 enhanced',
      s10Log3Cmd: `${brandSlug}.publish`,
      s10Log3Arg: `(target: "live")`,
      s10Log3Res: '312 shipped',
      s10DoneText: `Done with ${brandName}. Live in seconds.`,
      s10TopPill1: '312 ready',
      s10TopPill2: brandName.toLowerCase(),
      s10WorkflowPill: `${brandName}: Shipped`,

      s11Line1: h2Line,
      s11Line2: h3Line,
      s11Card1Label: 'Items processed',
      s11Card1Value: 250000,
      s11Card2Label: 'Setup fee',
      s11Card2Value: '$0',
      s11Sub: cleanText(data.metaDesc || `Try ${brandName} free at ${domain}.`, 68),

      s12Cta: `${ctaText} · ${domain}`.slice(0, 34),
      s12Sub: `${brandName} · ${domain}`,
    };

    return { url: targetUrl, scraped: data, config };
  } finally {
    await browser.close();
  }
}

import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

work_dir = sys.argv[1] if len(sys.argv) > 1 else 'work'
assets_dir = os.path.join(work_dir, 'assets')
os.makedirs(assets_dir, exist_ok=True)

with open(os.path.join(work_dir, 'capture-meta.json')) as f:
    meta = json.load(f)

dpr = meta['dpr']
W = meta['width'] * dpr
H = meta['height'] * dpr

# 1. Stitch CDP chunks into fullpage
full = Image.new('RGBA', (W, H), (255, 255, 255, 255))
for ch in meta['chunks']:
    im = Image.open(os.path.join(work_dir, 'chunks', ch['file'])).convert('RGBA')
    full.paste(im, (0, int(round(ch['yCss'] * dpr))))

arr_rgb = np.array(full.convert('RGB'))
base = full.copy()

def round_mask(w, h, r):
    mask = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, w - 1, h - 1), radius=max(1, r), fill=255)
    return mask

def sample_border_color(x, y, w, h):
    px0 = max(0, int(round(x * dpr)) - 6)
    py0 = max(0, int(round(y * dpr)) - 6)
    px1 = min(W - 1, int(round((x + w) * dpr)) + 6)
    py1 = min(H - 1, int(round((y + h) * dpr)) + 6)
    samples = []
    if py0 > 0:
        samples.append(arr_rgb[py0, px0:px1:4])
    if py1 < H - 1:
        samples.append(arr_rgb[py1, px0:px1:4])
    if px0 > 0:
        samples.append(arr_rgb[py0:py1:4, px0])
    if px1 < W - 1:
        samples.append(arr_rgb[py0:py1:4, px1])
    if not samples:
        return (248, 248, 248, 255)
    pts = np.vstack(samples)
    med = np.median(pts, axis=0).astype(int)
    return (int(med[0]), int(med[1]), int(med[2]), 255)

def crop_css(x, y, w, h, radius_css=0):
    px0 = max(0, int(round(x * dpr)))
    py0 = max(0, int(round(y * dpr)))
    pw = max(2, min(W - px0, int(round(w * dpr))))
    ph = max(2, min(H - py0, int(round(h * dpr))))
    c = full.crop((px0, py0, px0 + pw, py0 + ph)).copy()
    if radius_css > 0:
        c.putalpha(round_mask(pw, ph, int(round(radius_css * dpr))))
    return c

def fill_socket_css(canvas, x, y, w, h, color):
    px0 = max(0, int(round(x * dpr)))
    py0 = max(0, int(round(y * dpr)))
    pw = max(2, min(W - px0, int(round(w * dpr))))
    ph = max(2, min(H - py0, int(round(h * dpr))))
    d = ImageDraw.Draw(canvas)
    d.rectangle((px0, py0, px0 + pw - 1, py0 + ph - 1), fill=color)

# Hero Card (top 1440 x 980 CSS, 38px rounded)
hc_h = min(980, meta['height'])
crop_css(0, 0, 1440, hc_h, radius_css=38).save(os.path.join(assets_dir, 'hero_card.png'))

# Hero chips / elements
chips_out = []
for i, ch in enumerate(meta.get('chips', [])):
    r = max(12, ch.get('radius', 16))
    crop_css(ch['x'], ch['y'], ch['w'], ch['h'], radius_css=r).save(os.path.join(assets_dir, f'chip_{i}.png'))
    bg = sample_border_color(ch['x'], ch['y'], ch['w'], ch['h'])
    fill_socket_css(base, ch['x'], ch['y'], ch['w'], ch['h'], bg)
    chips_out.append({**ch, 'file': f'chip_{i}.png'})

# Cards & Thumbnails
cards_out = []
for i, item in enumerate(meta.get('cards', [])):
    c = item['card']
    cr = max(16, c.get('radius', 20))
    card_im = crop_css(c['x'], c['y'], c['w'], c['h'], radius_css=cr)
    card_bg = sample_border_color(c['x'], c['y'], c['w'], c['h'])
    fill_socket_css(base, c['x'], c['y'], c['w'], c['h'], card_bg)

    thumb_out = None
    t = item.get('thumb')
    if t and t['w'] >= 120 and t['h'] >= 90:
        tr = max(12, t.get('radius', 14))
        crop_css(t['x'], t['y'], t['w'], t['h'], radius_css=tr).save(os.path.join(assets_dir, f'thumb_{i}.png'))
        # Fill thumb socket inside card_im
        t_bg = sample_border_color(t['x'], t['y'], t['w'], t['h'])
        d = ImageDraw.Draw(card_im)
        tx0 = int(round((t['x'] - c['x']) * dpr))
        ty0 = int(round((t['y'] - c['y']) * dpr))
        tw = int(round(t['w'] * dpr))
        th = int(round(t['h'] * dpr))
        d.rounded_rectangle((tx0, ty0, tx0 + tw, ty0 + th), radius=int(tr * dpr), fill=t_bg)
        thumb_out = {**t, 'file': f'thumb_{i}.png'}

    card_im.save(os.path.join(assets_dir, f'card_{i}.png'))
    cards_out.append({'index': i, 'card': {**c, 'file': f'card_{i}.png'}, 'thumb': thumb_out})

# Slice base floor into strips <= 3800px tall
max_strip_px = 3800
num_strips = max(1, (H + max_strip_px - 1) // max_strip_px)
strip_h_px = (H + num_strips - 1) // num_strips
strips = []
for i in range(num_strips):
    py0 = i * strip_h_px
    py1 = min(H, (i + 1) * strip_h_px)
    fname = f'strip_{i}.png'
    base.crop((0, py0, W, py1)).save(os.path.join(assets_dir, fname))
    strips.append({'file': fname, 'yCss': py0 / dpr, 'hCss': (py1 - py0) / dpr})

manifest = {
    'pageWidthCss': meta['width'],
    'pageHeightCss': meta['height'],
    'heroCardHeightCss': hc_h,
    'dpr': dpr,
    'strips': strips,
    'chips': chips_out,
    'cards': cards_out,
}
with open(os.path.join(assets_dir, 'manifest.json'), 'w') as f:
    json.dump(manifest, f, indent=2)

print(f'[2/4] Prepared {len(strips)} floor strips, {len(chips_out)} chips, {len(cards_out)} cards')

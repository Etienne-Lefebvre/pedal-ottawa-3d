"""Lays the fronts cut out by tools/photo-houses.py on sheets, to be read by eye: python -I tools/house-sheets.py <folder> <first> <how many> [largest misfit, .5] [--ids=file]
Writes <folder>/h<first>.jpg and <folder>/h<first>.json: the number on the sheet -> building, picture"""
import sys, os, json, math
from PIL import Image, ImageDraw, ImageFont, ImageStat
D, first, count = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); worst = float(sys.argv[4]) if len(sys.argv) > 4 and not sys.argv[4].startswith('--') else .5; ids = next((a[6:] for a in sys.argv if a.startswith('--ids=')), None)
cuts = json.load(open(os.path.join(D, 'cuts.json'))); best = {k: min(v, key=lambda c: c[2] - .5 * c[3]) for k, v in cuts.items()}; order = [i for i in open(ids).read().split() if i in best] if ids else sorted(best)
L = [k for k in order if best[k][2] <= worst][first:first + count]; CW, CH, N = 196, 148, 8; font = ImageFont.load_default(13); W = Image.new('RGB', (CW * N, CH * math.ceil(len(L) / N)), (30, 30, 30)); d = ImageDraw.Draw(W); out = {}
for i, k in enumerate(L):
    c = best[k]; im = Image.open(os.path.join(D, 'cuts', c[0])).convert('RGB'); m = ImageStat.Stat(im).mean; m = sum(m) / 3
    if m < 100: g = max(.55, math.log(105 / 255) / math.log(max(m, 20) / 255)); im = im.point([int(255 * (v / 255) ** g) for v in range(256)] * 3)
    im.thumbnail((CW - 2, CH - 2)); x, y = i % N * CW, i // N * CH; W.paste(im, (x, y + CH - 2 - im.height)); t = str(i + 1); d.rectangle((x, y, x + 6 + 8 * len(t), y + 15), fill=(0, 0, 0)); d.text((x + 2, y), t, fill=(255, 235, 120), font=font); out[i + 1] = [k, c[0], c[1], c[2]]
W.save(os.path.join(D, f'h{first}.jpg'), quality=86); json.dump(out, open(os.path.join(D, f'h{first}.json'), 'w')); print(len(L), 'of', len(order))

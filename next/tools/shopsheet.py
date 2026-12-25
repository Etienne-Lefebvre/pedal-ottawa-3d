"""The sheet of pictures behind and on the shop windows (next/src/facade/shops.js), made Ottawa's: the engine's sheet with two things replaced.
The row of shops that the glass mirrors was a street in London with made-up names. Now it is a row on Bank Street, taken in this ride, without its lettering.
The bills on the glass that belong to Britain (a flat in pounds, To Let, a hygiene mark, puddings, the day's pie) are drawn anew, most of them in English and French.
Everything else stays: rooms, people and goods come from Poly Haven (CC0) and the engine's own models (src/credits.js).

  node next/look.mjs <folder>/day row=-64.44,946.92,4.7,239.1,0,38.92 --season=summer --time=noon --size=2048x512      and <folder>/night with --time=night
  python -I next/tools/shopsheet.py <the engine's public/data> <folder>       writes next/data/shops.webp and shops-s.webp
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
SRC, ROW = sys.argv[1], sys.argv[2]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data')
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055)
sheet = np.asarray(Image.open(os.path.join(SRC, 'shops.webp')).convert('RGBA')).copy()


def picture(name):
    im = Image.open(os.path.join(ROW, name, 'row.jpg')).convert('RGB'); assert im.size == (2048, 512); a = np.asarray(im).copy()
    for x0, x1, top, end in ((236, 2048, 290, 314), (0, 236, 322, 340)):                                                    # the name boards without their names: every row takes on the colour it mostly has round there
        for y in range(top, end): row = a[y, x0:x1].copy(); a[y, x0:x1] = [np.median(row[max(0, i - 110):i + 111], axis=0) for i in range(x1 - x0)]
    return lin(a / 255.)


day, night = picture('day'), picture('night'); y = np.arange(512)[:, None, None]; shops = np.clip((y - 312) / 6, 0, 1) * np.clip((474 - y) / 6, 0, 1)
bright = night @ np.array([.21, .72, .07]); c = day * 1.15; c = c * (1 - shops) + np.maximum(c, night * .9) * shops          # behind the glass the rooms are lit
a = np.sqrt(np.clip((bright - .04) * .8, 0, 1)); a[:70, 1172:] *= 0                                                       # no light comes from the sky
old = sheet[4096:4608, :2048].astype(float); print('brightness before', lin(old[..., :3] / 255).mean().round(3), 'now', (c / (1 + .75 * c)).mean().round(3), 'lit at night before', (old[..., 3] / 255).mean().round(3), 'now', a.mean().round(3))
sheet[4096:4608, :2048, :3] = np.clip(srgb(c / (1 + .75 * c)) * 255 + .5, 0, 255); sheet[4096:4608, :2048, 3] = a * 255

F = lambda px, bold=True, serif=False: ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', ('georgiab.ttf' if bold else 'georgia.ttf') if serif else ('arialbd.ttf' if bold else 'arial.ttf')), px)
K = 4                                                                                                                       # drawn four times as large


def bill(n, draw, keep=False):
    im = Image.new('RGBA', (192 * K, 256 * K)); draw(ImageDraw.Draw(im)); im = np.asarray(im.resize((192, 256), Image.LANCZOS)).astype(float); al = im[..., 3:] / 255; rgb = lin(im[..., :3] / 255) * .62; rgb = srgb(rgb / (1 + .75 * rgb)) * 255 * al
    cell = sheet[3840:4096, n * 192:n * 192 + 192]
    if keep: cell[:] = np.clip(cell * (1 - al) + np.concatenate([rgb, al * 255], 2), 0, 255)
    else: cell[:] = np.concatenate([rgb, al * 255], 2)


def text(d, x, y, s, f, fill): d.text((x * K, y * K), s, font=f, fill=fill, anchor='mm')
def box(d, x0, y0, x1, y1, fill, r=0): d.rounded_rectangle([x0 * K, y0 * K, x1 * K, y1 * K], r * K, fill=fill)
def lines(d, x0, x1, ys, fill):
    for i, v in enumerate(ys): box(d, x0, v, x1 - i * 17 % 40, v + 2, fill)


INK, PAPER, BLUE, RED = '#22262a', '#f1eee6', '#1c4a86', '#b3261e'


def lease(d): box(d, 6, 60, 186, 196, PAPER); text(d, 96, 92, 'FOR LEASE', F(27 * K), BLUE); text(d, 96, 126, 'À LOUER', F(31 * K), BLUE); text(d, 96, 158, 'commercial', F(15 * K, False), INK); lines(d, 40, 152, (174, 183), '#8a8a86')


def home(d):
    box(d, 26, 30, 166, 226, PAPER); box(d, 34, 38, 158, 120, '#9db7c6'); box(d, 52, 76, 112, 120, '#8a4a3a'); d.polygon([(46 * K, 76 * K), (82 * K, 50 * K), (118 * K, 76 * K)], fill='#4a4642'); box(d, 62, 88, 74, 100, '#e8e2cf'); box(d, 88, 88, 100, 120, '#2f4a3a')
    text(d, 96, 140, 'FOR SALE', F(20 * K), RED); text(d, 96, 164, 'À VENDRE', F(20 * K), RED); lines(d, 40, 150, (182, 192, 202, 212), '#8a8a86')


def stickers(d):
    box(d, 22, 48, 92, 92, '#e9e9e6', 5); text(d, 57, 62, 'CARDS', F(13 * K), BLUE); text(d, 57, 79, 'CARTES', F(13 * K), BLUE); box(d, 102, 48, 174, 92, '#e9e9e6', 5); text(d, 138, 62, 'PUSH', F(13 * K), INK); text(d, 138, 79, 'POUSSEZ', F(13 * K), INK)
    d.ellipse([28 * K, 104 * K, 86 * K, 162 * K], fill='#e9e9e6', outline=RED, width=6 * K); box(d, 40, 130, 70, 137, INK); d.line([(38 * K, 114 * K), (76 * K, 152 * K)], fill=RED, width=6 * K); box(d, 102, 108, 174, 156, '#27303c', 5); text(d, 138, 124, 'Wi-Fi', F(16 * K), '#eeeeea'); text(d, 138, 143, 'gratuit · free', F(10 * K), '#eeeeea')


def sale(d): box(d, 8, 6, 184, 250, '#c3211b'); text(d, 96, 46, 'up to · jusqu’à', F(17 * K, False, True), PAPER); text(d, 96, 92, 'SALE', F(50 * K), PAPER); text(d, 96, 140, 'SOLDES', F(38 * K), PAPER); text(d, 96, 194, '50 %', F(46 * K), PAPER)


def hours(d):
    text(d, 96, 44, 'HOURS · HEURES', F(15 * K), PAPER)
    for i, (a, b, c) in enumerate((('Mon–Fri', 'lun–ven', '9–18'), ('Sat', 'sam', '10–17'), ('Sun', 'dim', '—'))): text(d, 44, 80 + i * 30, a, F(13 * K), PAPER); text(d, 98, 80 + i * 30, b, F(13 * K, False), PAPER); text(d, 154, 80 + i * 30, c, F(14 * K), PAPER)


def today(d):
    hand = lambda px: ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts/segoeprb.ttf'), px)
    box(d, 8, 6, 184, 250, '#8a6a42', 2); box(d, 16, 14, 176, 242, '#22282a'); text(d, 96, 38, 'Today', hand(22 * K), PAPER); text(d, 96, 66, 'Aujourd’hui', hand(19 * K), PAPER)
    for i, (s, c) in enumerate((('soup · soupe', PAPER), ('chili', '#e6cf7a'), ('sandwich', PAPER), ('salade · salad', '#e3a9a0'))): text(d, 96, 104 + i * 29, s, hand(16 * K), c)


def desserts(paper, ink): return lambda d: (box(d, 56, 172, 136, 187, paper), text(d, 96, 179, 'Desserts', F(12 * K, True, True), ink))


def cell_colour(n, x, y): p = sheet[3840 + y, n * 192 + x, :3] / 255.; v = lin(p); v = v / (1 - .75 * v) / .62; return tuple(int(q) for q in np.clip(srgb(v) * 255 + .5, 0, 255))


for n, ink in ((6, '#a5352c'), (7, '#c9a24a')): bill(n, desserts(cell_colour(n, 96, 201), ink), True)
bill(4, sale); bill(8, hours); bill(15, today); bill(10, stickers); bill(11, lease); bill(14, home)
im = Image.fromarray(sheet, 'RGBA'); half = Image.merge('RGBA', [c.resize((im.width // 2, im.height // 2), Image.BOX) for c in im.split()])     # channel by channel: Pillow drops the colour where alpha is 0, and in the mirrored street alpha is only the light at night
for name, p in (('shops.webp', im), ('shops-s.webp', half)): f = os.path.join(OUT, name); p.save(f, quality=86, method=6, exact=True); print(name, os.path.getsize(f) // 1000, 'kB, the engine\'s', os.path.getsize(os.path.join(SRC, name)) // 1000)

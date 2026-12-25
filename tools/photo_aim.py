"""Finds out exactly where a street photo looks, for tools/photo-sheets.py and tools/photo-walls.py.
The place of a photo (GPS) is good to a few metres, its direction often isn't known at all. But the edge between the sky and the city is in every photo, and the federal 1 m survey (trees too) says where
that edge must be: the direction, the tilt and the width of the picture are the ones for which the two agree. Phones sit in a holder for a whole ride, so the photos of one ride are asked together first."""
import json, math, os
import numpy as np
from PIL import Image

E0, N0 = 445776, 5029957
WIDE = [-6144, -3072, 4352, 5120]
FS = np.array([.72, .79, .86, .93, 1.02])          # focal length / width of the picture: 70 to 52 degrees wide
PSI, THE = np.arange(-180, 180, 2.), np.arange(-14, 23, 1.)
COLS = 96


class City:
    """The height of everything that stands, 1 m grid, metres above the frame's zero"""
    def __init__(self, wide, W, H, x0, z0):
        g = np.memmap(os.path.join(wide, 'ground.i16'), np.int16, 'r', shape=(H, W)); a = np.memmap(os.path.join(wide, 'above.i16'), np.int16, 'r', shape=(H, W))
        self.g, self.a, self.W, self.H, self.x0, self.z0 = g, a, W, H, x0, z0

    def ground(self, x, z):
        i, j = np.clip(np.floor(np.asarray(z) - self.z0).astype(int), 0, self.H - 1), np.clip(np.floor(np.asarray(x) - self.x0).astype(int), 0, self.W - 1); v = self.g[i, j]
        return np.where(v == -32768, 0, v) / 100

    def surface(self, x, z):
        i, j = np.floor(z - self.z0).astype(int), np.floor(x - self.x0).astype(int); ok = (i >= 0) & (j >= 0) & (i < self.H) & (j < self.W); i, j = np.where(ok, i, 0), np.where(ok, j, 0)
        g, a = self.g[i, j], self.a[i, j]; return np.where(ok & (g != -32768), (np.where(g == -32768, 0, g).astype(float) + np.where(a == -32768, 0, a)) / 100, -50.)


T = np.concatenate([np.arange(5, 80, 1.), np.arange(80, 240, 2.), np.arange(240, 760, 5.)])


def skyline(city, x, z, eye=1.5):
    """How high the city reaches, in degrees, for each half degree around a place"""
    A = np.radians(np.arange(0, 360, .5)); y0 = float(city.ground(x, z)) + eye
    h = city.surface(x + np.sin(A)[:, None] * T, z - np.cos(A)[:, None] * T) - y0; e = np.degrees(np.arctan2(h, T)); return e.max(1)


def _grow(seed, right, down):
    """Everything that can be reached from the seeds without a step too large"""
    m = seed.copy()
    for _ in range(400):
        n = m.copy(); n[1:] |= m[:-1] & down; n[:-1] |= m[1:] & down; n[:, 1:] |= m[:, :-1] & right; n[:, :-1] |= m[:, 1:] & right
        if (n == m).all(): break
        m = n
    return m


def sky(im):
    """Where the sky ends: for each column the share of the picture's height, 0 at the top. It is what can be reached from the top without crossing an edge; wires, lamps and twigs are painted over before"""
    w, h = COLS * 2, max(60, round(COLS * 2 * im.height / im.width)); a = np.asarray(im.convert('RGB').resize((w, h), Image.BOX), np.float32); lum = a.mean(2)
    # a wire or a pole is dark and thin: give each spot the colour of the brightest one within two rows, then of the darkest of those
    def closing(v, ax):
        S = np.stack([np.roll(v, k, ax) for k in range(-2, 3)]); L = S.mean(3); i = L.argmax(0); d = np.take_along_axis(S, i[None, :, :, None], 0)[0]; S = np.stack([np.roll(d, k, ax) for k in range(-2, 3)]); i = S.mean(3).argmin(0); return np.take_along_axis(S, i[None, :, :, None], 0)[0]
    b = closing(closing(a, 0), 1); b[:3], b[-3:] = a[:3], a[-3:]; L = b.mean(2); bright = np.percentile(L[: h // 2], 96); ok = (L > .5 * bright) & (L > 70) & (b[..., 0] < b[..., 2] + 34)
    dv, dh = np.abs(b[1:] - b[:-1]).max(2), np.abs(b[:, 1:] - b[:, :-1]).max(2); best, B = -1, None; seed = np.zeros((h, w), bool); seed[:2] = ok[:2]
    if seed.sum() < 6: return np.zeros(COLS)            # no sky in the picture
    for t in (5, 7, 10, 14, 19, 26):
        m = _grow(seed, (dh < t) & ok[:, 1:] & ok[:, :-1], (dv < t) & ok[1:] & ok[:-1]); m[int(h * .8):] = False; n = m.sum()
        if n < w * h * .004 or n > w * h * .78: continue
        rest = ~m; p, q = b[m], b[rest]; edge = np.concatenate([dv[m[1:] != m[:-1]], dh[m[:, 1:] != m[:, :-1]]]).mean(); noise = np.abs(p - np.median(p, 0)).mean(); J = edge / (12 + noise)
        if J > best: best, B = J, m
    if B is None: return None
    low = np.where(B.any(0), h - B[::-1].argmax(0), 0); return np.minimum(low[::2], low[1::2]) / h * .5 + np.maximum(low[::2], low[1::2]) / h * .5


def cost(obs, aspect, line, heading, F=FS, P=PSI, Q=THE):
    """How badly a photo fits, 0 to 1, for every focal length, turn and tilt. obs: the end of the sky by column; aspect: height / width"""
    u = (np.arange(COLS) + .5) / COLS - .5; top = aspect / 2; v0 = top - obs * aspect; out = np.empty((len(F), len(P), len(Q)), np.float32); lim = .055
    for i, f in enumerate(F):
        phi = np.degrees(np.arctan(u / f)); k = ((heading + P[:, None] + phi) % 360) * 2; k0 = np.floor(k).astype(int); w = k - k0; e = np.radians(line[k0 % 720] * (1 - w) + line[(k0 + 1) % 720] * w)   # turns x columns
        s, c = np.sin(e)[:, None], (np.cos(e) * np.cos(np.radians(phi)))[:, None]; q = np.radians(Q)[None, :, None]; y, d = s * np.cos(q) - c * np.sin(q), s * np.sin(q) + c * np.cos(q); v = np.where(d > .05, f * y / np.maximum(d, .05), 9)
        out[i] = np.minimum(np.abs(np.clip(v, -top, top) - v0), lim).mean(2) / lim
    return out


def _loose(c):
    """The phone sways in its holder: 4 degrees to a side and 2 up or down are the same pose"""
    c = np.minimum.reduce([np.roll(c, k, 1) for k in range(-2, 3)]); p = np.pad(c, ((0, 0), (0, 0), (2, 2)), mode="edge"); return np.minimum.reduce([p[:, :, k:k + c.shape[2]] for k in range(5)])


def aim_ride(fits):
    """The pose shared by the photos of one ride: fits is a list of cost() results"""
    s = np.mean([_loose(c) for c in fits], 0); q = s + .3 * np.abs(np.log(FS / .88))[:, None, None] + .0006 * np.abs(PSI)[None, :, None] + .002 * np.abs(THE)[None, None]; i, j, k = np.unravel_index(q.argmin(), q.shape); return FS[i], PSI[j], THE[k], float(s[i, j, k])


def refine(city, photo, obs, aspect, start, wide=False):
    """One photo by itself, near the pose of its ride, and a few metres around where GPS has it: (x, z, focal, direction, tilt, misfit)"""
    x, z, heading = photo; f, psi, the = start; best = None
    for dx, dz in [(0, 0), (4, 0), (-4, 0), (0, 4), (0, -4), (3, 3), (-3, 3), (3, -3), (-3, -3)]:
        L = skyline(city, x + dx, z + dz); P, Q = psi + np.arange(-7, 7.1, .5), the + np.arange(-4, 4.1, .5); c = cost(obs, aspect, L, heading, np.array([f]), P, Q)[0]
        c = c + .004 * np.abs(P - psi)[:, None] + .006 * np.abs(Q - the)[None] + .006 * math.hypot(dx, dz); j, k = np.unravel_index(c.argmin(), c.shape)
        if best is None or c[j, k] < best[0]: best = (float(c[j, k]), x + dx, z + dz, float(f), float((heading + P[j]) % 360), float(Q[k]))
    if best[0] > .38:       # the phone was held another way: look all around
        L = skyline(city, x, z); P, Q = np.arange(-60, 61, 2.), np.arange(-14, 23, 1.); c = cost(obs, aspect, L, heading, np.array([f]), P, Q)[0] + .0008 * np.abs(P)[:, None]; j, k = np.unravel_index(c.argmin(), c.shape)
        if c[j, k] < best[0] - .06 and not wide: return min(best[1:] + (best[0],), refine(city, photo, obs, aspect, (f, P[j], Q[k]), True), key=lambda q: q[5])
    return best[1:] + (best[0],)


def headings(photos):
    """Which way each photo looks as far as its ride tells: {id: direction}. The compass where it agrees with the movement, else the movement"""
    rides = {}; out = {}
    for p in photos: rides.setdefault(p[6], []).append(p)
    off = lambda a, b: abs((a - b + 540) % 360 - 180)
    for r in rides.values():
        r.sort(key=lambda p: p[0])
        for i, p in enumerate(r):
            a, b = r[max(0, i - 1)], r[min(len(r) - 1, i + 1)]; d = math.hypot(b[1] - a[1], b[2] - a[2]); m = math.degrees(math.atan2(b[1] - a[1], -(b[2] - a[2]))) % 360 if 3 <= d <= 160 else None
            out[p[0]] = (p[3] or 0, m)
    return out

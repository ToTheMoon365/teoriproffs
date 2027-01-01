# The sky behind everything: the ground of the app's Home, and the soft colour of every door. Gives a picture for every moment.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np, json; from PIL import Image
W, H = 1080, 1920; F = [640 + 256 * i for i in range(6)]; CREAM = np.array([250, 247, 241.])
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float)
DOORS = [('#cfe3a0', '#e9f1d0'), ('#f4db8f', '#fbeec8'), ('#b6e2e7', '#dbf1f2'), ('#d6c5f4', '#ebe2fa'), ('#fac5b1', '#fde2d7'), ('#bcd5f4', '#dfebfb')]
_m = np.asarray(Image.open(FILM + 'tex/mark.png').convert('RGB').resize((540, 1172), Image.BICUBIC), float)
def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def home(rect, w, h):
    """Home's ground on the picture; `rect` is where the app's screen lies: left, top, width, height in parts of the picture."""
    x0, y0, rw, rh = rect; u = ((np.arange(w) + .5) / w - x0) / rw; v = ((np.arange(h) + .5) / h - y0) / rh; a = np.clip(u * _m.shape[1] - .5, 0, _m.shape[1] - 1.001); b = np.clip(v * _m.shape[0] - .5, 0, _m.shape[0] - 1.001); i, j = a.astype(int), b.astype(int); p, q = (a - i)[None, :, None], (b - j)[:, None, None]
    R0 = _m[j]; R1 = _m[j + 1]; return (R0[:, i] * (1 - p) + R0[:, i + 1] * p) * (1 - q) + (R1[:, i] * (1 - p) + R1[:, i + 1] * p) * q
def door(k, w, h):
    y = ((np.arange(h) + .5) / h)[:, None, None]; top, mid = (hx(c) for c in DOORS[k]); a, b = smooth(y / .60), smooth((y - .46) / .44); g = (top * (1 - a) + mid * a) * (1 - b) + CREAM * b; x = ((np.arange(w) + .5) / w)[None, :, None]; glow = np.exp(-(((x - .5) / .55) ** 2 + ((y - .40) / .26) ** 2)) * .34; return g * (1 - glow) + (mid * .25 + 255 * .75) * glow
FULL = (0., 0., 1., 1.); HEM = (.19, 316 / 1920, .62, 1488 / 1920)
_cache = {}
def sky(f, w=W, h=H, rect=None):
    """The sky of the picture f."""
    def one(k):
        if (k, w, h) not in _cache: _cache[(k, w, h)] = door(k, w, h)
        return _cache[(k, w, h)]
    if f < 600: return home(rect or FULL, w, h)
    if f < 2130:
        if f < 660: k = smooth((f - 604) / 50); return home(FULL, w, h) * (1 - k) + one(0) * k
        i = min(5, (f - 640) // 256); k = smooth((f - (F[i] - 2)) / 44) if i else 1.; return one(i) if k >= 1 else one(i - 1) * (1 - k) + one(i) * k
    k = smooth((f - 2136) / 56); m = smooth((f - 2290) / 100); r = tuple(a * (1 - m) + b * m for a, b in zip(FULL, HEM)); g = home(r, w, h); return g if k >= 1 else one(5) * (1 - k) + g * k
def grain(g, seed): return np.clip(g + np.random.default_rng(seed).uniform(-.6, .6, (*g.shape[:2], 1)), 0, 255)
def over(g, im):
    """Lays a picture with holes (float, 0–255, straight alpha) over another."""
    a = im[..., 3:4] / 255.; return g * (1 - a) + im[..., :3] * a

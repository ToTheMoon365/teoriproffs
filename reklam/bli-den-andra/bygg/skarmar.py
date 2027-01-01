# What the screen of the phone shows, picture by picture: the app's own pages, which slide in on the beats from the side that their sign points at. -> rut/skarm/####.jpg
#   skarmar.py kort: the pages of the short film -> rut/skarm-kort
import numpy as np, math, os, sys; from PIL import Image, ImageDraw; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; import kort_tid; KORT = 'kort' in sys.argv
D = FILM + 'skarm/'; OUT = f"{FILM}rut/skarm{'-kort' if KORT else ''}/"; S = {k: Image.open(D + k + '.png').convert('RGB') for k in ('hem', 'lektion', 'skyltar', 'koll', 'ratt', 'prov', 'sim', 'kor')}
PAGES = [(2464, 'lektion', 1), (2496, 'skyltar', -1), (2528, 'koll', 1), (2560, 'prov', -1), (2592, 'sim', 1), (2624, 'kor', -1), (2656, 'hem', 1)]; RIGHT, TAP = 2544, 2672
if KORT: PAGES, RIGHT, TAP = kort_tid.PAGES, kort_tid.RIGHT, kort_tid.TAP
def spring(t, f=2.9 if KORT else 2.3, d=.78): w = 2 * math.pi * f; v = w * math.sqrt(1 - d * d); return 0. if t <= 0 else 1 - math.exp(-d * w * t) * (math.cos(v * t) + d / math.sqrt(1 - d * d) * math.sin(v * t))
def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def page(name, f):
    if name == 'koll':
        k = smooth((f - RIGHT) / 5); return S['koll'] if k == 0 else S['ratt'] if k == 1 else Image.blend(S['koll'], S['ratt'], k)
    if name == 'hem' and f >= TAP - 2:
        i = S['hem'].copy(); k = smooth((f - TAP) / 7); a = np.asarray(i).copy(); q = a.copy(); q[2128:2289, 292:1000] = a[2128:2289, 288:289]; i = Image.blend(i, Image.fromarray(q), k); r = (f - TAP) / 16.
        if 0 <= r < 1:
            l = Image.new('L', i.size, 0); ImageDraw.Draw(l).ellipse([639 - 60 - 700 * r, 2208 - 60 - 700 * r, 639 + 60 + 700 * r, 2208 + 60 + 700 * r], fill=int(70 * (1 - r))); m = np.zeros((2400, 1080), 'uint8'); mi = Image.fromarray(m); ImageDraw.Draw(mi).rounded_rectangle([253, 2128, 1025, 2288], 80, fill=255); l = Image.fromarray(np.minimum(np.asarray(l), np.asarray(mi))); i.paste(Image.new('RGB', i.size, 'white'), (0, 0), l)
        return i
    return S[name]
def screen(f):
    now, n = 'hem', -1
    for j, (b, name, way) in enumerate(PAGES):
        if f >= b - 5: n = j
    if n < 0: return S['hem']
    b, name, way = PAGES[n]; k = spring((f - b + 5) / 60.); new = page(name, f)
    if k > .9995: return new
    old = page(PAGES[n - 1][1] if n else 'hem', f); o = Image.new('RGB', (1080, 2400), '#faf7f1'); x = int(round(1080 * (1 - k) * way)); dark = .22 * min(1, max(0, k)); o.paste(Image.blend(old, Image.new('RGB', old.size, '#0b1626'), dark), (int(-way * 300 * k), 0)); o.paste(new, (x, 0))
    if k > 1: o.paste(new.crop((0, 0, 1, 2400) if way < 0 else (1079, 0, 1080, 2400)).resize((abs(x) + 1, 2400)), (0 if way < 0 else 1080 - abs(x) - 1, 0))
    return o
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in range(800, 974) if KORT else range(2398, 2704): screen(f).save(f'{OUT}{f:04d}.jpg', quality=94)
    print(len(os.listdir(OUT)))

# Lays the short film together for TikTok, Instagram and Facebook: kort.py <out.mp4> [from to], or kort.py <out.jpg> <width of each> <columns> <picture | from-to-step> …
#   It takes the finished pictures of the long film and drives faster between its places (kort_tid.py). Where several of them go into one, they are mixed as light is, which gives the blur of speed.
#   Only the phone is drawn anew (mobil.py … kort): it stands lower, so that the words keep clear of what the three apps lay over a film.
import sys, os, subprocess, numpy as np; from PIL import Image; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from multiprocessing import Pool
import klipp as L, ord as O, kort_tid as K; from himmel import smooth, sky, grain; from rad_ruta import rect_of
W, H = 1080, 1920; LONG, OWN = 'slut', L.ROOT + 'slut-kort/m/'; SMALL = .92; PX = 148.8 * SMALL
# ---- the words. The apps cover the top 14 % and, in an advertisement, the lowest 35 %: everything that is to be read lies between y 269 and y 1248, and x 65 and 1015.
A, B, INK, SOFT = O.S6, O.S4, O.INK, O.SOFT
O.LINES = [(10, 226, 'Varannan kuggar', 108, 315, A, INK, 'fall', {0: 10, 1: 64}), (128, 226, 'teoriprovet.', 108, 438, A, INK, 'fall', {0: 128}), (140, 222, 'Kunskapsprov B 2025: 40,6 % godkända. Källa: Trafikverket', 33, 530, B, SOFT, 'calm', None), (262, 328, 'Bli den andra.', 138, 334, A, INK, 'rise', None)]
O.LINES += [(a - 4, b, t, s, y, A, INK, 'quick', None) for (a, b, _, _), (t, s, y) in zip(K.WORLDS, (('Läs regeln.', 124, 334), ('Känn igen skylten.', 104, 318), ('Svara rätt.', 124, 334), ('Öva på provet.', 124, 334), ('Testa utan fara.', 120, 334), ('Kör på riktigt.', 124, 334)))]
O.LINES += [(834, 936, 'I en enda app.', 106, 307, A, INK, 'drop', None), (1056, 1364, 'Bli den andra.', 104, 1126, A, INK, 'rise', {0: 1056, 1: 1064, 2: 1072}), (1090, 1364, 'Kommer snart', 50, 1222, B, SOFT, 'calm', None)]
def haze(g, f):
    k = smooth((f - 104) / 40) * (1 - smooth((f - 224) / 20))
    if k <= 0: return g
    y = ((np.arange(g.shape[0]) + .5) / g.shape[0])[:, None, None]; a = .93 * k * (1 - smooth((y - .274) / .125)); return g * (1 - a) + np.array([249, 244, 235.]) * a
L.haze = haze; L.PAGE = [(a, {'lektion': 0, 'koll': 2, 'sim': 4, 'hem': None}[n]) for a, n, _ in K.PAGES]
def size(f):
    t = np.clip((f - K.SHRINK) / (K.PHONE - K.SHRINK), 0, 1); q = max(f - K.PHONE, 0) / 60.; return np.exp(np.log(4.6) * (1 - t ** 1.9)) if f < K.PHONE else (1 - .045 * np.exp(-q * 10) * np.sin(q * 2 * np.pi * 3.6))
def home(f, w, h):
    """The post with the signs as it stands on the screen of the phone. It grows a little smaller on the way, until it lies exactly on the app's own Home, and then it goes with the phone."""
    o = min(2431, int(round(2404 + (f - K.SHRINK) * 28 / (K.PHONE - K.SHRINK)))); g = L.lay(sky(o, w, h), L.load(f'{L.ROOT}{LONG}/a/{min(o, 2430):04d}.png', w, h)); p, m = L.overlay(o, w, h); g = g * (1 - m) + p * m
    s = size(f) if f >= K.PHONE else 1.; z = (1 - (1 - SMALL) * smooth((f - K.SHRINK) / (K.PHONE - K.SHRINK))) * s; cy, to = 1060 / H * h, (960 + 100 * s) / H * h; n = int(.12 * h); e = np.pad(g, ((n, n), (n, n), (0, 0)), 'edge'); X = (np.arange(w) + .5 - w / 2) / z + w / 2 + n - .5; Y = np.clip((np.arange(h) + .5 - to) / z + cy + n - .5, 0, h + 2 * n - 1.01); X = np.clip(X, 0, w + 2 * n - 1.01)
    i, j = np.floor(X).astype(int), np.floor(Y).astype(int); u, v = (X - i)[None, :, None], (Y - j)[:, None, None]; r = e[j] * (1 - v) + e[j + 1] * v; return r[:, i] * (1 - u) + r[:, i + 1] * u
def phone(f, w, h):
    """The phone as it is drawn. When it has landed it sinks a little more, so that the words over it have air, and it comes back before the eye goes into its button."""
    a = L.load(f'{OWN}{f:04d}.png', w, h); d = 24 * h / H * float(smooth((f - K.PHONE - 2) / 26) * (1 - smooth((f - 924) / 18)))
    if d < .01: return a
    n = int(d); v = d - n; p = np.pad(a, ((n + 1, 0), (0, 0), (0, 0)), 'edge'); return p[1:h + 1] * (1 - v) + p[:h] * v
def light(a): return np.clip(a / 255., 0, 1) ** 2.2
def frame(f, w, h):
    """The picture f of the short film, without its words."""
    if f < K.SHRINK:
        o = K.of(f)
        if len(o) == 1: return L.frame(o[0], LONG, w, h)
        return sum(light(L.frame(x, LONG, w, h)) for x in o).__truediv__(len(o)) ** (1 / 2.2) * 255
    z = w / W; s = size(f); cy = (960 + 100 * s) * z; k = PX * s * z
    if f < K.PHONE: m = L.rounded_mask(w, h, w / 2 - 2.37 * k, cy - 5.12 * k, w / 2 + 2.37 * k, cy + 5.12 * k, .72 * k); return L.lay(L.studio(f, w, h) * (1 - m) + home(f, w, h) * m, L.load(f'{OWN}{f:04d}.png', w, h))
    if f < K.LOGO - 1:
        g = L.lay(L.studio(f, w, h), phone(f, w, h))
        if f < K.PHONE + 6: m = L.rounded_mask(w, h, w / 2 - 2.25 * k, cy - 5 * k, w / 2 + 2.25 * k, cy + 5 * k, .6 * k) * (1 - (f - K.PHONE + 1) / 7.); g = g * (1 - m) + home(f, w, h) * m
        return g
    g = L.lay(L.studio(2000, w, h), L.load(f'{L.ROOT}{LONG}/l/{f + K.OFF:04d}.png', w, h)); q = (f - K.LOGO + 2) / 6.
    return g if q >= 1 else L.lay(L.studio(2000, w, h), L.load(f'{OWN}{K.LOGO:04d}.png', w, h)) * (1 - q) + g * q
def done(a):
    f, w = a; h = w * 16 // 9; g = frame(f, w, h); t = O.words(f)
    if t is not None: t = t.convert('RGBa'); a = np.asarray(t if w == W else t.resize((w, h), Image.LANCZOS), 'f4'); g = g * (1 - a[..., 3:] / 255) + a[..., :3]
    return grain(g, f).astype('uint8')
if __name__ == '__main__':
    TO, R = sys.argv[1], sys.argv[2:]; N = int(os.environ.get('N', 9))
    with Pool(N) as pool:
        if TO.endswith('.jpg'):
            w, c = int(R[0]), int(R[1]); fs = [x for r in R[2:] for x in ([int(r)] if '-' not in r else range(int(r.split('-')[0]), int(r.split('-')[1]) + 1, int(r.split('-')[2])))]; h = w * 16 // 9; o = Image.new('RGB', (c * (w + 4), (len(fs) + c - 1) // c * (h + 4)), 'white'); from PIL import ImageDraw
            for k, g in enumerate(pool.imap(done, [(f, w) for f in fs])): i = Image.fromarray(g); ImageDraw.Draw(i).text((5, 3), str(fs[k]), fill=(200, 0, 60)); o.paste(i, (k % c * (w + 4), k // c * (h + 4)))
            o.save(TO, quality=90); sys.exit()
        a, b = (int(R[0]), int(R[1])) if len(R) > 1 else (0, K.END); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709', TO], stdin=subprocess.PIPE)
        for g in pool.imap(done, [(f, W) for f in range(a, b)], 1): p.stdin.write(g.tobytes())
        p.stdin.close(); p.wait(); print(TO, b - a)

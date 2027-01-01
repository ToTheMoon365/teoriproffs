# Lays the whole film together, picture by picture, and sends it to ffmpeg: klipp.py <layers> <out.mp4> <width> <step> [from to] [part n m]
#   the layers lie in rut/<layers>/a (and b under it, m the phone, l the logo); the words and the skies are made here.
import sys, os, subprocess, numpy as np; from PIL import Image, ImageDraw, ImageFilter; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
from himmel import *; from rad_ruta import rect_of; from ord import words; import himmel
ROOT = FILM + 'rut/'; END = 3040; Q = .62
def load(p, w, h):
    """A picture with its colours multiplied by its holes, as Blender draws it, in the size that is asked for."""
    if not os.path.exists(p): return None
    i = Image.open(p); i = i if i.mode == 'RGBA' else i.convert('RGBA'); a = np.asarray(i, 'f4'); a = np.concatenate([a[..., :3] * (a[..., 3:] / 255), a[..., 3:]], -1)
    if i.size != (w, h): a = np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.BICUBIC if i.size[0] < w else Image.LANCZOS)) for k in range(4)], -1)
    return a
def lay(g, a, k=1.): return g if a is None else g * (1 - a[..., 3:] / 255 * k) + a[..., :3] * k
_s = {}
def shot(name):
    if name not in _s: _s[name] = Image.open(f'{FILM}skarm/{name}.png').convert('RGB')
    return _s[name]
def overlay(f, w, h):
    """What Home has besides its signs: the greeting, the wheel and the foot, which come last."""
    k = smooth((f - 2402) / 18)
    if k <= 0: return None, None
    z = w / 1080; sw, sh = int(round(1080 * Q * z)), int(round(2400 * Q * z)); i = np.asarray(shot('hem').resize((sw, sh), Image.LANCZOS), 'f4'); m = np.zeros((sh, sw), 'f4'); t, b = int(sh * 350 / 2400), int(sh * 2070 / 2400); r = int(sh * 46 / 2400); m[:t] = 1; m[b:] = 1
    for q in range(r): m[t + q] = 1 - q / r; m[b - 1 - q] = 1 - q / r
    full, ma = np.zeros((h, w, 3), 'f4'), np.zeros((h, w, 1), 'f4'); x0, y0 = int(round((540 - 540 * Q) * z)), int(round((1060 - 1200 * Q) * z)); full[y0:y0 + sh, x0:x0 + sw] = i; ma[y0:y0 + sh, x0:x0 + sw, 0] = m * k; return full, ma
def whole_home(w, h):
    z = w / 1080; sw, sh = int(round(1080 * Q * z)), int(round(2400 * Q * z)); g = np.zeros((h, w, 3), 'f4'); ma = np.zeros((h, w, 1), 'f4'); x0, y0 = int(round((540 - 540 * Q) * z)), int(round((1060 - 1200 * Q) * z)); g[y0:y0 + sh, x0:x0 + sw] = np.asarray(shot('hem').resize((sw, sh), Image.LANCZOS), 'f4'); ma[y0:y0 + sh, x0:x0 + sw] = 1; return g, ma
def haze(g, f):
    """The cars far away go over into the light, so that the words over them can be read."""
    k = smooth((f - 104) / 40) * (1 - smooth((f - 224) / 20))
    if k <= 0: return g
    y = ((np.arange(g.shape[0]) + .5) / g.shape[0])[:, None, None]; a = .93 * k * (1 - smooth((y - .245) / .125)); return g * (1 - a) + np.array([249, 244, 235.]) * a
PAGE = [(2464, 0), (2496, 1), (2528, 2), (2560, 3), (2592, 4), (2624, 5), (2656, None)]
def studio(f, w, h):
    """The ground behind the phone: cream, and then the soft colour of each door."""
    y = ((np.arange(h) + .5) / h)[:, None, None]; x = ((np.arange(w) + .5) / w)[None, :, None]; d = ((x - .5) / .75) ** 2 + ((y - .5) / .62) ** 2; cream = np.array([253, 251, 246.]) * (1 - np.clip(d, 0, 1) * .055); cream = cream - np.clip(d, 0, 1) * np.array([0, 1.5, 5.]); g = cream
    def of(k):
        if k is None: return cream
        if ('st', k, w, h) not in himmel._cache: c = hx(DOORS[k][1]); e = hx(DOORS[k][0]); q = np.clip(d, 0, 1); himmel._cache[('st', k, w, h)] = (c * .55 + 255 * .45) * (1 - q) + (e * .45 + c * .55) * q
        return himmel._cache[('st', k, w, h)]
    last = None
    for b, k in PAGE:
        if f < b - 6: break
        q = smooth((f - b + 6) / 14); g = of(last) * (1 - q) + of(k) * q; last = k
    return g
def rounded_mask(w, h, x0, y0, x1, y1, r, ss=3):
    i = Image.new('L', (w * ss, h * ss), 0); ImageDraw.Draw(i).rounded_rectangle([x0 * ss, y0 * ss, x1 * ss, y1 * ss], r * ss, fill=255); return np.asarray(i.resize((w, h), Image.LANCZOS), 'f4')[..., None] / 255
def size(f):
    t = np.clip((f - 2404) / 28, 0, 1); q = max(f - 2432, 0) / 60.; return np.exp(np.log(4.6) * (1 - t ** 1.9)) if f < 2432 else (1 - .045 * np.exp(-q * 10) * np.sin(q * 2 * np.pi * 3.6))
def frame(f, D, w, h):
    """The picture f of the film, without its words."""
    L = f'{ROOT}{D}/'
    if f < 2432:
        g = sky(f, w, h, rect_of(f)); 
        if 256 <= f < 452: g = lay(g, load(f'{L}b/{f:04d}.png', w, h))
        g = lay(g, load(f'{L}a/{f:04d}.png', w, h)); g = haze(g, f); o, m = overlay(f, w, h) if f > 2402 else (None, None)
        if o is not None: g = g * (1 - m) + o * m
        if f >= 2404:
            s = size(f); z = w / 1080; cx, cy = 540 * z, (960 + 100 * s) * z; a, b = 2.37 * 148.8 * s * z, 5.12 * 148.8 * s * z; m = rounded_mask(w, h, cx - a, cy - b, cx + a, cy + b, .72 * 148.8 * s * z); g = studio(f, w, h) * (1 - m) + g * m; g = lay(g, load(f'{L}m/{f:04d}.png', w, h))
        return g
    if f < 2687:
        g = lay(studio(f, w, h), load(f'{L}m/{f:04d}.png', w, h))
        if f < 2438:
            k = 1 - (f - 2432 + 1) / 7.; s = size(f); z = w / 1080; cy = (960 + 100 * s) * z; a, b = 2.25 * 148.8 * s * z, 5. * 148.8 * s * z; m = rounded_mask(w, h, 540 * z - a, cy - b, 540 * z + a, cy + b, .6 * 148.8 * s * z) * k; u = sky(2431, w, h); u = lay(u, load(f'{L}a/2430.png', w, h)); o, q = overlay(2431, w, h); u = u * (1 - q) + o * q; g = g * (1 - m) + u * m
        return g
    g = lay(studio(2700, w, h), load(f'{L}l/{f:04d}.png', w, h))
    if f < 2692: k = (f - 2686) / 6.; p = load(f'{L}m/{2688 - (2688 % 2):04d}.png', w, h); g = g if p is None else lay(studio(2687, w, h), p) * (1 - k) + g * k
    return g
def done(f, D, w, h):
    g = frame(f, D, w, h); t = words(f)
    if t is not None: a = np.asarray(t.convert('RGBa') if (w, h) == (W, H) else t.convert('RGBa').resize((w, h), Image.LANCZOS), 'f4'); g = g * (1 - a[..., 3:] / 255) + a[..., :3]
    return grain(g, f).astype('uint8')
if __name__ == '__main__':
    D, TO, w, st = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); R = sys.argv[5:]; a, b = (int(R[0]), int(R[1])) if len(R) > 1 and R[0].isdigit() else (0, END); h = w * 16 // 9; fs = range(a, b, st)
    if TO.endswith('.jpg'): Image.fromarray(done(a, D, w, h)).save(TO, quality=93); sys.exit()
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(60 / st), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast' if st == 1 else 'medium', '-crf', '8' if st == 1 else '17', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709', TO], stdin=subprocess.PIPE)
    for f in fs: p.stdin.write(done(f, D, w, h).tobytes())
    p.stdin.close(); p.wait(); print(TO, len(fs))

# The words of the film: when they come, where they stand and how they move. Every word is drawn once and then only moved.
import numpy as np, math; from PIL import Image, ImageDraw, ImageFont
S6, S4 = BOLD, PLAIN; INK, SOFT = (18, 41, 74), (52, 68, 94); W, H = 1080, 1920; F = [640 + 256 * i for i in range(6)]
# from, to, text, size, middle of the line, font, colour, kind
LINES = [
 (10, 226, 'Varannan kuggar', 112, 262, S6, INK, 'fall', {0: 10, 1: 64}), (128, 226, 'teoriprovet.', 112, 388, S6, INK, 'fall', {0: 128}), (140, 222, 'Kunskapsprov B 2025: 40,6 % godkända. Källa: Trafikverket', 29, 474, S4, SOFT, 'calm', None),
 (262, 402, 'Bli den andra.', 138, 330, S6, INK, 'rise', None)]
for i, (a, b) in enumerate((('Läs regeln.', '60 lektioner med lagen bakom'), ('Känn igen skylten.', '324 vägmärken'), ('Svara rätt.', 'och få veta varför'), ('Öva på provet.', '70 frågor på 50 minuter'), ('Testa utan fara.', '104 situationer i 3D'), ('Kör på riktigt.', 'och se hur det gick'))): e = (186, 150, 136, 186, 186, 170)[i]; LINES += [(F[i] + 46, F[i] + e, a, 103 if i == 1 else 112, 232 if i in (1, 2) else 292, S6, INK, 'rise', None), (F[i] + 62, F[i] + e - 2, b, 47, 334 if i in (1, 2) else 394, S4, SOFT, 'calm', None)]
LINES += [(2198, 2306, 'Allt hänger ihop.', 118, 262, S6, INK, 'rise', None), (2444, 2650, 'I en enda app.', 112, 178, S6, INK, 'rise', None), (2816, 3200, 'Bli den andra.', 104, 1196, S6, INK, 'rise', {0: 2816, 1: 2832, 2: 2848}), (2912, 3200, 'Kommer snart', 50, 1318, S4, SOFT, 'calm', None)]
_f = {}
def font(p, s): return _f.setdefault((p, s), ImageFont.truetype(p, s))
def spring(t, f=2.6, d=.55): t = np.maximum(t, 0); w = 2 * math.pi * f; v = w * math.sqrt(1 - d * d); return 1 - math.exp(-d * w * t) * (math.cos(v * t) + d / math.sqrt(1 - d * d) * math.sin(v * t)) if t > 0 else 0.
_b = {}
def bit(t, p, s, c):
    """One piece of text as a picture at twice its size, and where its base lies."""
    k = (t, p, s, c)
    if k not in _b: f = font(p, s * 2); w = int(f.getlength(t)) + 40; i = Image.new('RGBA', (w, int(s * 3.2)), (*c, 0)); ImageDraw.Draw(i).text((20, s * 2), t, font=f, fill=(*c, 255), anchor='ls'); _b[k] = i
    return _b[k]
def put(layer, im, x, y, scale=1., turn=0., alpha=1., s=100):
    """Lays a piece with its left end of the base line at x, y; it turns round the middle of itself."""
    if alpha <= .003: return
    k = .5 * scale; w, h = im.size; cx, cy = x + (w / 2 - 20) * .5, y - s * .35; c, n = math.cos(turn) / k, math.sin(turn) / k; x0, y0 = int(cx - w * k * .6 - h * k * .3) - 4, int(cy - h * k * .8 - w * k * abs(math.sin(turn)) * .6) - 4; ww, hh = int(w * k * 1.2 + h * k * .6) + 8, int(h * k * 1.6 + w * k * abs(math.sin(turn)) * 1.2) + 8; ox, oy = w / 2, 2 * s - s * .7
    q = im.transform((ww, hh), Image.AFFINE, (c, n, ox - c * (cx - x0) - n * (cy - y0), -n, c, oy + n * (cx - x0) - c * (cy - y0)), Image.BICUBIC)
    if alpha < 1: a = np.asarray(q.getchannel('A'), float) * alpha; q.putalpha(Image.fromarray(a.astype('uint8')))
    if x0 + ww <= 0 or y0 + hh <= 0 or x0 >= W or y0 >= H: return
    sx, sy = max(0, -x0), max(0, -y0); layer.alpha_composite(q, (max(0, x0), max(0, y0)), (sx, sy))
def words(f):
    """The layer of the words in the picture f, or nothing."""
    now = [l for l in LINES if l[0] <= f <= l[1] + 50]
    if not now: return None
    L = Image.new('RGBA', (W, H), (*INK, 0))
    for a, b, t, s, y, p, c, kind, at in now:
        ft = font(p, s * 2); total = ft.getlength(t) / 2; x = W / 2 - total / 2; n = 0
        if kind == 'calm':
            k = min(1, max(0, (f - a) / 16)); k = k * k * (3 - 2 * k); e = min(1, max(0, (f - b) / 12)); put(L, bit(t, p, s, c), x, y + s * .35 + (1 - k) * 22 - e * 14, alpha=k * (1 - e), s=s); continue
        for m, word in enumerate(t.split(' ')):
            wx = x + ft.getlength(' '.join(t.split(' ')[:m]) + (' ' if m else '')) / 2
            if kind in ('rise', 'quick', 'drop'):                # up from below, the same but faster, or down from above
                q = kind == 'quick'; st = at[m] if at else a + m * (3 if q else 5); k = spring((f - st) / 60., 2.7 if q else 2.1, .62); al = min(1, max(0, (f - st) / (4 if q else 7))); e = max(0, (f - b - m * (1 if q else 2)) / (7. if q else 12.)); e = min(1, e); put(L, bit(word, p, s, c), wx, y + s * .35 + (1 - k) * (-64 if kind == 'drop' else 74) - 46 * e * e, turn=(1 - k) * .07, alpha=al * (1 - e), s=s); continue
            st = at[m]                              # it stands there at once, on its beat; and when it leaves, every other letter falls
            if f < st: continue
            k = 1 + .22 * math.exp(-(f - st) / 3.2); al = min(1, (f - st + 1) / 3.)
            if f < b: put(L, bit(word, p, s, c), wx, y + s * .35, scale=k, alpha=al, s=s); continue
            for j, ch in enumerate(word):
                n += 1; q = (f - b - (j * 1.3)) / 60.; lx = wx + ft.getlength(word[:j + 1]) / 2 - ft.getlength(ch) / 2
                if n % 2: put(L, bit(ch, p, s, c), lx, y + s * .35 - 40 * max(0, q * 2.4) ** 2, alpha=max(0, 1 - max(0, q) * 4.2), s=s)
                else: q = max(0, q); put(L, bit(ch, p, s, c), lx, y + s * .35 + .5 * 5200 * q * q, turn=(-1) ** n * 2.6 * q + q * 1.5 * (j % 3 - 1), alpha=max(0, 1 - max(0, q - .30) * 5), s=s)
    return L
if __name__ == '__main__':
    import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from himmel import sky; fs = [14, 70, 140, 232, 244, 268, 300, 690, 720, 832, 2210, 2450]; o = Image.new('RGB', (270 * 6, 480 * 2), 'white')
    for n, f in enumerate(fs): g = Image.fromarray(np.clip(sky(f), 0, 255).astype('uint8')).convert('RGBA'); w = words(f); g.alpha_composite(w) if w else None; o.paste(g.convert('RGB').resize((268, 478), Image.LANCZOS), ((n % 6) * 270, n // 6 * 480))
    o.save(FILM + 'prov/ord.jpg', quality=90)

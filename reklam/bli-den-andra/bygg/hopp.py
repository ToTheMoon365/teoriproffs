# Looks for pictures that jump: a thing that is there in one picture only, or that comes at once. hopp.py <layers> <from> <to> [<from> <to> …]
# For each picture it takes the middle of its neighbours away. What goes smoothly leaves almost nothing, and a flash leaves a mark.
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from multiprocessing import Pool
W, H = 270, 480; B = 30
def quick(p, w, h):
    """The same as klipp.load, only rougher and much faster."""
    from PIL import Image
    if not os.path.exists(p): return None
    i = Image.open(p); i = i if i.mode == 'RGBA' else i.convert('RGBA'); q = np.asarray(i.reduce(i.size[0] // w), 'f4'); return np.concatenate([q[..., :3] * (q[..., 3:] / 255), q[..., 3:]], -1)
def one(a):
    import klipp; klipp.load = quick; D, f = a; return f, klipp.frame(f, D, W, H).astype('f4')
def run(D, a, b, pool):
    got = dict(pool.imap_unordered(one, [(D, f) for f in range(a, b + 1)], 8)); fs = sorted(got); rows = []
    for i in range(1, len(fs) - 1):
        p, q, r = got[fs[i - 1]], got[fs[i]], got[fs[i + 1]]; e = np.abs(q - (p + r) / 2).mean(-1); m = np.abs(r - p).mean(-1) / 2; s = lambda x: x.reshape(H // B, B, W // B, B).mean((1, 3)); E, M = s(e), s(m); k = E / (1.2 + M); j = np.unravel_index(k.argmax(), k.shape); rows.append((float(k.max()), fs[i], int(j[1] * B + B / 2) * 4, int(j[0] * B + B / 2) * 4, float(E[j]), float(M[j])))
    return rows
if __name__ == '__main__':
    D = sys.argv[1]; v = [int(x) for x in sys.argv[2:]]
    with Pool(int(os.environ.get('N', 6))) as pool:
        for a, b in zip(v[::2], v[1::2]):
            rows = run(D, a, b, pool); t = np.array([r[0] for r in rows]); print(f'{a}-{b}: middle {np.median(t):.2f}, 99 % {np.quantile(t, .99):.2f}'); 
            for r in sorted(rows, reverse=True)[:14]: print('  picture %d at x %d y %d: %.2f (mark %.1f, movement %.1f)' % (r[1], r[2], r[3], r[0], r[4], r[5]))

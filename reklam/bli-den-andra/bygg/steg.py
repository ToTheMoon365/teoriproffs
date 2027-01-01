# Looks for steps: a thing that comes or goes between two pictures while all around it goes on as before. steg.py <layers> <from> <to> [<from> <to> …]
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from multiprocessing import Pool; from hopp import one, W, H
B = 30
if __name__ == '__main__':
    D = sys.argv[1]; v = [int(x) for x in sys.argv[2:]]; s = lambda x: x.reshape(H // B, B, W // B, B).mean((1, 3))
    with Pool(int(os.environ.get('N', 6))) as pool:
        for a, b in zip(v[::2], v[1::2]):
            got = dict(pool.imap_unordered(one, [(D, f) for f in range(a, b + 1)], 8)); d = np.stack([s(np.abs(got[f] - got[f - 1]).mean(-1)) for f in range(a + 1, b + 1)]); n = len(d); rows = []
            for i in range(1, n - 1):
                around = np.maximum(d[max(0, i - 3):i].max(0), d[i + 1:i + 4].max(0)); k = d[i] / (1.5 + around); j = np.unravel_index(k.argmax(), k.shape); rows.append((float(k.max()), a + 1 + i, int(j[1] * B + B / 2) * 4, int(j[0] * B + B / 2) * 4, float(d[i][j]), float(around[j])))
            t = np.array([r[0] for r in rows]); print(f'{a}-{b}: middle {np.median(t):.2f}, 99 % {np.quantile(t, .99):.2f}')
            for r in sorted(rows, reverse=True)[:7]: print('  between %d and %d at x %d y %d: %.2f (step %.1f, around it %.1f)' % (r[1] - 1, r[1], r[2], r[3], r[0], r[4], r[5]))

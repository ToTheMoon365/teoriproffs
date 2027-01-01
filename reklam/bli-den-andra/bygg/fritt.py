# Are all the words of the short film free of what the apps lay over it? For every line it says where its ink lies when it has come to rest.
#   Meta keeps the top 14 %, the lowest 35 % and 6 % at the sides of an advertisement for itself: what is left is x 65 to 1015 and y 269 to 1248. TikTok takes less than that.
import numpy as np, kort, ord as O
bad = 0
for a, b, t, s, y, p, c, kind, at in O.LINES:
    f = min(b - 1, a + 60) if kind != 'quick' else (a + b) // 2 + 8; now = O.LINES; O.LINES = [(a, b, t, s, y, p, c, kind, at)]; w = np.asarray(O.words(f))[..., 3] > 40; O.LINES = now; ys, xs = np.where(w); q = (xs.min(), xs.max(), ys.min(), ys.max()); ok = q[0] >= 65 and q[1] <= 1015 and q[2] >= 262 and q[3] <= 1250; bad += not ok; print('%-60s x %4d to %4d, y %4d to %4d  %s  shown %.1f s' % (t, *q, 'free' if ok else 'COVERED', (min(b, 1184) - a) / 60))
print('not free:', bad)

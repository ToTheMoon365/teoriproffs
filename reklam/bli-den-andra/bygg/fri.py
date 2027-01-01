# The free height between the road with the car and the underside of the island
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np
D = np.load(FILM + 'bygg/tid.npz'); P, L, U, S, fr, sf = (D[k] for k in ('P', 'L', 'U', 'S', 'fr', 'sf')); TILT = np.radians(12); c = np.array([24., -7., -53.2]); ey = np.array([0, np.cos(TILT), np.sin(TILT)]); n = np.array([0, -np.sin(TILT), np.cos(TILT)])
prof = np.array(((1., .10), (1.012, -.15), (1.0, -.7), (.955, -1.25), (.90, -1.7), (.84, -2.3), (.70, -2.9), (.52, -3.5), (.30, -3.9), (.0, -4.1))); r_, z_ = prof[::-1, 0] * 12.6, prof[::-1, 1]; out = []
for f in np.arange(1840, 1912, 2.):
    s = np.interp(f, fr, sf); p, l, u = (np.array([np.interp(s, S, A[:, j]) for j in range(3)]) for A in (P, L, U)); best = 99
    for side in np.linspace(-2.7, 2.7, 13):
        for up in (0., 1.65) if -2.3 < side < -.4 else (0.,):
            q = p + l * side + u * up - c; r = np.hypot(q[0], q @ ey); h = q @ n
            if r < 12.9: best = min(best, np.interp(r, r_, z_) - h)
    if best < 90: out.append((int(f), round(float(best), 2)))
print('free height', out)

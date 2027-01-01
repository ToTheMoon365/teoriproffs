# When is the car outside the picture, and how large is it there? ute.py
import numpy as np, sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; import kam; from tid import *
E, A, W, UP, c, fr_ = kam.E1, kam.A1, kam.V1, kam.UP, kam.car, kam.fr
fw = A - E; fw /= np.linalg.norm(fw, axis=1)[:, None]; r = np.cross(fw, UP); r /= np.linalg.norm(r, axis=1)[:, None]; u = np.cross(r, fw); d = c - E; z = (d * fw).sum(1); h = np.tan(np.radians(W / 2)); X, Y = (d * r).sum(1) / z / h, (d * u).sum(1) / z / h * 9 / 16; out = (abs(X) > 1.0) | (abs(Y) > 1.0) | (z < 0); spans = []; s = None
for f, o in zip(fr_, out):
    if o and s is None: s = f
    if not o and s is not None: spans.append((int(s), int(f - 1))); s = None
print('outside', spans, sum(b - a + 1 for a, b in spans))
for f in range(560, 2180, 20): i = f - int(fr_[0]); print(f'{f}:{X[i]:+.1f},{Y[i]:+.1f},{z[i]:.0f}', end='  ')

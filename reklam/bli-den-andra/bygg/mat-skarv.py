# Measures how the road meets the edges of the worlds: its height against the surface, and how crooked it comes.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np, json
D = np.load(FILM + 'bygg/tid.npz'); M = json.load(open(FILM + 'bygg/tid.json')); P, T, L, U, S, fr, sf = (D[k] for k in ('P', 'T', 'L', 'U', 'S', 'fr', 'sf')); TILT = np.radians(12); n = np.array([0, -np.sin(TILT), np.cos(TILT)]); ey = np.array([0, np.cos(TILT), np.sin(TILT)])
C = lambda i: np.array([24. * (1, -1)[i % 2], -7., -12. * i - 5.2]); rise = lambda u: .42 + .72 * (1 - np.exp(-7.5 * np.minimum(1, np.abs(u)))) * (1 - .45 * np.minimum(1, np.abs(u)))
F = [640 + 256 * i for i in range(6)]
for name, i, x0, z0, h0, h1 in (('book in', 0, -10.6, rise(1), 24, 120), ('book out', 0, 10.6, rise(1), 90, 180), ('island in', 4, -12.6, 0., 20, 100), ('island out', 4, 12.6, 0., 120, 180), ('map in', 5, 11., .43, 20, 100), ('map out', 5, -11., .43, 110, 190)):
    a, b = (np.searchsorted(S, np.interp(F[i] + h, fr, sf)) for h in (h0, h1)); d = P[a:b] - C(i); j = a + np.argmin(np.abs(d[:, 0] - x0)); q = P[j] - C(i); t, l, u = T[j], L[j], U[j]; tx, ty, tz = t[0], t @ ey, t @ n; roll = np.degrees(np.arcsin(l @ n)); f = np.interp(S[j], sf, fr)
    print(f'{name:10s} S {S[j]:.1f} picture {f:.0f} (door +{f - F[i]:.0f}) y {q @ ey:.2f}  height {q @ n:.3f} should be {z0:.3f} -> {z0 - q @ n:+.3f}   comes at {np.degrees(np.arctan2(ty, abs(tx))):.0f} deg, slope {np.degrees(np.arcsin(tz)):.0f}, roll {roll:.1f}; front of the car there at {np.interp(S[j] - 2.3, sf, fr):.0f}, its rear at {np.interp(S[j] + 2.3, sf, fr):.0f}')
# the car's height over the page
for x in (-10, -9, -8, -6, -4, -2, -1, 0, 1, 2, 4, 6, 8, 9, 10):
    a, b = (np.searchsorted(S, np.interp(F[0] + h, fr, sf)) for h in (24, 180)); d = P[a:b] - C(0); j = np.argmin(np.abs(d[:, 0] - x)); print(f'{x}:{d[j] @ n - rise(x / 10.6):+.3f}', end='  ')
print()

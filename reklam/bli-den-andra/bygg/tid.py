# The clock of the film: 112.5 beats a minute, so that a beat is 32 pictures and a bar 128. Here are the road, the drive and the eye of the signpost, worked out once for all pictures.
# Run in the workshop's Python: tid.py  ->  tid.npz and tid.json
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np, json
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter1d as soft
BEAT, BAR = 32, 128; F0, LAND, LAST = 452, 512, 2460            # the signpost's pictures
Hs, DROP = 3.6, 12.0; Z = [-DROP * i for i in range(6)]; D = [1, -1, 1, -1, 1, -1]; F = [640 + 256 * i for i in range(6)]
TILT = np.radians(12); CX, CY, CZ = 24.0, -7.0, -5.2; LANE = 1.32
def C(i): return np.array([CX * D[i], CY, Z[i] + CZ])
def on(i, x, y, z=.0): return C(i) + np.array([x, y * np.cos(TILT) - z * np.sin(TILT), y * np.sin(TILT) + z * np.cos(TILT)])   # a place on the plate of a door
# ---- the road: places, the picture in which the car is there, and how much the road leans as the plates do
W = []
def w(p, f, lean=0., up=None): W.append((np.asarray(p, float), f, lean))
w((-29.0, -10.1, 55.0), 430); w((-28.2, -9.85, 42.5), 452); w((-27, -9.5, 21.8), 486); w((-25.2, -9.2, 15.5), 503); w((-22.6, -8.6, 9.6), LAND); w((-18.6, -7.6, 4.2), 545); w((-12.5, -6.2, .2), 590); w((-7, -5.3, -1.9), 618)
for i in range(6):
    d, z, f = D[i], Z[i], F[i]
    w((0, -5.0, z - 2.75), f)
    if i != 5: w((8 * d, -5.1, z - 3.5), f + 21)
    if i == 3:                                       # round the dial, one turn and a half against the clock, as in a roundabout
        R = 5.895; w(on(i, 10.6, 6.9, 1.75), f + 36, 1); w(on(i, 5.2, 6.05, .80), f + 50, 1)
        n = 19; a = np.radians(90 + np.linspace(0, 540, n)); g = np.linspace(f + 62, f + 204, n)
        for k_, (q, h) in enumerate(zip(a, g)): w(on(i, R * np.cos(q), R * np.sin(q), .45 + .006 * k_ / 12), h, 1)
        w(on(i, 5.2, -6.0, .85), f + 214, 1); w(on(i, 10.6, -6.6, 1.55), f + 224, .7); w((-7.6, -7.4, z - DROP - 1.0), f + 243, 0); continue
    if i == 5: break
    y = {0: -3.4, 1: -1.0, 2: 0., 4: 0.}[i]
    if i == 0:
        from bok_form import rise
        for x in (-11.6, -10.4, -8.5, -6.5, -4.5, -2.8, -1.6, -.7, 0, .7, 1.6, 2.8, 4.5, 6.5, 8.5, 10.4, 11.6): w(on(i, x, y, rise(x / 10.6) if abs(x) < 10.8 else .5), f + 42 + (x + 11.6) * 5.0, 1)
    elif i == 4:
        for x, h in ((-12.4, 36), (-10, 45), (-7.6, 60), (-6.3, 78), (-5.7, 98), (-4.0, 112), (0, 130), (5, 144), (10, 156), (12.4, 161)): w(on(i, x, y, .02), f + h, 1)
    else:
        for x, h in zip((-10, -5, 0, 5, 10), {1: (46, 72, 100, 128, 152), 2: (46, 82, 113, 135, 151)}[i]): w(on(i, x * d, y, .45), f + h, 1)
    r = 5.6 if i != 4 else 6.8; cx, cy = C(i)[0] + (11.2 if i != 4 else 13.0) * d, C(i)[1] + y - r
    for a, h, dz in ((45, 166, -.5), (0, 177, -1.3), (-45, 188, -2.2), (-90, 199, -3.1)): w((cx + r * d * np.cos(np.radians(a)), cy + r * np.sin(np.radians(a)), C(i)[2] + dz * (1.62 if i == 4 else 1.) - .8), f + h, .2 if a == 45 else 0)
    w((20 * d, -16.4, z - (12.3 if i == 4 else 10.2)), f + 222); w((9.5 * d, -7.6, z - DROP - 1.5), f + 241)
# the last door: over the map, and then home to the button
i, z, f = 5, Z[5], F[5]; w((-8, -5.1, z - 3.5), f + 21)
for x, y, h in ((10, 4.2, 48), (4.5, 4.2, 74), (1.2, 2.4, 96), (.2, -.6, 116), (-2.2, -3.8, 138), (-7, -4.6, 160)): w(on(i, x, y, .45), f + h, 1)
w((-36.8, -12.2, z - 6.6), f + 172); w((-42.0, -8.2, z - 8.6), f + 186); w((-43.6, -1.2, z - 11.2), f + 200); w((-39.0, 5.3, z - 14.0), f + 214); w((-30, 7.5, z - 16.4), f + 228); w((-18, 7.5, z - 17.9), f + 245); w((-6, 7.5, z - 17.92), f + 261); w((6, 7.5, z - 17.92), f + 277); w((20, 7.5, z - 17.92), f + 295); w((38, 7.5, z - 17.92), f + 316); w((58, 7.5, z - 17.92), f + 338)
P0 = np.array([p for p, _, _ in W]); tf = np.array([h for _, h, _ in W], float); lean = np.array([l for _, _, l in W])
# a smooth line through the places: a spline by the root of the steps, laid out evenly, and softened a little
k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P0, axis=0), axis=1) ** .62)]); q = np.linspace(0, k[-1], 24000); X = CubicSpline(k, P0)(q); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]); DS = .25; S = np.arange(0, s[-1], DS); P = np.stack([np.interp(S, s, X[:, j]) for j in range(3)], 1); P = soft(P, 1.1 / DS, axis=0, mode='nearest')
sk = np.interp(k, q, s)
def calm(P, sk):
    """Between the worlds the road takes the gentlest line there is, as a thin strip of steel would, held by the worlds and a little by the signs. On the page and on the street it goes straight."""
    from scipy.linalg import solveh_banded
    fS = np.interp(S, sk, tf); w = np.full((len(S), 3), 60.); G = P.copy(); ey, n = np.array([0, np.cos(TILT), np.sin(TILT)]), np.array([0, -np.sin(TILT), np.cos(TILT)]); held = np.zeros(len(S), bool)
    for i, y0, X in ((0, -3.4, 11.1), (4, 0., 13.1)):
        d = P - C(i); on_ = (np.abs(d[:, 0]) <= X) & (fS > F[i] + 20) & (fS < F[i] + 190); G[on_] += ey[None] * (y0 - d[on_] @ ey)[:, None]; held |= on_
    d5 = P - C(5); held |= (np.abs(d5[:, 0]) <= 10.8) & (fS > F[5] + 20) & (fS < F[5] + 190)
    for a, b in ((604, 700), (1398, 1467), (1615, 1715), (1822, 1830), (1908, 1975)): w[(fS > a) & (fS < b) & ~held] = 1e-7 if a != 1822 else .02
    for a, b in ((1466, 1490), (1608, 1616)): w[(fS > a) & (fS < b), 2] = .004
    for i, y in ((0, -6.4), (3, -4.6), (4, -7.2), (5, -4.6)): j = np.argmin(np.abs(fS - F[i])); q_ = slice(j - 3, j + 4); w[q_] = (1e-4, .004, .05 if i != 4 else .02); G[q_, 1] = y; G[q_, 2] = Z[i] - 2.75
    ab = np.zeros((3, len(S))); m = len(S); e = DS ** -4; ab[0, :m - 2] += e; ab[0, 1:m - 1] += 4 * e; ab[0, 2:] += e; ab[1, :m - 2] -= 2 * e; ab[1, 1:m - 1] -= 2 * e; ab[2, :m - 2] += e; c3 = C(3)
    for _ in range(40):                                     # and it stays clear of the rim of the watch
        Q = np.stack([solveh_banded(np.vstack([ab[:1] + w[:, j], ab[1:]]), w[:, j] * G[:, j], lower=True) for j in range(3)], 1); d = Q - c3; r = np.hypot(d[:, 0], d @ ey); h = d @ n; low = (fS > 1400) & (fS < 1660) & (r > 7.2) & (r < 11.7) & (h < .86) & (h > -4)
        if not low.any(): break
        G[low] = Q[low] + n[None] * (.94 - h[low])[:, None]; w[low, 2] = np.minimum(np.maximum(w[low, 2], .02) * 1.6, 4.); w[low, 1] = np.maximum(w[low, 1], 1e-4); w[low, 0] = np.maximum(w[low, 0], 1e-4)
    return Q
P = calm(P, sk); S2 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); sk = np.interp(sk, S, S2); S = S2
T = np.gradient(P, S, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; K = soft(np.gradient(T, S, axis=0), 1.2 / DS, axis=0)
fr = np.arange(F0, LAST + 1); sf = PchipInterpolator(tf, sk)(np.clip(fr, tf[0], tf[-1])); pad = 60; ext = np.concatenate([sf[0] - np.arange(pad, 0, -1) * (sf[1] - sf[0]), sf, sf[-1] + np.arange(1, pad + 1) * max(.3, sf[-1] - sf[-2])]); sf = soft(ext, 9)[pad:-pad]
v = np.gradient(sf) * 60
ln = soft(np.interp(S, sk, lean), 2. / DS); vs = np.interp(S, sf, v); acc = K * (np.clip(vs, 8, 30) ** 2)[:, None]; acc[:, 2] = 0; am = np.linalg.norm(acc, axis=1)[:, None] + 1e-9; roll = acc / am * np.tan(np.radians(17)) * np.tanh(am / 30); roll = soft(roll, 2.2 / DS, axis=0)
U0 = np.array([0, 0, 1.])[None] + ln[:, None] * np.array([0, -np.tan(TILT), 0])[None] + roll * (1 - ln[:, None] * .75); turn = soft(np.interp(S, [sk[-8], sk[-6]], [0, 1]), 3 / DS)[:, None]; U0 = U0 / np.linalg.norm(U0, axis=1)[:, None]; U0 = U0 * (1 - turn) + np.array([0, -np.sin(TILT), np.cos(TILT)])[None] * turn          # the last of it leans as the worlds do; it rises to the button in stolpe.py, when the car has left it
# Where the road meets the edge of a world it lies exactly in the surface of it, the whole way across, so that it goes over into the page, the street or the map without a step.
EDGES = ((0, -10.6, 24, 120), (0, 10.6, 90, 180), (4, -12.6, 20, 100), (4, 12.6, 120, 180), (5, 11.0, 20, 100), (5, -11.0, 110, 190)); NORMAL = np.array([0, -np.sin(TILT), np.cos(TILT)]); seams = []; near = np.zeros(len(S))
def face(i, x):
    from bok_form import rise
    return np.array([rise(q / 10.6) for q in x]) if i == 0 else 0. * x + (.43 if i == 5 else 0.)
def soft_way(g, j, out, flat=1.5):
    """The height over the surface from a seam and outwards: it starts level and comes back to the road's own line in the gentlest way there is (a curve of the fifth degree, as long as it needs to be)."""
    best = None; g1 = np.gradient(g, S); g2 = np.gradient(g1, S); e0 = j + out * int(flat / DS); z0 = g[j]
    for far in np.arange(7., 24., .5):
        e1 = e0 + out * int(far / DS)
        if not 0 < e1 < len(S): break
        h = abs(S[e1] - S[e0]); A = np.array([[h ** 3, h ** 4, h ** 5], [3 * h ** 2, 4 * h ** 3, 5 * h ** 4], [6 * h, 12 * h ** 2, 20 * h ** 3]]); c = np.linalg.solve(A, [g[e1] - z0, out * g1[e1], g2[e1]]); k = np.arange(e0, e1, out); q = np.abs(S[k] - S[e0]); bend = np.abs(6 * c[0] * q + 12 * c[1] * q ** 2 + 20 * c[2] * q ** 3).max() * (1 + .012 * far)
        if best is None or bend < best[0]: best = (bend, far, k, z0 + c[0] * q ** 3 + c[1] * q ** 4 + c[2] * q ** 5)
    return best
for i, x0, h0, h1 in EDGES:
    a, b = (np.searchsorted(S, np.interp(F[i] + h, fr, sf)) for h in (h0, h1)); j = a + np.argmin(np.abs(P[a:b, 0] - C(i)[0] - x0)); far = np.abs(S - S[j]); seams.append(float(S[j])); out = 1 if P[j + 8, 0] * np.sign(x0) > P[j - 8, 0] * np.sign(x0) else -1
    smooth = lambda q: q ** 3 * (10 - 15 * q + 6 * q * q); step = lambda wide, flat=1.8: smooth(np.clip((wide - far) / (wide - flat), 0, 1)); d = P - C(i); own = d @ NORMAL; inside = (S - S[j]) * out < 0
    new = np.where(inside, own + (face(i, np.clip(d[:, 0], -abs(x0), abs(x0))) - own) * step(7.), own); zt = float(face(i, np.array([x0]))[0]); g = np.where(inside, new, own); g[j] = zt; n_ = int(1.5 / DS); _, wide, k, h = soft_way(g, j, out); new[np.arange(j, j + out * n_, out)] = zt; new[k] = h
    P = P + NORMAL[None] * (new - own)[:, None]; k_ = np.where(inside, step(8.), step(wide + 1.5))[:, None]; U0 = U0 * (1 - k_) + NORMAL[None] * k_; near = np.maximum(near, step(7.))
    if __name__ == '__main__': print('seam', i, x0, 'the road comes home after', wide, 'm')
T = np.gradient(P, S, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
L = np.cross(U0, T); L /= np.linalg.norm(L, axis=1)[:, None]; U = np.cross(T, L)
at = lambda A, s_: np.stack([np.interp(s_, S, A[:, j]) for j in range(3)], -1)
def edge(i, x0, h0, h1):
    """How far along the road a place across a door's plate lies, looked for between two pictures."""
    a, b = (np.searchsorted(S, np.interp(F[i] + h, fr, sf)) for h in (h0, h1)); x = P[a:b, 0] - C(i)[0]; j = np.argmin(np.abs(x - x0)); return float(S[a + j])
gaps = [[edge(0, -10.9, 24, 120), edge(0, 10.9, 90, 180)], [edge(4, -12.5, 20, 100), edge(4, 12.5, 120, 180)], [edge(5, 11.0, 20, 100), edge(5, -11.0, 110, 190)]]
straight = lambda x: float(S[len(S) // 2:][np.argmin(np.abs(P[len(S) // 2:, 0] - x) + 1e3 * (P[len(S) // 2:, 2] > Z[5] - 17.6))])
marks = {'gaps': gaps, 'seams': seams, 'button': [straight(-9.7), straight(16.39)], 'turn': [float(np.interp(F[3] + 62, fr, sf)), float(np.interp(F[3] + 204, fr, sf))], 'sign': [float(np.interp(f, fr, sf)) for f in F], 'mapin': float(sk[[j for j in range(len(W)) if W[j][1] == F[5] + 48][0]]), 'mapout': float(sk[[j for j in range(len(W)) if W[j][1] == F[5] + 160][0]]), 'end': float(S[-1]), 'last': float(sk[-3])}
if __name__ == '__main__':
    print('long', round(S[-1]), 'm,', len(W), 'places'); h = 1 / np.maximum(1e-3, np.linalg.norm(K, axis=1)); print('tightest turn', round(h[40:-40].min(), 1), 'm at', round(S[40:-40][h[40:-40].argmin()]))
    for i in range(6): a = (fr >= F[i]) & (fr < F[i] + 256); print('door', i, 'speed m/s', 'min', round(v[a].min(), 1), 'max', round(v[a].max(), 1), 'by 32:', np.round(v[a][::32]).astype(int).tolist())
    r_ = [np.interp(F[3] + 62 + 142 * q / 18, fr, sf) for q in (3, 15)]; print('a turn on the watch is', round(r_[1] - r_[0], 2), 'm, and 7 dashes are 36.4'); print('start', np.round(v[(fr >= 486) & (fr < 640)][::16]).astype(int).tolist()); np.savez(FILM + 'bygg/tid.npz', P=P, T=T, L=L, U=U, S=S, fr=fr, sf=sf, v=v, near=near); json.dump(marks, open(FILM + 'bygg/tid.json', 'w'))

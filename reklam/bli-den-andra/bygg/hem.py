# Where the big signs must land so that the picture is the app's own Home: hem.json (corners on the screen) -> hem-lage.json. The screen of the phone lies in the picture with Q, CX, CY.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import json, numpy as np; from scipy.optimize import least_squares
Q, CX, CY = .62, 540., 1060.; WIDE, DIST, ZC = 41.6, 70., -38.4; f = 540 / np.tan(np.radians(WIDE / 2)); H = 3.6; LONG = [6.44, 5.66, 4.38, 3.66, 5.32, 5.90]
def px(p): return np.array([540 + f * p[0] / (p[1] + DIST), 960 - f * (p[2] - ZC) / (p[1] + DIST)])
def put(u, v): return np.array([CX + (u - 540) * Q, CY + (v - 1200) * Q])
def rot(a, k): c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[k])
def place(v, p): z, yaw, xo, pitch, roll, s = v; return rot(yaw, 'z') @ (np.array([xo, -1.15, 0]) + rot(pitch, 'x') @ rot(roll, 'y') @ (np.asarray(p, float) * s)) + np.array([0, 1.05, z])
if __name__ == '__main__':
    out = []
    for i, c in enumerate(json.load(open(FILM + 'bygg/hem.json'))):
        w = LONG[i] * H; L = [(-w / 2, 0, -H / 2), (w / 2, 0, -H / 2), (w / 2, 0, H / 2), (-w / 2, 0, H / 2)]; T = [put(*q) for q in c]; m = np.mean(T, 0); best = None
        for y0 in (-.35, -.1, .1, .35):
            r = least_squares(lambda v: np.concatenate([np.concatenate([px(place(v, l)) - t for l, t in zip(L, T)]), [v[3] * 60, (v[5] - 1) * 1.5]]), [ZC - (m[1] - 960) / 20.3, y0, (m[0] - 540) / 20.3, 0, 0, 1.])
            if best is None or r.cost < best.cost: best = r
        v = best.x; e = [np.linalg.norm(px(place(v, l)) - t) for l, t in zip(L, T)]; print(i, 'z %.2f yaw %.1f x %.2f pitch %.1f roll %.1f size %.3f' % (v[0], np.degrees(v[1]), v[2], np.degrees(v[3]), np.degrees(v[4]), v[5]), 'off by px', np.round(e, 1)); out.append(v.tolist())
    k = f / (DIST + 7.5); u0, u1, v0 = 253, 1025, 2208; x0, x1 = ((put(u, 0)[0] - 540) / k for u in (u0, u1)); z = ZC - (put(0, v0)[1] - 960) / k; print('button x', round(x0, 2), round(x1, 2), 'z', round(z, 2), 'high', round(160 * Q / k, 2), 'px a metre', round(k, 2)); top = ZC - (put(0, 405)[1] - 960) * (DIST + .3) / f; print('top of the post', round(top, 2))
    json.dump({'signs': out, 'button': [x0, x1, z, 160 * Q / k], 'top': top}, open(FILM + 'bygg/hem-lage.json', 'w'))

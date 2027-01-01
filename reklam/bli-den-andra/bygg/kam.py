# The eye of the signpost: where it stands, what it looks at and how wide it sees, for every picture. kam.py -> kam.npz
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np
from tid import *
from scipy.interpolate import PchipInterpolator, CubicSpline
car_at = lambda f: at(P, np.interp(f, fr, sf))
Kx = []                                                  # picture, eye, aim, width of the view
def k_(f, e, a, wide): Kx.append((f, np.asarray(e, float), np.asarray(a, float), wide))
def rel(f, e, a, wide): c = car_at(f); k_(f, c + e, c + a, wide)
rel(440, (0, -1.0, 12.5), (0, 0, 0), 40); rel(452, (0, -1.0, 12.5), (0, 0, 0), 40); rel(470, (.4, -3.4, 13.4), (0, .3, 0), 41); rel(490, (3.4, -13.5, 10.4), (.8, .8, -2.0), 45); rel(514, (8, -19, 4.5), (3.0, 1, -1.5), 46); k_(548, (-9, -29, 5.0), (-9.5, -5, 0.5), 43); k_(590, (-4.5, -33, 3.2), (-2, -3, -1.4), 40)
for i in range(6):
    d, z, f = D[i], Z[i], F[i]; c = C(i)
    k_(f - 6, (-2.5 * d, -34, z + 1.2), (1.2 * d, -2, z - 1.5), 37); k_(f + 16, (1.5 * d, -33.5, z + 2.2), (4.5 * d, -3, z - 2.2), 37)
    if i == 0: k_(f + 74, c + (-6, -23, 13.5), c + (-.5, 0, -.4), 41); k_(f + 128, c + (-1.5, -22, 13), c + (.6, -.4, -.2), 41); k_(f + 170, c + (1.0, -23, 11), c + (2, -3, -1.5), 42)
    if i == 1: k_(f + 74, c + (4, -26, 3.4), c + (0, 4, 1.6), 43); k_(f + 128, c + (1.5, -29, 2.2), c + (.6, 4, 2.0), 44); k_(f + 170, c + (-1, -26, 2), c + (1, 1, -1), 42)
    if i == 2: k_(f + 62, c + (-20, -9.5, 6.5), c + (0, 0, 5.2), 44); k_(f + 104, c + (-15.5, -8.2, 5.4), c + (3, 0, 5.4), 45); k_(f + 150, c + (-9, -13, 5.6), c + (6, -1, 3.6), 45); k_(f + 184, c + (-7, -20, 5), c + (5, -4, -2), 42)
    if i == 3: k_(f + 64, c + (4, -16, 25), c + (.4, 3.4, 0), 45); k_(f + 128, c + (.5, -13.5, 26.5), c + (.1, 3.7, 0), 45); k_(f + 182, c + (-1, -17, 23), c + (.5, 2.2, -.2), 44.5)
    if i == 4: k_(f + 62, c + (-18, -12, 9), c + (.5, 0, 1.2), 42); k_(f + 116, c + (-15.5, -12.5, 8.8), c + (.8, 0, 1.3), 42); k_(f + 158, c + (-9, -18, 9.5), c + (3, -1, .4), 42)
    if i == 5: k_(f + 66, c + (4, -14, 18.5), c + (0, 1.6, .4), 42); k_(f + 128, c + (1, -12.5, 19.5), c + (-.5, 1.2, .4), 42); k_(f + 168, c + (1, -20, 15), c + (0, -3, -1), 42)
k_(2132, (-9, -56, -52), (-8, -2, -56), 42); k_(2192, (-16, -88, 4), (.6, 0, -27.5), 47); k_(2236, (-2, -92, 8), (.4, 0, -27), 47.5); k_(2284, (12, -89, 3), (0, 0, -28), 46.5); k_(2344, (6, -86, -18), (0, 0, -35), 43.5); k_(2400, (0, -70, -38.4), (0, 0, -38.4), 41.6); k_(2410, (0, -70, -38.4), (0, 0, -38.4), 41.6); k_(2460, (0, -70, -38.4), (0, 0, -38.4), 41.6)
f_, E, A, V = np.array([k[0] for k in Kx], float), np.array([k[1] for k in Kx]), np.array([k[2] for k in Kx]), np.array([k[3] for k in Kx], float); o = np.argsort(f_); f_, E, A, V = f_[o], E[o], A[o], V[o]
run = lambda Y, sg: soft(np.stack([PchipInterpolator(f_, Y[:, j])(fr) for j in range(Y.shape[1])], 1), sg, axis=0, mode='nearest')
E1, A1, V1 = run(E, 11), run(A, 9), run(V[:, None], 12)[:, 0]; car = at(P, sf)
up_ = np.clip((fr - 458) / 44., 0, 1); up_ = up_ * up_ * (3 - 2 * up_); UP = np.stack([np.cos(up_ * np.pi / 2), 0 * up_, np.sin(up_ * np.pi / 2)], 1)
def follow(E, A, V, edge=.74, sg=10, rounds=3):
    """Turns the eye after the car when it would leave the picture, so that it is never gone. Only as much as is needed, and softly."""
    from scipy.ndimage import maximum_filter1d, minimum_filter1d
    on = np.clip((fr - 520) / 30., 0, 1) * np.clip((2168 - fr) / 40., 0, 1); on = on * on * (3 - 2 * on)
    for n in range(rounds):
        fw = A - E; far = np.linalg.norm(fw, axis=1)[:, None]; fw = fw / far; r = np.cross(fw, UP); r /= np.linalg.norm(r, axis=1)[:, None]; u = np.cross(r, fw); d = car - E; z = (d * fw).sum(1); ax, ay = np.arctan2((d * r).sum(1), z), np.arctan2((d * u).sum(1), np.hypot(z, (d * r).sum(1))); hx = np.radians(V / 2); hy = np.arctan(np.tan(hx) * 16 / 9)
        yaw = np.sign(ax) * np.maximum(np.abs(ax) - edge * hx, 0) * on; pit = np.sign(ay) * np.maximum(np.abs(ay) - edge * hy, 0) * on
        wide = lambda q: soft(maximum_filter1d(np.maximum(q, 0), 9) + minimum_filter1d(np.minimum(q, 0), 9), sg, mode='nearest')
        yaw, pit = wide(yaw), wide(pit); c, s = np.cos(yaw)[:, None], np.sin(yaw)[:, None]; fw = fw * c + r * s; u = np.cross(np.cross(fw, UP), fw); u /= np.linalg.norm(u, axis=1)[:, None]; c, s = np.cos(pit)[:, None], np.sin(pit)[:, None]; fw = fw * c + u * s; A = E + fw * far
    return A
A1 = follow(E1, A1, V1)
if __name__ == '__main__':
    d = np.linalg.norm(np.diff(E1, axis=0), axis=1) * 60; look = A1 - E1; look /= np.linalg.norm(look, axis=1)[:, None]; w_ = np.degrees(np.arccos(np.clip((look[1:] * look[:-1]).sum(1), -1, 1))) * 60
    print('eye speed m/s by 32', np.round(d[::32]).astype(int).tolist()); print('turn deg/s by 32', np.round(w_[::32]).astype(int).tolist(), 'max', round(w_.max()), 'at', fr[w_.argmax()])
    np.savez(FILM + 'bygg/kam.npz', E=E1, A=A1, V=V1, fr=fr, UP=UP, focus=np.linalg.norm(car - E1, axis=1))

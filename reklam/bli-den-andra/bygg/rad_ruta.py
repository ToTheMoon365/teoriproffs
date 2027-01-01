# Where the screen of the phone on the floor lies on the picture, in parts of it: left, top, width, height
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np
W_, L_, SCR = 2.84, 6.10, .085
def rect_of(f):
    if f > 451: return None
    D = np.load(FILM + 'bygg/rad.npz'); E, A, W = D['E'][f], D['A'][f], D['W'][f]; k = .5 / np.tan(np.radians(W / 2)); h = max(.05, E[2]); w_, l_ = W_ / 2 - SCR, L_ / 2 - SCR; x0, x1 = (.5 + k * (x - E[0]) / h for x in (-w_, w_)); y0, y1 = (.5 - k * (y - E[1]) / h * 1080 / 1920 for y in (l_, -l_))
    if f < 250: return (0., 0., 1., 1.)
    m = np.clip((f - 400) / 36., 0, 1); m = m * m * (3 - 2 * m); r = (x0, y0, x1 - x0, y1 - y0); full = (0., 0., 1., 1.); return tuple(float(a * (1 - m) + b * m) for a, b in zip(r, full))

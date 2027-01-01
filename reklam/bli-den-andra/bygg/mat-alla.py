# Every place of the whole road that bends sharply up or down, sideways, or twists, with the picture in which the car is there
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np, json
D = np.load(FILM + 'bygg/tid.npz'); P, T, U, L, S, fr, sf = (D[k] for k in ('P', 'T', 'U', 'L', 'S', 'fr', 'sf')); K = np.gradient(T, S, axis=0); kv = (K * U).sum(1); kl = (K * L).sum(1); tw = (np.gradient(L, S, axis=0) * U).sum(1)
for name, x, lim in (('crest', -kv, 1 / 11), ('dip', kv, 1 / 9), ('sideways', np.abs(kl), 1 / 6.2), ('twist', np.abs(tw), np.radians(5.5))):
    out = []; i = 20
    while i < len(S) - 20:
        if x[i] > lim:
            j = i
            while j < len(S) - 20 and x[j] > lim: j += 1
            m = i + x[i:j].argmax(); f = float(np.interp(S[m], sf, fr)); out.append(f'S {S[m]:.0f} picture {f:.0f}: ' + (f'{np.degrees(x[m]):.1f} deg/m' if name == 'twist' else f'{1 / x[m]:.1f} m') + f' slope {np.degrees(np.arcsin(T[m, 2])):.0f}'); i = j
        i += 1
    print(name, '|', ' ; '.join(out))

# How the road bends up and down, and how it leans, round every edge: the tightest hill of each stretch
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import numpy as np, json
D = np.load(FILM + 'bygg/tid.npz'); M = json.load(open(FILM + 'bygg/tid.json')); P, T, U, L, S, fr, sf = (D[k] for k in ('P', 'T', 'U', 'L', 'S', 'fr', 'sf')); K = np.gradient(T, S, axis=0); kv = (K * U).sum(1); kl = (K * L).sum(1); roll = np.degrees(np.arcsin(np.clip(L[:, 2], -1, 1))); tw = np.gradient(roll, S)
for n, s in zip(('book in', 'book out', 'island in', 'island out', 'map in', 'map out'), M['seams']):
    q = np.abs(S - s) < 14; i = np.where(q)[0]; a, b = i[kv[q].argmin()], i[kv[q].argmax()]; c = i[np.abs(tw[q]).argmax()]; print(f'{n:10s} crest radius {-1 / kv[a]:.0f} m at {S[a] - s:+.1f} m, dip radius {1 / kv[b]:.0f} m at {S[b] - s:+.1f} m, twists most {tw[c]:+.1f} deg/m at {S[c] - s:+.1f} m')
s = M['seams'][5]; g = np.arange(-4, 30, 2.); print('after the map: z', [round(float(np.interp(s + d, S, P[:, 2])), 2) for d in g]); print('slope', [int(np.degrees(np.arcsin(np.interp(s + d, S, T[:, 2])))) for d in g]); print('roll', [int(np.interp(s + d, S, roll)) for d in g])
q = (S > 30) & (S < S[-1] - 20); i = np.where(q)[0]; w = i[np.argsort(kv[q])[:400:40]]; print('tightest crests anywhere:', [(round(float(S[j])), round(float(np.interp(S[j], sf, fr))), round(float(-1 / kv[j]), 1)) for j in w])

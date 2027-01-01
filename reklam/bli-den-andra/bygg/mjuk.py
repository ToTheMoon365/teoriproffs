# Lets the states of the phone in the first scene go over softly into each other: mjuk.py <layers>. The states lie in rut/mjuk/{closed,open,clear}, and the pictures as they were in rut/mjuk/fore.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
import sys, os, shutil, numpy as np; from PIL import Image
R = FILM; D = f'{R}rut/{sys.argv[1]}/a/'; OLD = f'{R}rut/mjuk/fore/'; os.makedirs(OLD, exist_ok=True); ease = lambda x: (lambda x: x * x * (3 - 2 * x))(np.clip(x, 0, 1))
def load(p): a = np.asarray(Image.open(p).convert('RGBA'), 'f4') / 255; return np.concatenate([a[..., :3] * a[..., 3:], a[..., 3:]], -1)
def save(a, p): al = a[..., 3:]; c = np.where(al > 1e-4, a[..., :3] / np.maximum(al, 1e-4), 0); Image.fromarray((np.clip(np.concatenate([c, al], -1), 0, 1) * 255 + .5).astype('u1'), 'RGBA').save(p + '.tmp', 'PNG', compress_level=1); os.replace(p + '.tmp', p)
for f in list(range(256, 284)) + list(range(372, 391)):
    p = f'{D}{f:04d}.png'; q = f'{OLD}{f:04d}.png'; s = lambda w: load(f'{R}rut/mjuk/{w}/{f:04d}.png')
    if not os.path.exists(q): shutil.copyfile(p, q)
    if f < 274: t = min(1, (f - 255) / 14.); k = 1 - (1 - t) ** 3; a = s('closed') * (1 - k) + s('open') * k          # the screen lights up at once, and comes softly to rest
    elif f < 284: a = s('open')
    elif f < 384: k = float(ease((f - 371) / 12.)); a = load(q) * (1 - k) + s('clear') * k                       # the glass is gone before the car falls
    else: k = float(ease((f - 384) / 7.)); a = s('clear') * (1 - k) + load(q) * k
    save(a, p)
print('softened')

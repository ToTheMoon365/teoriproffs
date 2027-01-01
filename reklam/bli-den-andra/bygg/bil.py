# The app's own models, as they lie in the app. The car drives towards -Y and its left side is +X.
import json, struct, numpy as np
from vagar import REPO
PLATES = {'front': ((0, -2.197, 0.47), 0), 'rear': ((0, 2.236, 0.73), 180)}
def parts_of(name):
    b = open(REPO + 'apps/learner/assets/simulator/' + name + '.bin', 'rb').read(); long = struct.unpack('<I', b[:4])[0]; head = json.loads(b[4:4 + long]); base = 4 + long; out = []
    for p in head['parts']:
        pos = np.frombuffer(b, '<f4', p['n'] * 3, base + p['p']).reshape(-1, 3); ix = np.frombuffer(b, '<u4' if p['wide'] else '<u2', p['i'], base + p['ix']).reshape(-1, 3); out.append((p, pos, ix))
    return head['meta'], out

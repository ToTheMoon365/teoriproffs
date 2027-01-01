# Looks closely at the car and what it stands on. In Blender: hjul.py <folder> <frame> …   In Python: hjul.py sheet <folder> <out.jpg> <columns> <size of the piece>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; import numpy as np
if 'sheet' in sys.argv[1:2]:
    from PIL import Image, ImageDraw; from himmel import sky; D, to, c, s = sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); sys.argv = ['x']; from skarv import seen; fs = sorted(os.listdir(D)); o = Image.new('RGB', (c * 474, ((len(fs) + c - 1) // c) * 474), 'white'); N = np.load(FILM + 'bygg/tid.npz'); P, L, S, fr, sf = (N[k] for k in ('P', 'L', 'S', 'fr', 'sf'))
    for k, q in enumerate(fs):
        f = int(q[:4]); w = np.interp(f, fr, sf); p = np.array([np.interp(w, S, P[:, j]) - 1.32 * np.interp(w, S, L[:, j]) for j in range(3)]); g = sky(f, 1080, 1920); a = np.asarray(Image.open(f'{D}/{q}').convert('RGBa'), 'f4'); g = Image.fromarray(np.clip(g * (1 - a[..., 3:] / 255) + a[..., :3], 0, 255).astype('uint8')); x, y = seen(p, f); x = min(1080 - s / 2, max(s / 2, x)); y = min(1920 - s / 2, max(s / 2, y)); i = g.crop((int(x - s / 2), int(y - s / 2), int(x + s / 2), int(y + s / 2))).resize((470, 470), 3); ImageDraw.Draw(i).text((6, 4), f'{f}', fill=(0, 0, 0)); o.paste(i, (k % c * 474, k // c * 474))
    o.save(to, quality=92); print(o.size, len(fs))
elif '--' in sys.argv:
    from stolpe import *; import rita; A_ = sys.argv[sys.argv.index('--') + 1:]; out = A_[0]; os.makedirs(out, exist_ok=True); sys.argv = sys.argv[:1]; fresh(); signpost(); road(); drive(); view(); light(.75, 2.6); worlds([0, 2, 3, 4, 5]); rita.draw(['sheet', '640', '640', '1', '100', '20', out + '/../skarv-start'])
    for q in A_[1:]: s = bpy.context.scene; s.frame_set(int(q)); s.render.filepath = f'{out}/{int(q):04d}.png'; bpy.ops.render.render(write_still=True)
    print('drawn', len(A_) - 1)

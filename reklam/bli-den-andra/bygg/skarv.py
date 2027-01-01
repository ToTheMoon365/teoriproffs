# Looks closely at the places where the road meets a world. Draws them through the film's own eye at full size, without depth or blur, and cuts out the piece round the seam.
# In Blender: skarv.py <folder> <worlds such as d0,d4> <name>:<frame> …   Then in Python: skarv.py sheet <folder> <out.jpg> <columns>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; import numpy as np
SEAM = {'bok-in': (0, -10.9), 'bok-ut': (0, 10.9), 'kort-in': (2, 0.), 'ur-in': (3, 8.5), 'ur-ut': (3, 8.6), 'o-in': (4, -12.5), 'o-ut': (4, 12.5), 'karta-in': (5, 11.0), 'karta-ut': (5, -11.0)}
def place(name):
    import json; D = np.load(FILM + 'bygg/tid.npz'); M = json.load(open(FILM + 'bygg/tid.json')); P, S = D['P'], D['S']; g = M['gaps']; k = {'bok-in': g[0][0], 'bok-ut': g[0][1], 'o-in': g[1][0], 'o-ut': g[1][1], 'karta-in': g[2][0], 'karta-ut': g[2][1], 'ur-in': M['turn'][0] - 9.5, 'ur-ut': M['turn'][1] + 7.5, 'kort-in': float(np.interp(1152 + 110, D['fr'], D['sf']))}[name]; return np.array([np.interp(k, S, P[:, j]) for j in range(3)])
def seen(p, f):
    K = np.load(FILM + 'bygg/kam.npz'); i = f - int(K['fr'][0]); E, A, W, U = K['E'][i], K['A'][i], K['V'][i], K['UP'][i]; w = A - E; w /= np.linalg.norm(w); r = np.cross(w, U); r /= np.linalg.norm(r); u = np.cross(r, w); d = p - E; z = d @ w; h = np.tan(np.radians(W / 2)); return 540 + 540 * (d @ r) / z / h, 960 - 540 * (d @ u) / z / h
if 'sheet' in sys.argv[1:2]:
    from PIL import Image, ImageDraw; from himmel import sky; D, to, c = sys.argv[2], sys.argv[3], int(sys.argv[4]); fs = sorted(os.listdir(D)); s = 470; o = Image.new('RGB', (c * (s + 4), ((len(fs) + c - 1) // c) * (s + 4)), 'white')
    for k, q in enumerate(fs):
        name, f = q[:-4].split('_'); f = int(f); g = sky(f, 1080, 1920); a = np.asarray(Image.open(f'{D}/{q}').convert('RGBa').resize((1080, 1920)), 'f4'); g = Image.fromarray(np.clip(g * (1 - a[..., 3:] / 255) + a[..., :3], 0, 255).astype('uint8')); x, y = seen(place(name), f); x = min(1080 - s / 2, max(s / 2, x)); y = min(1920 - s / 2, max(s / 2, y)); i = g.crop((int(x - s / 2), int(y - s / 2), int(x + s / 2), int(y + s / 2))); ImageDraw.Draw(i).text((6, 4), f'{name} {f}', fill=(0, 0, 0)); o.paste(i, (k % c * (s + 4), k // c * (s + 4)))
    o.save(to, quality=92); print(o.size, len(fs))
elif '--' in sys.argv:
    from stolpe import *; import rita; B = sys.argv[sys.argv.index('--') + 1:]; out = B[0]; os.makedirs(out, exist_ok=True); sys.argv = sys.argv[:1]; fresh(); signpost(); road(); drive(); view(); light(.75, 2.6); worlds([int(a[1:]) for a in B[1].split(',')]); rita.draw(['sheet', '640', '640', '1', '100', '20', out + '/../skarv-start'])
    for q in B[2:]:
        name, f = q.split(':'); f = int(f); s = bpy.context.scene; s.frame_set(f); s.render.filepath = f'{out}/{name}_{f:04d}.png'; bpy.ops.render.render(write_still=True)
    print('drawn', len(B) - 2)

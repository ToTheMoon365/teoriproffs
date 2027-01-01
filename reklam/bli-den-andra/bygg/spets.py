# Looks closely at the growing tip of the road and at its melting end. In Blender: spets.py <folder> <h|t> <frame> …   In Python: spets.py sheet <folder> <out.jpg> <columns> [size of the piece]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; import numpy as np, json
def value(which, f): a = json.load(open(FILM + 'bygg/spets.json')); return a[which][f - a['first']]
if 'sheet' in sys.argv[1:2]:
    from PIL import Image, ImageDraw; from himmel import sky; D, to, c = sys.argv[2], sys.argv[3], int(sys.argv[4]); s = int(sys.argv[5]) if len(sys.argv) > 5 else 470; sys.argv = ['x']; from skarv import seen; fs = sorted(os.listdir(D)); o = Image.new('RGB', (c * 474, ((len(fs) + c - 1) // c) * 474), 'white'); N = np.load(FILM + 'bygg/tid.npz'); P, S = N['P'], N['S']
    for k, q in enumerate(fs):
        w, f = q[:-4].split('_'); f = int(f); p = np.array([np.interp(value(w, f) + (-2 if w == 'h' else 2), S, P[:, j]) for j in range(3)]); g = sky(f, 1080, 1920); a = np.asarray(Image.open(f'{D}/{q}').convert('RGBa'), 'f4'); g = Image.fromarray(np.clip(g * (1 - a[..., 3:] / 255) + a[..., :3], 0, 255).astype('uint8')); x, y = seen(p, f); inside = 0 < x < 1080 and 0 < y < 1920; x = min(1080 - s / 2, max(s / 2, x)); y = min(1920 - s / 2, max(s / 2, y)); i = g.crop((int(x - s / 2), int(y - s / 2), int(x + s / 2), int(y + s / 2))).resize((470, 470)); ImageDraw.Draw(i).text((6, 4), f'{w} {f}' + ('' if inside else ' (outside)'), fill=(0, 0, 0)); o.paste(i, (k % c * 474, k // c * 474))
    o.save(to, quality=92); print(o.size, len(fs))
elif '--' in sys.argv:
    from stolpe import *; import rita; A_ = sys.argv[sys.argv.index('--') + 1:]; out = A_[0]; os.makedirs(out, exist_ok=True); sys.argv = sys.argv[:1]; fresh(); signpost(); m = road(); drive(); view(); light(.75, 2.6); worlds([0, 2, 3, 4, 5]); nt = m.node_tree; val = {}
    for key, name in (('h', 'head'), ('t', 'tail')):
        c = nt.animation_data.action.fcurve_ensure_for_datablock(nt, f'nodes["{name}"].outputs[0].default_value'); co = np.empty(len(FR) * 2, 'f4'); c.keyframe_points.foreach_get('co', co); val[key] = [round(float(x), 3) for x in co[1::2]]
    json.dump({'first': int(FR[0]), **val}, open(B + 'spets.json', 'w')); rita.draw(['sheet', '640', '640', '1', '100', '20', out + '/../skarv-start']); which = 'h'
    for q in A_[1:]:
        if q in 'ht': which = q; continue
        f = int(q); s = bpy.context.scene; s.frame_set(f); s.render.filepath = f'{out}/{which}_{f:04d}.png'; bpy.ops.render.render(write_still=True)
    print('drawn', len(A_) - 2)

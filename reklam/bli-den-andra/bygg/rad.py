# The opening: a square full of cars, where every other one falls through the floor; then the blue one, whose hatch is a phone. rad.py sheet <from> <to> <step> <scale> <samples> <folder>
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from verktyg import *; import time
DX, DY = 4.3, 7.7; W_, L_, R_ = 2.84, 6.10, .50; COLS, ROWS = range(-5, 6), range(-4, 4); FR = np.arange(0, 461); fl = FR.astype(float); LIT, FALL = 256, 384; SCR = .085; SHUT, GO = 192, 198
def joined(paint, clay):
    """The whole car as one thing, so that many can share it."""
    from bil import parts_of
    if clay: c = dict(paint=mat('clayp', '#f3f2ee', .42, coat=.25), glass=mat('clayg', '#bfc5ca', .25, coat=.5), tyre=mat('clayt', '#8d9297', .7), alloy=mat('claya', '#d9dbdc', .5), trim=mat('clayr', '#c4c7c9', .6), lamp=mat('clayl', '#e9ecee', .3), red=mat('claye', '#d9b6b0', .4)); M = {'paint': c['paint'], 'plastic': c['trim'], 'gloss': c['glass'], 'dark': c['tyre'], 'glass': c['glass'], 'rubber': c['tyre'], 'lamp': c['glass'], 'beam': c['lamp'], 'glow': c['lamp'], 'lens': c['glass'], 'tail': c['red'], 'tailglow': c['red'], 'mirror': c['alloy'], 'tyre': c['tyre'], 'alloy': c['alloy'], 'steel': c['alloy']}
    vs, fs, ix, ms = [], [], [], []
    for p, pos, q in parts_of('car')[1]:
        m = M.get(p['material'])
        if m is None: continue
        if m not in ms: ms.append(m)
        for (x, y) in (((1.33, .8), (1.33, -.8), (-1.35, .8), (-1.35, -.8)) if 'wheel' in p else ((None, None),)):
            P, Q = (pos, q) if x is None else ((pos if y > 0 else pos * [1, -1, 1]) + [x, y, .34], q if y > 0 else q[:, ::-1]); k = sum(len(v) for v in vs); vs.append(np.stack([-P[:, 1], P[:, 0], P[:, 2]], 1)); fs.append(Q + k); ix += [ms.index(m)] * len(Q)
    v, f = np.concatenate(vs), np.concatenate(fs); d = bpy.data.meshes.new('claycar'); d.from_pydata(v.tolist(), [], f.tolist()); d.update(); [d.materials.append(m) for m in ms]; d.polygons.foreach_set('material_index', ix); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); return d          # its nose points at +Y
def cell_mesh(m):
    """The floor round one hatch."""
    inn = round_outline(W_, L_, R_, 12); n = len(inn); out = []
    for x, y in inn: k = max(abs(x) / (DX / 2), abs(y) / (DY / 2)); out.append((x / k, y / k))
    for cx, cy in ((DX / 2, DY / 2), (-DX / 2, DY / 2), (-DX / 2, -DY / 2), (DX / 2, -DY / 2)): j = min(range(n), key=lambda i: math.dist(out[i], (cx, cy))); out[j] = (cx, cy)
    v = [(x, y, 0) for x, y in inn] + [(x, y, 0) for x, y in out] + [(x, y, -.10) for x, y in inn]; f = [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [(2 * n + i, i, (i + 1) % n, 2 * n + (i + 1) % n) for i in range(n)]; d = bpy.data.meshes.new('cell'); d.from_pydata(v, [], f); d.update(); d.materials.append(m); return d
def flap_mesh(side, m, gap=.022, thick=.09):
    """One half of a hatch, whose hinge is its outer edge."""
    o = [(x, y) for x, y in round_outline(W_ - 2 * gap, L_ - 2 * gap, R_ - gap, 10)]; o = [(max(x, gap / 2), y) if side > 0 else (min(x, -gap / 2), y) for x, y in o]; q = []
    for p in o:
        if not q or math.dist(p, q[-1]) > 1e-5: q.append(p)
    if math.dist(q[0], q[-1]) < 1e-5: q.pop()
    n = len(q); hx = side * W_ / 2; v = [(x - hx, y, 0) for x, y in q] + [(x - hx, y, -thick) for x, y in q]; f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]; d = bpy.data.meshes.new('flap'); d.from_pydata(v, [], f); d.update(); d.materials.append(m); return d
def pit_mesh(m, deep=16):
    o = round_outline(W_ + .06, L_ + .06, R_, 8); n = len(o); v = [(x, y, -.05) for x, y in o] + [(x, y, -deep) for x, y in o]; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]; d = bpy.data.meshes.new('pit'); d.from_pydata(v, [], f); d.update(); d.materials.append(m)
    return d
def foggy(name, colour, rough, near=46, far=78):
    """The floor, which goes over into the light far away."""
    m = mat(name, colour, rough, new=True); t = m.node_tree; N, K = t.nodes, t.links; cam = N.new('ShaderNodeCameraData'); r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value = near; r.inputs[2].default_value = far; K.new(cam.outputs['View Distance'], r.inputs[0]); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin('#f8f3ea'), 1); mx = N.new('ShaderNodeMixShader'); K.new(r.outputs[0], mx.inputs[0]); K.new(N['Principled BSDF'].outputs[0], mx.inputs[1]); K.new(e.outputs[0], mx.inputs[2]); K.new(mx.outputs[0], N['Material Output'].inputs[0]); return m
# ---- when each car falls: first one by one, then all at once, and at last the four round the blue one
def falls():
    odd = [(i, j) for i in COLS for j in ROWS if (i + j) % 2]; near = [(-1, 0), (1, 0), (0, 1), (0, -1)]; first = [(1, 2), (-2, 1), (2, -1), (-1, -2), (-1, 2)]; rest = [c for c in odd if c not in near and c not in first]; rnd = random.Random(5); d = {}
    for c, f in zip(first, (10, 42, 58, 74, 82)): d[c] = f
    rest.sort(key=lambda c: -math.hypot(c[0] * DX, c[1] * DY) + rnd.uniform(-5, 5))
    for k, c in enumerate(rest): d[c] = 92 + 44 * (k / max(1, len(rest) - 1)) ** .85
    for c, f in zip(near, (144, 152, 160, 168)): d[c] = f
    return d
def build():
    floor, flapm, pit = foggy('floor', '#f7f3eb', .8), foggy('flap', '#f7f3eb', .8), mat('pit', '#12264a', .8); t_ = pit.node_tree; g_ = t_.nodes.new('ShaderNodeNewGeometry'); i_ = t_.nodes.new('ShaderNodeMath'); i_.operation = 'SUBTRACT'; i_.inputs[0].default_value = 1; t_.links.new(g_.outputs['Backfacing'], i_.inputs[1]); t_.links.new(i_.outputs[0], t_.nodes['Principled BSDF'].inputs['Alpha']); cm, pm, fl_, fr_ = cell_mesh(floor), pit_mesh(pit), flap_mesh(-1, flapm), flap_mesh(1, flapm); cars = joined('#f4f4f0', True); whole = bpy.data.meshes.new('whole'); whole.from_pydata([(-DX / 2, -DY / 2, 0), (DX / 2, -DY / 2, 0), (DX / 2, DY / 2, 0), (-DX / 2, DY / 2, 0)], [], [(0, 1, 2, 3)]); whole.materials.append(floor); far = bpy.data.meshes.new('far'); X0, X1, Y0, Y1 = (COLS[0] - 3.5) * DX + .1, (COLS[-1] + 3.5) * DX - .1, (ROWS[0] - 2.5) * DY + .1, (ROWS[-1] + 8.5) * DY - .1; far.from_pydata([(x, y, -.02) for y in (-400, Y0, Y1, 400) for x in (-400, X0, X1, 400)], [], [(4 * r + q, 4 * r + q + 1, 4 * r + q + 5, 4 * r + q + 4) for r in range(3) for q in range(3) if (r, q) != (1, 1)]); far.materials.append(mat('farlight', '#000000', 1., glow='#f8f3ea', power=1.)); F_ = falls(); rnd = random.Random(2)
    def put(d, name, at=(0, 0, 0), parent=None): o = bpy.data.objects.new(name, d); coll('set').objects.link(o); o.location = at; o.parent = parent; return o
    for i in range(COLS[0] - 3, COLS[-1] + 4):
        for j in range(ROWS[0] - 2, ROWS[-1] + 9):
            x, y = i * DX, j * DY; has = i in COLS and j in ROWS
            if not has: put(whole, 'cell', (x, y, 0)); continue
            put(cm, 'cell', (x, y, 0))
            if (i, j) == (0, 0): continue
            f = F_.get((i, j)) if has else None
            if has or True:
                if f is not None: bake(put(pm, 'pit', (x, y, 0)), 'hide_render', FR, (fl >= 250).astype(float), kind='CONSTANT')
                for s, d in ((-1, fl_), (1, fr_)):
                    o = put(d, 'flap', (x + s * W_ / 2, y, 0))
                    if f is not None:
                        q = spring((fl - f) / 60., 2.5, .30) * (1 - spring((fl - SHUT - (abs(i) + abs(j)) * .8) / 60., 2.4, .5)); a = s * math.radians(96) * q; bake(o, 'rotation_euler', FR, a, 1)
            if not has: continue
            c = put(cars, 'clay', (x, y, 0)); c.rotation_euler = (0, 0, math.radians(rnd.uniform(-1.2, 1.2)))
            if f is None:       # it has passed, and drives on; those behind the blue one back away
                sgn = -1 if (i == 0 and j < 0) else 1; t = np.maximum(fl - GO - rnd.uniform(0, 9), 0) / 60.; bake(c, 'location', FR, np.stack([0 * t + x, y + sgn * .5 * 46 * t ** 2, 0 * t], 1)); bake(c, 'hide_render', FR, (.5 * 46 * t ** 2 > 90).astype(float), kind='CONSTANT')
            if f is not None:
                t = np.maximum(fl - f - 1.5, 0) / 60.; z = -.5 * 30 * t ** 2; th = np.minimum(1.25, 4.6 * t ** 1.7); r = rnd.uniform(-.5, .5) * np.minimum(t * 2, 1); bake(c, 'location', FR, np.stack([0 * t + x, y - .2 * th, z], 1)); bake(c, 'rotation_euler', FR, np.stack([-th, r, 0 * t], 1)); bake(c, 'hide_render', FR, (z < -15).astype(float), kind='CONSTANT')
    o = put(far, 'far'); bake(o, 'hide_render', FR, (fl > 215).astype(float), kind='CONSTANT'); phone(put, fl_, fr_); return F_
def phone(put, fl_, fr_):
    """The hatch of the blue car: its seam grows into the edge of a phone, and its lid melts into the sky of the app.
    The words closed, open and clear draw one state of it only, for mjuk.py, which lets one go over softly into the next: the lid as it was, the lit screen with the shadow of the car, and the screen without shadow and clock."""
    state = next((w for w in ('closed', 'open', 'clear') if w in sys.argv), ''); gone, there = np.ones(len(FR)), np.zeros(len(FR)); kept = lambda usual, **own: own.get(state, usual)
    lid = foggy('lid', '#f7f3eb', .8); t = lid.node_tree; N, K = t.nodes, t.links; out = N['Material Output']; last = out.inputs[0].links[0].from_socket; v = N.new('ShaderNodeValue'); v.name = v.label = 'head'; mx = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); K.new(v.outputs[0], mx.inputs[0]); K.new(last, mx.inputs[2]); K.new(tr.outputs[0], mx.inputs[1]); K.new(mx.outputs[0], out.inputs[0]); from bok import bake_value; bake_value(lid, FR, kept(1 - ease((fl - LIT) / 16.), closed=gone))
    for s, d in ((-1, fl_), (1, fr_)): d = d.copy(); d.materials.clear(); d.materials.append(lid); o = put(d, 'lid', (s * W_ / 2, 0, 0)); bake(o, 'hide_render', FR, kept((fl > LIT + 17).astype(float), closed=there, open=gone, clear=gone), kind='CONSTANT')
    glass = mat('bezel', '#0a0d13', .18, coat=1.); steel = mat('frame', '#b9c0c8', .28, .9); g = empty('phone')
    def ring(w0, l0, r0, w1, l1, r1, z0, z1, m):
        a, b = round_outline(w0, l0, r0, 14), round_outline(w1, l1, r1, 14); n = len(a); v = [(x, y, z1) for x, y in a] + [(x, y, z1) for x, y in b] + [(x, y, z0) for x, y in a] + [(x, y, z0) for x, y in b]; f = [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [(n + i, 3 * n + i, 3 * n + (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(2 * n + i, i, (i + 1) % n, 2 * n + (i + 1) % n) for i in range(n)]; o = mesh('ring', v, f, m, parent=g); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .6; return o
    ring(W_ - 2 * SCR, L_ - 2 * SCR, R_ - SCR, W_ + .02, L_ + .02, R_ + .01, -.25, .030, glass); ring(W_ + .02, L_ + .02, R_ + .01, W_ + .12, L_ + .12, R_ + .06, -.25, .045, steel); cam = lathe([(0, .001), (.066, .001), (.07, -.01), (.07, -.05)], glass, 40, g); cam.location = (0, L_ / 2 - SCR - .17, .026); q = kept(spring((fl - LIT + 4) / 60., 2.6, .42), open=gone, clear=gone); bake(g, 'location', FR, np.stack([0 * q, 0 * q, -.30 * (1 - q)], 1)); bake(g, 'hide_render', FR, (fl < LIT - 5).astype(float), kind='CONSTANT')
    for o in list(g.children): bake(o, 'hide_render', FR, kept((fl < LIT - 5).astype(float), closed=gone), kind='CONSTANT')
    ink = mat('ui', '#16263c', .6); clock_ = text('09:41', .25, ink, (-W_ / 2 + .62, L_ / 2 - .27, .004), LEX, .001, .0, (0, 0, 0), parent=g); bar = plate(.95, .05, .004, .025, ink, at=(0, -L_ / 2 + .20, .004), parent=g, lay=True, bev=.001, name='bar')
    for o in (clock_, bar): bake(o, 'hide_render', FR, kept(((fl < LIT + 8) | (fl > FALL)).astype(float), closed=gone, open=there, clear=gone), kind='CONSTANT')
    # the shadow of the car on the lit screen, until it falls through
    o = plate(W_ - .17, L_ - .17, .01, R_ - .085, mat('catch', '#ffffff', 1.), at=(0, 0, .0), lay=True, name='catch'); o.is_shadow_catcher = True; bake(o, 'hide_render', FR, kept(((fl < LIT) | (fl >= FALL)).astype(float), closed=gone, open=there, clear=gone), kind='CONSTANT')
END = {}
def blue():
    """The blue car. At the last picture it lies before the eye just as it does in the first one of the signpost."""
    D = np.load(FILM + 'bygg/tid.npz'); P, T, U, S = D['P'], D['T'], D['U'], D['S']; k0 = np.load(FILM + 'bygg/kam.npz'); s0 = D['sf'][0]; on_ = lambda A_: np.array([np.interp(s0, S, A_[:, j]) for j in range(3)]); t_, u_ = on_(T), on_(U); u_ = u_ - t_ * (t_ * u_).sum(); u_ /= np.linalg.norm(u_); l_ = np.cross(u_, t_); R_end = np.stack([l_, -t_, u_], 1); turn = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]]); c0 = on_(P) - l_ * 1.32 + u_ * .01; END.update(c0=c0, E=turn @ (k0['E'][0] - c0), A=turn @ (k0['A'][0] - c0), W=float(k0['V'][0])); q1 = Matrix((turn @ R_end).tolist()).to_quaternion(); q0 = Euler((0, 0, math.pi)).to_quaternion()
    e, body, wheels = car('du', '#2f93ea', lamps=3.); t = np.maximum(fl - FALL, 0) / 60.; z = -.5 * 27 * t ** 2; k = ease((fl - FALL + 4) / 62.); q = np.array([q0.slerp(q1, float(a))[:] for a in k]); e.rotation_mode = 'QUATERNION'; [q.__setitem__(i, -q[i]) for i in range(1, len(q)) if (q[i] * q[i - 1]).sum() < 0]; bake(e, 'rotation_quaternion', FR, q); bake(e, 'location', FR, np.stack([0 * z, 0 * z, z + .012], 1))
    # it is afraid: a shake for every fall near it
    j = np.zeros(len(FR))
    for f, a in ((144, .5), (152, .6), (160, .8), (168, 1.)): d = np.maximum(fl - f - 3, 0) / 60.; j += a * np.exp(-d * 8) * np.sin(d * 2 * math.pi * 6.5) * (fl > f + 3)
    bake(body, 'location', FR, np.stack([0 * j, 0 * j, j * .035], 1)); bake(body, 'rotation_euler', FR, np.stack([j * .012, j * .022, 0 * j], 1)); return z
def look(E, A, UP):
    """The turn of an eye at E that looks at A with UP upwards."""
    f = A - E; f /= np.linalg.norm(f, axis=1)[:, None]; r = np.cross(f, UP); r /= np.linalg.norm(r, axis=1)[:, None]; u = np.cross(r, f); return quats(np.stack([r, u, -f], 2))
def view(z):
    from scipy_free import smooth, pchip
    K = [(0, (-7.0, -24.0, 27.5), (-.6, 5.0, 0), 37), (70, (-4.0, -23.0, 25.5), (-.2, 5.0, 0), 37), (150, (-.6, -19.5, 22.0), (0, 4.4, 0), 37), (205, (0, -13.5, 20.8), (0, 2.6, 0), 37), (250, (0, -1.8, 21.0), (0, .9, 0), 37), (300, (0, .45, 20.2), (0, .8, 0), 37), (384, (0, .75, 18.0), (0, .8, 0), 37)]; f = np.array([k[0] for k in K], float); g = lambda n: np.stack([pchip(f, np.array([k[n][j] for k in K], float), fl) for j in range(3)], 1); E, A, W = g(1), g(2), pchip(f, np.array([k[3] for k in K], float), fl)
    E, A = smooth(E, 9), smooth(A, 9); d = ease((fl - FALL - 6) / 62.)[:, None]; c = np.stack([0 * z, 0 * z, z], 1); rel = E * (1 - d) + END['E'][None] * d; E = np.where((fl >= FALL)[:, None], np.stack([rel[:, 0], rel[:, 1], rel[:, 2] + z * ease((fl - FALL) / 40.)], 1), E); A = np.where((fl >= FALL)[:, None], A * (1 - d) + (c + END['A'][None]) * d, A); W = W * (1 - d[:, 0]) + END['W'] * d[:, 0]; o = eye((0, -1, 9), (0, 0, 0)); o.rotation_mode = 'QUATERNION'; bake(o, 'location', FR, E); bake(o, 'rotation_quaternion', FR, look(E, A, np.array([0, 1., .0])[None] * np.ones((len(FR), 1)) + np.array([0, 0, .02]))); bake(o.data, 'lens', FR, 18 / np.tan(np.radians(W / 2))); import stolpe; d_ = o.data.dof; d_.use_dof = 'dof' in sys.argv; d_.aperture_fstop = stolpe.STOP; bake(o.data, 'dof.focus_distance', FR, np.linalg.norm(E - np.stack([0 * z, 0 * z, z + .8], 1), axis=1)); return E, A, W
if __name__ == '__main__':
    A_ = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); fresh(); F_ = build(); z = blue(); E, A, W = view(z); light(.75, 2.6, at=(.75, -.55, 1.0), turn=30); json.dump({'falls': sorted((round(v, 1), *k) for k, v in F_.items())}, open(FILM + 'bygg/fall.json', 'w')); np.savez(FILM + 'bygg/rad.npz', E=E, A=A, W=W, fr=FR)
    # from the picture in which the screen lights up there are two layers: the square with its phone, and what lies under it, with the car
    mine = [o for o in bpy.data.objects if o.name.startswith('du') or (o.parent and (o.parent.name.startswith('du') or (o.parent.parent and o.parent.parent.name.startswith('du'))))]
    if 'around' in A_:
        for o in mine:
            if o.type == 'MESH': bake(o, 'hide_render', FR, (fl >= (FALL + 20 if 'clear' in A_ else FALL)).astype(float), kind='CONSTANT')
    if 'under' in A_:
        for o in list(bpy.data.collections['set'].objects):
            if o not in mine: bpy.data.objects.remove(o)
        for o in mine:
            if o.type == 'MESH': bake(o, 'hide_render', FR, (fl < FALL).astype(float), kind='CONSTANT')
        import stolpe; k0 = np.load(FILM + 'bygg/kam.npz'); g = empty('below'); g.matrix_world = Matrix.Translation((0, 0, float(z[452]) + .012)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Translation([-float(q) for q in END['c0']]); before = set(bpy.data.objects); stolpe.signpost(); stolpe.clouds()
        for o in set(bpy.data.objects) - before:
            if o.parent is None: o.parent = g
    from rita import draw; print('built', round(time.time() - t0, 1)); draw(A_)

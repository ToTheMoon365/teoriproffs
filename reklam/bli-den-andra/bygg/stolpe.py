# The signpost of Home as a world: stolpe.py <mode> … builds it, and draws pictures of it
#   blender -b -P stolpe.py -- sheet <from> <to> <step> <scale> <samples> <out-folder> [rough]
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from verktyg import *; from vag import *; import vag, time
B = FILM + 'bygg/'; D_ = np.load(B + 'tid.npz'); K_ = np.load(B + 'kam.npz'); M_ = json.load(open(B + 'tid.json'))
P, T, L, U, S, FR, SF, V = (D_[k] for k in ('P', 'T', 'L', 'U', 'S', 'fr', 'sf', 'v')); LANE = 1.32; DROP = 12.; Zs = [-DROP * i for i in range(6)]; WAY = [1, -1, 1, -1, 1, -1]; F = [640 + 256 * i for i in range(6)]; LAND = 512; TILT = math.radians(12)
at = lambda A, s_: np.stack([np.interp(s_, S, A[:, j]) for j in range(3)], -1)
C = lambda i: Vector((24. * WAY[i], -7., Zs[i] - 5.2))
def drive(name='du', paint='#2f93ea'):
    """The car on the right lane of its road, with its weight in the springs."""
    e, body, wheels = car(name, paint, lamps=3.); s_ = SF
    # it stands on its two axles, which keeps the wheels on the road over a hill and in the fold of the book
    from bok import rise
    on = P.copy(); q = (S > M_['seams'][0]) & (S < M_['seams'][1]); d = on[q] - np.array(C(0)); nrm = np.array([0, -math.sin(TILT), math.cos(TILT)]); on[q] += nrm[None] * (rise(d[:, 0] / 10.6) - d @ nrm)[:, None]
    f_, b_ = (at(on, s_ + a) - at(L, s_ + a) * LANE for a in (1.35, -1.35)); p, t, u = (f_ + b_) / 2, f_ - b_, at(U, s_ + 1.35) + at(U, s_ - 1.35); t /= np.linalg.norm(t, axis=1)[:, None]; u -= t * (t * u).sum(1)[:, None]; u /= np.linalg.norm(u, axis=1)[:, None]
    # while it falls there is no road under its axles, and it lies as the line does, as the scene before this one leaves it
    w_ = ease((FR - 462) / 44.)[:, None]; t = at(T, s_) * (1 - w_) + t * w_; u = at(U, s_) * (1 - w_) + u * w_; t /= np.linalg.norm(t, axis=1)[:, None]; u -= t * (t * u).sum(1)[:, None]; u /= np.linalg.norm(u, axis=1)[:, None]
    l = np.cross(u, t); R = np.stack([l, -t, u], 2); q0 = Matrix(R[0].tolist()).to_quaternion()
    for j in range(48): R[j] = np.array(q0.slerp(Matrix(R[j].tolist()).to_quaternion(), float(ease(j / 48.))).to_matrix())          # it hangs still for a moment, and turns softly down towards the road
    p = (at(P, s_) - R[:, :, 0] * LANE) * (1 - w_) + p * w_ + R[:, :, 2] * .012
    bake(e, 'location', FR, p); e.rotation_mode = 'QUATERNION'; bake(e, 'rotation_quaternion', FR, quats(R)); G = np.gradient(T, S, axis=0); k = (at(G, s_) * l).sum(1)
    from_ = np.arange(len(FR)); a = np.gradient(V) * 60; lat = k * V ** 2
    def sway(x, f=1.9, d=.38):
        y, w, out = 0., 0., []; w0 = 2 * math.pi * f
        for q in x: w += (w0 * w0 * (q - y) - 2 * d * w0 * w) / 60; y += w / 60; out.append(y)
        return np.array(out)
    hit = np.where(FR >= LAND, 1, 0) * np.exp(-np.maximum(FR - LAND, 0) / 7.); dip = sway(-hit * .42, 2.4, .30); pitch = sway(np.clip(-a * .0011, -.045, .045)); roll = sway(np.clip(lat * .0016, -.07, .07))
    bake(body, 'location', FR, np.stack([0 * dip, 0 * dip, np.clip(dip, -.13, .09)], 1)); bake(body, 'rotation_euler', FR, np.stack([pitch, roll, 0 * roll], 1))
    for w_ in wheels: bake(w_, 'rotation_euler', FR, np.stack([-s_ / .34, 0 * s_, 0 * s_], 1))
    st = np.clip(np.arctan(2.7 * k) * 1.5, -.5, .5)
    for j in (0, 1): bake(wheels[j].parent, 'rotation_euler', FR, np.stack([0 * st, 0 * st, st], 1))
    return e, body, wheels
HOME = json.load(open(B + 'hem-lage.json')); LOCK = [2384, 2368, 2352, 2336, 2320, 2304]         # when each sign falls into its place
def falling(b, n=18):
    """0 before, 1 from the picture b, as a thing that falls; and the small shake after it has landed."""
    t = np.clip((FR - (b - n)) / n, 0, 1) ** 2.1; q = np.maximum(FR - b, 0) / 60.; return t, np.exp(-q * 9) * np.sin(q * 2 * math.pi * 4.2) * (FR >= b)
def signpost():
    post = mat('post', '#d5dbe0', .28, .75); p = empty('post'); o = tube([(0, 1.05, 7.5), (0, 1.05, -128)], .74, post, 24, name='post', parent=p); cap = lathe([(0, .5), (.45, .42), (.74, .12), (.80, 0), (.80, -.35), (.74, -.35)], post, 64, p); cap.location = (0, 1.05, 7.5); out = []
    nt = post.node_tree; N, K = nt.nodes, nt.links; geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Position'], sep.inputs[0]); foot = N.new('ShaderNodeValue'); foot.name = foot.label = 'foot'; m1 = N.new('ShaderNodeMath'); m1.operation = 'SUBTRACT'; K.new(sep.outputs[2], m1.inputs[0]); K.new(foot.outputs[0], m1.inputs[1]); m2 = N.new('ShaderNodeMapRange'); m2.interpolation_type = 'SMOOTHSTEP'; m2.inputs[1].default_value = 0; far = N.new('ShaderNodeValue'); far.name = far.label = 'far'; K.new(far.outputs[0], m2.inputs[2]); K.new(m1.outputs[0], m2.inputs[0]); K.new(m2.outputs[0], N['Principled BSDF'].inputs['Alpha']); from bok import bake_value; low = ease((FR - 2290) / 110.); bake_value(post, FR, -122 + (122 - 66.2) * low, 'foot'); bake_value(post, FR, 62 - (62 - 6.2) * low, 'far')        # far below it melts away in the light
    t, sh = falling(2400, 20); bake(p, 'location', FR, np.stack([0 * t, 0 * t, (HOME['top'] - .5 - 7.5) * t - sh * .5], 1))
    for i, (w, way, key, left) in enumerate(WORDS):
        a = empty(f'arm{i}', (0, 1.05, Zs[i])); h = empty(f'hold{i}', parent=a); b = board(i, h); z, yaw, xo, pitch, roll, size = HOME['signs'][i]; t, sh = falling(LOCK[i]); y0 = math.radians((-7, 7, -6, 8, -6, 6)[i]); x0 = (left + LONG[i] / 2) * H; spin = -way * 2 * math.pi
        bake(a, 'location', FR, np.stack([0 * t, 0 * t + 1.05, Zs[i] + (z - Zs[i]) * t + np.abs(sh) * (1.1 if i < 5 else .3)], 1)); e = np.clip((FR - (LOCK[i] - 30)) / 30., 0, 1); e = e ** 1.7; bake(a, 'rotation_euler', FR, np.stack([0 * t, 0 * t, y0 + (yaw + spin - y0) * e + sh * .16 * way], 1)); k = ease((FR - (LOCK[i] - 26)) / 26.)
        bake(h, 'location', FR, np.stack([x0 + (xo - x0) * k, 0 * k - 1.15, 0 * k], 1)); bake(h, 'rotation_euler', FR, np.stack([pitch * k, roll * k, 0 * k], 1)); bake(h, 'scale', FR, np.stack([1 + (size - 1) * k] * 3, 1)); out.append(a)
        ic = bpy.data.objects[f'icon{i}']; q = np.maximum(FR - LOCK[i], 0) / 60.; g = 1 + (FR >= LOCK[i]) * .42 * np.exp(-q * 7.) * np.cos(q * 2 * math.pi * 3.0); shrink = 1 - ease((FR - (LOCK[i] - 44)) / 12.) * (FR < LOCK[i]); g = np.maximum(.0001, g * shrink); bake(ic, 'scale', FR, np.stack([g] * 3, 1))
    return out
def go_home(g, i, start, turn0=(math.radians(12), 0, 0), big=1., near=10., away=(0, 0)):
    """The world of a door flies into the small square of its sign, and is its picture from then on."""
    z, yaw, xo, pitch, roll, size = HOME['signs'][i]; w, way = LONG[i] * H, WORDS[i][1]; sq = .755 * H; cx = (-w / 2 + .19 * H + sq / 2) * way
    L = Matrix.Translation((0, 1.05, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Translation((xo, -1.15, 0)) @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Scale(size, 4); end = np.array((L @ Vector((cx, -.45, 0)))[:]); p0 = np.array(start[:])[None] * np.ones((len(FR), 3)); k0 = ease((FR - 2140) / 70.); p0[:, 0] *= 1 - .08 * k0; p0[:, 1] += 7. * k0; big = big * (1 + .02 * k0); b = LOCK[i]; t = np.clip((FR - (b - 46)) / 46., 0, 1); e = t * t * (3 - 2 * t) * .35 + t ** 2.4 * .65; arc = np.sin(math.pi * np.clip(t, 0, 1) ** 1.3)
    p = p0 * (1 - e)[:, None] + end[None] * e[:, None]; p[:, 1] -= near * arc; p[:, 2] += 3.5 * arc; s = np.exp(np.log(big) * (1 - e) + np.log(.085) * e); s = np.where((FR >= b) | ((FR >= away[0]) & (FR < away[1])), .0001, s); bake(g, 'location', FR, p); bake(g, 'scale', FR, np.stack([s] * 3, 1)); return e
def road():
    vag.WIDE = 5.4; m, head, tail = paint(); r = ribbon(P - U * (D_['near'] * .012)[:, None], L, U, S, m, wide=5.4); nt = m.node_tree; a_, b_ = M_['turn']
    # when the car has left it, the last of the road rises and faces the eye, as the button does
    rise_ = (math.pi / 2 - TILT) * ease((FR - 2258) / 84.); q0 = at(P, np.array([sum(M_['button']) / 2]))[0]; bake(r, 'location', FR, np.stack([0 * rise_, q0[1] - (q0[1] * np.cos(rise_) - q0[2] * np.sin(rise_)), q0[2] - (q0[1] * np.sin(rise_) + q0[2] * np.cos(rise_))], 1)); bake(r, 'rotation_euler', FR, np.stack([rise_, 0 * rise_, 0 * rise_], 1))
    # inside a world the road is the one of that world: how far each point lies outside its edge
    k = len(r.data.vertices) // len(P); v = np.empty(len(r.data.vertices) * 3); r.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); s_ = np.repeat(S, k); out = np.full(len(v), 9.); se = M_['seams']; ey = np.array([0, math.cos(TILT), math.sin(TILT)])
    for i, (a, b), far in ((0, se[0:2], lambda x, y: np.abs(x) - 10.6), (4, se[2:4], lambda x, y: np.hypot(x, y) - 12.6), (5, se[4:6], lambda x, y: np.abs(x) - 11.)): q = (s_ > a - 9) & (s_ < b + 9); d = v[q] - np.array(C(i)); out[q] = far(d[:, 0], d @ ey) + .03
    out += .55 * np.tile([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0], len(P))         # its sides and its bottom go on a little inside the edge, where nobody sees them
    r.data.attributes['out'].data.foreach_set('value', out.astype('f4')); bake(r, 'hide_render', FR, (FR < LAND - 12).astype(float), kind='CONSTANT')
    lead = 13 + 6 * np.clip((V - 10) / 25, 0, 1); h = SF + lead; h = np.where(FR < LAND + 10, np.interp(FR, [LAND - 9, LAND + 10], [S.searchsorted(0) * 0 + np.interp(LAND - 9, FR, SF) - 1, np.interp(LAND + 10, FR, SF) + lead[FR.searchsorted(LAND + 10)]]), h); h[FR < LAND - 9] = -50
    lag = 46 - 16 * ease((FR - (F[3] + 72)) / 50.) * (1 - ease((FR - (F[3] + 232)) / 90.)); tl = SF - lag; tl = np.maximum(tl, np.interp(LAND - 7, FR, SF) - 3.)
    b0, b1 = M_['button']; e = ease((FR - 2284) / 100.); h = np.where(FR < 2284, h, np.minimum(h, S[-1]) * (1 - e) + b1 * e); tl = np.where(FR < 2284, tl, np.interp(2284, FR, SF - 46) * (1 - e) + b0 * e) if False else np.where(FR < 2240, tl, (np.interp(2240, FR, SF) - 46) * (1 - ease((FR - 2240) / 140.)) + b0 * ease((FR - 2240) / 140.)); plain = ease((FR - 2380) / 24.); rim = 1 - np.clip((h - (a_ + 37.5)) / 1.5, 0, 1) * np.clip((b_ + 1.5 - h) / 3., 0, 1)        # on the dial it lies on itself, and no edge shows where it does
    for node, val in (('head', h), ('tail', tl), ('plain', plain), ('rim', rim), ('rim2', 1 - np.clip((tl - (a_ - 1.8)) / 1.8, 0, 1) * np.clip((a_ + 15. - tl) / 3., 0, 1))):
        nt.animation_data_create() if not nt.animation_data else None
        if not nt.animation_data.action: nt.animation_data.action = bpy.data.actions.new('road')
        c = nt.animation_data.action.fcurve_ensure_for_datablock(nt, f'nodes["{node}"].outputs[0].default_value'); c.keyframe_points.add(len(FR)); co = np.empty(len(FR) * 2, 'f4'); co[::2] = FR; co[1::2] = val; c.keyframe_points.foreach_set('co', co); c.keyframe_points.foreach_set('interpolation', [1] * len(FR)); c.update()
    return m
STOP = float(next((a[1:] for a in sys.argv if a.startswith("f") and a[1:].replace(".", "").isdigit()), .3))
def depth(o, far):
    """What the eye has in focus is the car; the rest is a little soft, as in a picture of a small model. At the end everything is sharp."""
    d = o.data.dof; d.use_dof = 'dof' in sys.argv
    if not d.use_dof: return
    k = ease((FR - 2140.) / 40.); bake(o.data, 'dof.focus_distance', FR, far * (1 - k) + 86. * k); bake(o.data, 'dof.aperture_fstop', FR, np.exp(np.log(STOP) * (1 - k) + np.log(64.) * k))
def view():
    o = eye((0, -30, 0), (0, 0, 0)); E, A, W = K_['E'], K_['A'], K_['V']; fw = A - E; fw /= np.linalg.norm(fw, axis=1)[:, None]; r_ = np.cross(fw, K_['UP']); r_ /= np.linalg.norm(r_, axis=1)[:, None]; q = quats(np.stack([r_, np.cross(r_, fw), -fw], 2))
    for i in range(1, len(q)):
        if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
    o.rotation_mode = 'QUATERNION'; bake(o, 'location', FR, E); bake(o, 'rotation_quaternion', FR, q); bake(o.data, 'lens', FR, 18 / np.tan(np.radians(W / 2))); depth(o, np.linalg.norm(at(P, SF) - E, axis=1) if False else K_['focus']); return o
def clouds():
    """Soft clouds that the car falls past."""
    from korsning import puff
    m = mat('cloud', '#ffffff', .95, glow='#ffffff', power=.22); rnd = random.Random(8)
    for k, (x, y, z, r) in enumerate(((-38, -4, 30, 3.0), (-19, -16, 24, 2.6), (-36, -17, 13, 2.8), (-17, 2, 12, 2.4), (-44, 6, 2, 4.2), (-31, -2, -6, 2.6), (-14, -22, 2, 3.0), (-41, -14, -14, 3.6), (-24, 8, -16, 4.0), (-47, 2, 18, 3.4), (-9, -8, 31, 3.2), (-27, 9, 20, 3.0))):
        e = empty(f'cloud{k}', (x, y, z)); g = np.maximum(.0001, 1 - ease((FR - 532 - k * 2) / 40.)); bake(e, 'scale', FR, np.stack([g, g, g * .62], 1))
        for j in range(6): a = rnd.uniform(0, 6.28); d = 0 if j == 0 else r * rnd.uniform(.55, .95); puff((math.cos(a) * d * 1.25, math.sin(a) * d * .8, rnd.uniform(-.25, .2) * r), r * (1 if j == 0 else rnd.uniform(.45, .75)), m, 300 + k * 7 + j, e, 1., .05)
def tilted(i, name): return empty(name, C(i), (12, 0, 0))
def rough():
    for i, c in enumerate(('#dcebb0', '#f5df9a', '#bfe6ea', '#dccdf6', '#fbcdbb', '#c5dbf6')):
        g = tilted(i, f'rough{i}'); m = mat(f'r{i}', c, .6)
        if i == 1: plate(21, 46, .4, .4, m, at=(0, 9, 0), parent=g)
        elif i == 2: plate(20, 13, .6, 1., m, parent=g, lay=True); plate(8.5, 12, .4, .8, mat('card', '#ffffff', .5), at=(3, 0, 6.3), turn=(0, 0, -90), parent=g)
        elif i == 3: lathe([(0, 0), (8.4, 0), (9.4, .5), (9.4, -1), (0, -1)], m, 96, g); 
        elif i == 4: lathe([(0, 0), (10, 0), (9.4, -1.6), (6, -3), (0, -3.4)], m, 96, g)
        else: plate(20, 15, .6, 1., m, parent=g, lay=True)
def worlds(which=range(6)):
    """The places that the signs lead to."""
    cx = lambda i: at(P, SF)[:, 0] - C(i).x                    # where the car is across a door's place
    if 0 in which:
        from bok import book, popup
        g = tilted(0, 'bok'); book(g, F[0], FR, cx(0)); popup(g, F[0] + 76, FR, F[0] + 142); go_home(g, 0, C(0), away=(1010, 2120))
    if 1 in which:
        from skyltvagg import wall
        r = wall(F[1], FR, at(P, SF)[:, 0], C(1)); small = .62; q0 = np.array(r.location); i0 = FR < 1500; fc = r.animation_data.action; go_home(r, 1, (C(1).x - 1, C(1).y + 7, C(1).z + .2), big=small)
        for path, val in (('location', np.array((C(1).x + 1.0, C(1).y + 11.5, C(1).z + .1))), ('scale', np.ones(3))):
            for j in range(3):
                c = r.animation_data.action.fcurve_ensure_for_datablock(r, path, index=j); co = np.empty(len(FR) * 2, 'f4'); c.keyframe_points.foreach_get('co', co); v = co[1::2].copy(); v[i0] = val[j]; co[1::2] = v; c.keyframe_points.foreach_set('co', co); c.update()
    if 2 in which:
        from port import gate
        g = tilted(2, 'port'); gate(g, F[2], FR); go_home(g, 2, C(2))
    if 3 in which:
        from klocka import clock
        a, b = M_['turn']; g = tilted(3, 'ur'); clock(g, F[3], FR, (SF - a) / (b - a)); go_home(g, 3, C(3))
    if 4 in which:
        from korsning import island, traffic, number
        g = tilted(4, 'o'); island(g); e = traffic(g, '#f2b91f', F[4], FR=FR, pass_at=78, v=14.); number(1, e, F[4] + 50, F[4] + 118, FR, K_['E']); go_home(g, 4, C(4), away=(0, 500)); number(2, bpy.data.objects['du'], F[4] + 64, F[4] + 140, FR, K_['E'])
    if 5 in which:
        from karta import drive_map
        g = tilted(5, 'karta'); drive_map(g, F[5], FR, SF, K_['E']); go_home(g, 5, C(5))
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); fresh(); signpost(); road(); drive(); view(); clouds(); light(.75, 2.6)
    if 'rough' in A: rough()
    worlds([int(a[1:]) for a in A if a.startswith('d') and a[1:].isdigit()] or range(6)) if 'worlds' in A else None
    from rita import draw; print('built', round(time.time() - t0, 1)); draw(A)

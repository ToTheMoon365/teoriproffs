# A crossing without signs, with red cottages and round trees. Small on a page of the book, and large as the island of the simulator. Everything here is made by these lines.
from verktyg import *
def bm_obj(name, bm, m, parent=None, smooth=True, at=(0, 0, 0), turn=0.):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m, smooth, parent); o.location = at; o.rotation_euler = (0, 0, math.radians(turn)); return o
def box(size, at, m, parent=None, r=.03, turn=0., seg=2, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(size) * .49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return bm_obj(name, bm, m, parent, False, at, turn)
def flat(points, z, m, parent=None, name='flat', thick=0.):
    """A flat piece with any outline, lying at the height z."""
    bm = bmesh.new(); vs = [bm.verts.new((x, y, z)) for x, y in points]; f = bm.faces.new(vs); bm.normal_update()
    if f.normal.z < 0: f.normal_flip()
    if thick:
        q = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v, 'co', v.co - Vector((0, 0, thick))) for v in q['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.triangulate(bm, faces=[f_ for f_ in bm.faces if len(f_.verts) > 4]); return bm_obj(name, bm, m, parent, False)
def puff(at, r, m, seed, parent=None, squash=.92, rough=.16):
    """A round crown: a ball with soft bumps."""
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.); ws = [(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(), rnd.uniform(.5, 1.)) for _ in range(26)]
    for v in bm.verts:
        n = v.co.normalized(); k = max(max(0., n.dot(w) - .80) / .20 * a for w, a in ws); v.co = n * (1 + rough * (k ** .7)) * r; v.co.z *= squash
    return bm_obj('puff', bm, m, parent, True, at)
LEAF = ('#5fa83f', '#74b94a', '#4f9a3c')
def leafy(x, y, h, seed, parent=None):
    """A round tree."""
    e = empty('tree', (x, y, 0), parent=parent); bark = mat('bark', '#7a5b43', .9); rnd = random.Random(seed); tube([(0, 0, -.05), (.03 * h, 0, h * .30), (0, .02 * h, h * .56)], .036 * h, bark, 6, e)
    for k, (dx, dy, dz, r) in enumerate(((0, 0, .70, .30), (.17, .06, .58, .20), (-.16, -.04, .60, .21), (.02, -.17, .56, .20), (-.02, .16, .60, .20), (.05, .02, .88, .18))): puff((dx * h, dy * h, dz * h), r * h * rnd.uniform(.94, 1.06), mat(f'leaf{k % 3}', LEAF[k % 3], .75, sheen=.25, bump=(7. / h * 2, .5, .06)), seed * 10 + k, e)
    return e
def fir(x, y, h, seed, parent=None):
    """A spruce in soft layers."""
    e = empty('fir', (x, y, 0), parent=parent); tube([(0, 0, -.05), (0, 0, h * .3)], .035 * h, mat('bark', '#7a5b43', .9), 6, e); rnd = random.Random(seed); n = 5; green = mat(f'fir{seed % 2}', ('#2f6f4a', '#3a7d4f')[seed % 2], .8, sheen=.2, bump=(3., .5, .05))
    for k in range(n):
        z0, z1 = h * (.16 + .155 * k), h * (.16 + .155 * k + .30); r = h * .245 * (1 - k / (n + .35)); seg = 48; vs = [(0, 0, min(z1, h))]; fs = []; ph = rnd.uniform(0, 6)
        for ring, (q, dz) in enumerate(((.35, .62), (.72, .22), (1., -.02), (.86, -.05), (0., .03))):
            for j in range(seg): a = 2 * math.pi * j / seg; w = 1 + (.10 * math.cos(a * 8 + ph) if ring in (1, 2, 3) else 0); vs.append((math.cos(a) * r * q * w, math.sin(a) * r * q * w, z0 + (z1 - z0) * dz + (.03 * h * math.cos(a * 8 + ph) * -.5 if ring in (2, 3) else 0)))
        fs += [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
        for ring in range(4): fs += [(1 + ring * seg + j, 1 + (ring + 1) * seg + j, 1 + (ring + 1) * seg + (j + 1) % seg, 1 + ring * seg + (j + 1) % seg) for j in range(seg)]
        mesh('layer', vs, fs, green, parent=e)
    return e
def cottage(x, y, turn=0., w=5.2, d=3.9, parent=None, colour='#a8382b', h=2.5, seed=1):
    """A red house with white corners, windows with bars, a tiled roof and a chimney. Its door looks towards -Y."""
    e = empty('house', (x, y, 0), (0, 0, turn), parent); wall, trim, roof, pane = mat('wall' + colour, colour, .8), mat('trimw', '#faf8f2', .6), mat('tiles', '#4a4f58', .7), mat('pane', '#2f4154', .12, coat=1.); stone = mat('stone', '#b9b4aa', .9); top = 1.75
    box((w + .12, d + .12, .32), (0, 0, .12), stone, e, .03); box((w, d, h), (0, 0, .25 + h / 2), wall, e, .02)
    for s in (-1, 1): mesh('gable', [(s * w / 2, -d / 2, h + .25), (s * w / 2, d / 2, h + .25), (s * w / 2, 0, h + .25 + top), (s * (w / 2 - .1), -d / 2, h + .25), (s * (w / 2 - .1), d / 2, h + .25), (s * (w / 2 - .1), 0, h + .25 + top)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], wall, smooth=False, parent=e)
    n = int(w / .30)                                                    # the boards of the walls
    bars = []
    for i in range(1, n):
        for s in (-1, 1): bars.append(((.05, .03, h - .05), (-w / 2 + i * w / n, s * (d / 2 + .012), .25 + h / 2)))
    for i in range(1, int(d / .30)):
        for s in (-1, 1): bars.append(((.03, .05, h - .05), (s * (w / 2 + .012), -d / 2 + i * d / int(d / .30), .25 + h / 2)))
    many(bars, mat('wallb' + colour, colour, .8), e)
    many([((.20, .20, h + .02), (sx * w / 2, sy * d / 2, .25 + h / 2)) for sx in (-1, 1) for sy in (-1, 1)], trim, e)
    sl = math.hypot(d / 2 + .38, top * (d / 2 + .38) / (d / 2)); a = math.degrees(math.atan2(top, d / 2))
    for s in (-1, 1):
        r = box((w + .7, sl, .13), (0, s * (d / 4 + .19) , h + .25 + top / 2 - .12), roof, e, .04); r.rotation_euler = (math.radians(-s * a), 0, 0); many([((.07, sl - .06, .07), (-w / 2 - .28 + k * (w + .56) / 15, 0, .09)) for k in range(16)], mat('tilesb', '#575d67', .7), r)
        for sx in (-1, 1): q = box((.10, sl, .20), (sx * (w / 2 + .36), s * (d / 4 + .19), h + .25 + top / 2 - .14), trim, e, .02); q.rotation_euler = (math.radians(-s * a), 0, 0)
    box((.55, .55, 1.1), (w * .22, .35, h + top + .25), mat('brick', '#b9644a', .9), e, .03); box((.68, .68, .12), (w * .22, .35, h + top + .82), stone, e, .03)
    def window(at, face, ww=.95, hh=1.15):
        g = empty('window', at, (0, 0, face), e); box((ww + .2, .08, hh + .2), (0, -.03, 0), trim, g, .02); box((ww, .05, hh), (0, -.065, 0), pane, g, .005); many([((.05, .05, hh), (0, -.085, 0)), ((ww, .05, .05), (0, -.085, hh * .14))], trim, g)
    for xx in (-w * .32, w * .32): window((xx, -d / 2, 1.65), 0); window((xx, d / 2, 1.65), 180)
    for s in (-1, 1): window((s * w / 2, 0, 1.65), 90 * s); window((s * w / 2, 0, h + .85), 90 * s, .62, .72)
    box((1.0, .10, 1.95), (0, -d / 2 - .03, 1.22), trim, e, .02); box((.80, .08, 1.78), (0, -d / 2 - .07, 1.16), mat('door', '#3f6f63', .5, coat=.3), e, .03); box((1.35, .8, .22), (0, -d / 2 - .42, .11), stone, e, .04)
    return e
def many(items, m, parent=None, name='many'):
    """Many plain boxes as one thing: (size, middle) of each."""
    vs, fs = [], []
    for (w, d, h), (x, y, z) in items: k = len(vs); vs += [(x + i * w / 2, y + j * d / 2, z + l * h / 2) for l in (-1, 1) for j in (-1, 1) for i in (-1, 1)]; fs += [[k + q for q in f] for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]
    return mesh(name, vs, fs, m, smooth=False, parent=parent)
def crossing(g, R, hw=2.7, rc=2.9, seed=3, dense=True, edge='round', half=None):
    """The ground with its two roads, whose middle is the middle. `R` is how far it goes; with `half` it is a plate with round corners of that size."""
    grass, tar, white, kerb = mat('grass', '#a9cf6c', .95, sheen=.2, bump=(1.6, .35, .05)), mat('tar', '#5d6673', .82, bump=(30., .15, .01)), mat('line', '#ffffff', .6), mat('kerb', '#d9d5ca', .85)
    def corner(sx, sy):
        """One of the four pieces of land between the arms, from the one road to the other, along the rim."""
        p = [(sx * (hw + rc) - sx * rc * math.cos(t), sy * (hw + rc) - sy * rc * math.sin(t)) for t in np.linspace(math.pi / 2, 0, 13)][::-1]
        p = [(sx * (hw + rc * (1 - math.sin(t))), sy * (hw + rc * (1 - math.cos(t)))) for t in np.linspace(0, math.pi / 2, 13)]
        if half: a, b, r = half; q = [(sx * a, sy * hw)] + [(sx * (a - r + r * math.cos(t)), sy * (b - r + r * math.sin(t))) for t in np.linspace(0, math.pi / 2, 9)] + [(sx * hw, sy * b)]
        else: t0 = math.asin(hw / R); q = [(sx * R * math.cos(t), sy * R * math.sin(t)) for t in np.linspace(t0, math.pi / 2 - t0, 30)]
        return p[::-1] if False else p + q[::-1] if False else p, q
    for sx in (-1, 1):
        for sy in (-1, 1):
            p, q = corner(sx, sy); loop = p + (q if math.dist(p[-1], q[0]) < math.dist(p[-1], q[-1]) else q[::-1]); flat(loop, .16, grass, g, 'land', .30)
            # the kerb along the road
            path = [(q[0] if math.dist(p[0], q[0]) < math.dist(p[0], q[-1]) else q[-1])] + p + [(q[-1] if math.dist(p[0], q[0]) < math.dist(p[0], q[-1]) else q[0])]; n = len(path); vs, fs = [], []
            for i in range(n):
                a, b = Vector(path[max(i - 1, 0)]), Vector(path[min(i + 1, n - 1)]); t = (b - a).normalized(); s = Vector((-t.y, t.x)); s = s if s.dot(Vector((sx, sy))) > 0 else -s; c = Vector(path[i])
                for w_, z in ((-.03, -.02), (-.03, .20), (.02, .225), (.26, .225), (.31, .18), (.31, -.02)): vs.append((*(c + s * w_), z))
            for i in range(n - 1): fs += [(6 * i + j, 6 * i + (j + 1) % 6, 6 * i + 6 + (j + 1) % 6, 6 * i + 6 + j) for j in range(6)]
            fs += [tuple(range(6)), tuple(6 * n - 1 - j for j in range(6))]      # its ends are closed
            bm = bmesh.new(); o = mesh('kerb', vs, fs, kerb, parent=g); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .6
    out = [(R * math.cos(t), R * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 120, endpoint=False)] if not half else round_outline(2 * half[0], 2 * half[1], half[2]); flat(out, 0, tar, g, 'tar', .05)
    A_ = (half[0] if half else R * .985); B_ = (half[1] if half else R * .985); lines = []
    for s in (-1, 1):
        for lim, ax in ((A_, 0), (B_, 1)):
            d = hw + rc + .35
            while d < lim - .3: q = min(1.3, lim - .1 - d); c = s * (d + q / 2); lines.append(((q, .15, .006), (c, 0, .008)) if ax == 0 else ((.15, q, .006), (0, c, .008))); d += 2.9
    many(lines, white, g, 'lines')
def island(g, R=12.6):
    """The island of the simulator: the crossing, what stands round it, and the earth under it."""
    crossing(g, R); rnd = random.Random(7); n = 160; rows = []; prof = ((1., .10), (1.012, -.15), (1.0, -.7), (.955, -1.25), (.90, -1.7), (.84, -2.3), (.70, -2.9), (.52, -3.5), (.30, -3.9), (.0, -4.1)); ph = [rnd.uniform(0, 6.28) for _ in range(9)]
    for k, (q, z) in enumerate(prof):
        for j in range(n): a = 2 * math.pi * j / n; w = 1 + (0 if k < 2 else .018 * k * (.5 * math.sin(a * 5 + ph[0] + k * .5) + .35 * math.sin(a * 9 + ph[1] - k) + .3 * math.sin(a * 17 + ph[2]))); rows.append((R * q * w * math.cos(a), R * q * w * math.sin(a), -.03 if k == 0 and min(abs(R * math.cos(a)), abs(R * math.sin(a))) < 2.95 else z))
    earth = mat('earth', '#dcbf95', .9, bump=(.8, .8, .2)); mesh('earth', rows, [(k * n + j, (k + 1) * n + j, (k + 1) * n + (j + 1) % n, k * n + (j + 1) % n) for k in range(len(prof) - 1) for j in range(n)], earth, parent=g)
    cottage(-7.2, 6.9, 18, parent=g); cottage(7.4, 7.6, -28, w=4.6, d=3.6, parent=g, colour='#e0b64a', seed=2)
    for x, y, h, k, s in ((-3.9, 10.6, 5.2, 'l', 1), (-10.9, 4.6, 3.9, 'f', 2), (-9.6, 8.2, 5.0, 'f', 3), (4.3, 10.4, 4.6, 'f', 4), (10.9, 4.8, 4.6, 'l', 5), (-6.0, -8.8, 3.6, 'l', 6), (-9.8, -5.2, 3.0, 'f', 7), (7.0, -8.6, 3.4, 'f', 8), (4.6, -10.6, 2.6, 'l', 10)): (leafy if k == 'l' else fir)(x, y, h, s, g)
    bush = [(-4.6, 4.7, .55), (-5.3, 4.5, .45), (4.9, 4.6, .5), (5.6, 4.5, .42), (-4.7, -4.9, .5), (4.8, -4.9, .46), (-10.6, -3.8, .5), (10.8, 3.9, .4), (9.2, 9.0, .6), (-4.2, 8.4, .5)]
    for k, (x, y, r) in enumerate(bush): puff((x, y, .16 + r * .6), r, mat(f'bush{k % 2}', ('#6fb043', '#5c9f3e')[k % 2], .8, sheen=.2), 100 + k, g, .8)
    for k in range(70):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(5, R - .5); x, y = r * math.cos(a), r * math.sin(a)
        if abs(x) < 3.3 or abs(y) < 3.3 or math.dist((x, y), (-7.2, 6.9)) < 3.6 or math.dist((x, y), (7.4, 7.6)) < 3.4: continue
        puff((x, y, .24), rnd.uniform(.06, .10), mat(f'flower{k % 3}', ('#ffffff', '#ffd54a', '#f59ab5')[k % 3], .6), 200 + k % 5, g, .7)
def traffic(g, paint, f, x=1.32, start=-15., v=13.6, FR=None, pass_at=80, name='gul', scale=1., stop=None):
    """The other car, which comes from the right and drives first. It goes along +Y on its right lane."""
    e, body, wheels = car(name, paint, lamps=1.5, plates=False, parent=g); y = (FR - (f + pass_at)) / 60 * v; bake(e, 'location', FR, np.stack([0 * y + x, np.clip(y, -16, 16), 0 * y + .01], 1)); e.rotation_euler = (0, 0, math.pi); [bake(w, 'rotation_euler', FR, np.stack([-np.clip(y, -16, 16) / .34, 0 * y, 0 * y], 1)) for w in wheels]; lim = 11.2; size = np.clip((lim + .9 - np.abs(y)) / .9, 0.001, 1); size = size * size * (3 - 2 * size); bake(e, 'scale', FR, np.stack([size] * 3, 1)); return e
def number(n, follow, f, out, FR, E, high=3.3):
    """The order in which they drive, as the learner gives it in the simulator: a round plate over the vehicle that looks at the eye."""
    from bok import pop
    e = empty(f'number{n}'); c = e.constraints.new('COPY_LOCATION'); c.target = follow; c.use_offset = False; s = empty(f'number-in{n}', (0, 0, high), parent=e); g = mat('order', '#0b8f60', .5, coat=.1); w = mat('orderw', '#ffffff', .4, glow='#ffffff', power=.3)
    k = s.constraints.new('TRACK_TO'); k.target = bpy.data.objects['eye']; k.track_axis = 'TRACK_NEGATIVE_Y'; k.up_axis = 'UP_Z'; p = empty(f'number-pop{n}', parent=s); d = lathe([(0, -.14), (.86, -.14), (.94, -.08), (.94, .08), (.86, .14), (0, .14)], w, 64, p); d.rotation_euler = (math.radians(90), 0, 0); q = lathe([(0, .20), (.74, .20), (.78, .16), (.78, .0)], g, 64, p); q.rotation_euler = (math.radians(90), 0, 0); text(str(n), 1.06, w, (0, -.21, 0), LEX, .02, .008, parent=p); pop(p, FR, f, 1., 2.6, .38, out); return e

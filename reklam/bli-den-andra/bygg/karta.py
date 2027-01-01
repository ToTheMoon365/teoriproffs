# The door of Öv. körning: a map that unfolds, where the drive leaves its line, the houses get up, and the places that the learner met stand as pins
from verktyg import *
from bok import pop, reveal, bake_value, strip
MW, MH, TOP = 22., 17., .43
def drive_map(g, f0, FR, cars, eye_at):
    """`cars` is how far along the road the car is in every picture."""
    fl = FR.astype(float); Q = np.load(FILM + 'bygg/karta.npz'); x, y, s = Q['x'], Q['y'], Q['s']; pic = mat('karta', '#ffffff', .75, image=FILM + 'tex/karta.png'); paper = mat('mapback', '#f4f2ea', .85); N = 4; w = MW / N; par = g
    # four leaves, folded as an accordion, which open from the right, where the car comes from
    t = ease((fl - (f0 + 6)) / 29.); amount = (1 - t) * 86 + .0; ps = None
    for j in range(N):
        e = empty(f'fold{j}', (MW / 2, 0, TOP) if j == 0 else (-w, 0, 0), parent=par); sgn = 1 if j % 2 == 0 else -1; ang = np.radians(amount) * (sgn if j == 0 else 2 * sgn); bake(e, 'rotation_euler', FR, np.stack([0 * ang, ang, 0 * ang], 1)); u0, u1 = 1 - j / N, 1 - (j + 1) / N
        mesh(f'leaf{j}', [(-w, -MH / 2, 0), (0, -MH / 2, 0), (0, MH / 2, 0), (-w, MH / 2, 0)], [(0, 1, 2, 3)], pic, [(u1, 0), (u0, 0), (u0, 1), (u1, 1)], False, e); mesh(f'under{j}', [(-w, -MH / 2, -.16), (0, -MH / 2, -.16), (0, MH / 2, -.16), (-w, MH / 2, -.16)], [(3, 2, 1, 0)], paper, None, False, e)
        for a, b in (((-w, -MH / 2), (0, -MH / 2)), ((0, -MH / 2), (0, MH / 2)), ((0, MH / 2), (-w, MH / 2)), ((-w, MH / 2), (-w, -MH / 2))): mesh('rim', [(*a, 0), (*a, -.16), (*b, -.16), (*b, 0)], [(0, 1, 2, 3)], paper, None, False, e)
        par = e
    size = np.maximum(.0001, ease((fl - (f0 - 6)) / 14.)); bake(bpy.data.objects['fold0'], 'scale', FR, np.stack([size] * 3, 1))
    # the line of the drive
    inside = (np.abs(x) < MW / 2 - .15) & (np.abs(y) < MH / 2 - .15); X, Y, S_ = x[inside], y[inside], s[inside]; tx, ty = np.gradient(X), np.gradient(Y); l = np.hypot(tx, ty); nx, ny = -ty / l, tx / l; off = -1.32; cx, cy = X + nx * off, Y + ny * off; v, uv = [], []; u = (S_ - S_[0]) / (S_[-1] - S_[0])
    for i in range(len(X)):
        for k in (-1, 1): v.append((cx[i] + nx[i] * .46 * k, cy[i] + ny[i] * .46 * k, TOP + .035)); uv.append((u[i], (k + 1) / 2))
    m = reveal('line', '#2f7fe3', 1.); mesh('line', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(X) - 1)], m, uv, parent=g); bake_value(m, FR, (cars - 1.2 - S_[0]) / (S_[-1] - S_[0]))
    # the houses, white as on a model, and the trees of the parks
    small = [[(-11, 6.6), (-3, 7.0), (3.0, 8.5)], [(-5.6, 8.5), (-5.0, 3.2), (-5.4, -1.6), (-4.6, -4.4)], [(-11, 1.2), (-5.2, .9), (.1, 1.3)], [(1.0, 2.0), (6.5, 1.0), (11, 1.8)], [(3.4, 8.5), (3.2, 4.0), (4.6, -2.0), (4.0, -8.5)], [(-1.0, -2.6), (4.4, -3.6), (11, -3.2)], [(-3.2, -4.2), (-2.4, -8.5)], [(7.6, 8.5), (7.4, 4.1), (8.2, -8.5)], [(-8.6, -4.4), (-9.0, -8.5)], [(-8.4, 6.7), (-8.2, 1.1)]]
    def near(p, line):
        best = 99
        for a, b in zip(line[:-1], line[1:]): a, b = np.array(a), np.array(b); d = b - a; q = np.clip(((p - a) * d).sum() / (d * d).sum(), 0, 1); best = min(best, np.linalg.norm(p - a - q * d))
        return best
    parks = [((-9.3, -2.2), (2.2, 1.3)), ((6.0, 5.7), (1.5, 1.2)), ((.8, -6.5), (2.9, 1.7))]; water = [((11, -7.6), 2.8), ((-10, 8.6), 2.6)]; rnd = random.Random(4); placed = []; mid = list(zip(x[::3], y[::3])); clay = [mat('clay0', '#fbfaf7', .6), mat('clay1', '#f1efe9', .6), mat('clay2', '#f8e9dd', .6)]
    when = lambda p: f0 + 46 + 60 * np.clip((11 - p[0]) / 22, 0, 1) + rnd.uniform(0, 8)
    for _ in range(2600):
        w_, d_ = rnd.choice(((1.1, .8), (.8, .8), (1.5, .8), (.8, 1.3), (.95, 1.0))); p = np.array([rnd.uniform(-10.3, 10.3), rnd.uniform(-7.8, 7.8)]); r = max(w_, d_) / 2
        if min(near(p, l_) for l_ in small) < .98 + r or near(p, mid) < 2.18 + r or any(abs(p[0] - c[0]) < a[0] + r and abs(p[1] - c[1]) < a[1] + r for c, a in parks) or any(math.dist(p, c) < q + r for c, q in water) or any(abs(p[0] - a[0]) < (w_ + a[2]) / 2 + .16 and abs(p[1] - a[1]) < (d_ + a[3]) / 2 + .16 for a in placed): continue
        placed.append((*p, w_, d_)); hh = rnd.choice((.45, .6, .6, .8, 1.15, 1.7)); e = empty('h', (*p, TOP), parent=g); plate(w_, d_, hh + .1, .06, rnd.choice(clay), at=(0, 0, hh), parent=e, bev=.035, seg=2, bseg=2, lay=True); pop(e, FR, when(p), 1., 2.4, .45)
    from korsning import puff
    for c, a in parks:
        for _ in range(9):
            p = (c[0] + rnd.uniform(-a[0], a[0]), c[1] + rnd.uniform(-a[1], a[1]))
            if near(np.array(p), mid) < 2.5: continue
            r = rnd.uniform(.28, .5); e = empty('t', (*p, TOP), parent=g); puff((0, 0, r * .95), r, mat(f'leaf{rnd.randrange(3)}', '#6bb046', .75), rnd.randrange(999), e); pop(e, FR, when(p), 1., 2.4, .4)
    # the places that the drive met
    ark = json.load(open(FILM + 'tex/ark.json', encoding='utf-8')); u_ = 1 / 18; face = mat('arkpin', '#ffffff', .45, image=FILM + 'tex/ark.png', alpha=True); white = mat('pin', '#ffffff', .4, coat=.3); blue = mat('pinedge', '#2f7fe3', .4, coat=.3); find = lambda a: next((k for k, q in enumerate(ark) if q['f'].startswith(a)), None)
    for name, px, py, f in PINS:
        k = find(name)
        if k is None: print('no', name, [q['f'] for q in ark if q['f'].startswith(name[:6])]); continue
        a = ark[k]; e = empty('pin', (px, py, TOP), parent=g); lean = empty('lean', (0, 0, 0), (-38, 0, 0), e); r = 1.42; o = lathe([(0, -.10), (r, -.10), (r + .05, -.06), (r + .05, .06), (r, .10), (0, .10)], white, 72, lean); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, 0, 2.55); ring_ = lathe([(r - .13, -.115), (r - .02, -.115), (r - .02, -.09), (r - .13, -.09)], blue, 72, lean); ring_.rotation_euler = (math.radians(-90), 0, 0); ring_.location = (0, 0, 2.55); mesh('tip', [(-.42, -.08, 1.28), (.42, -.08, 1.28), (0, 0, .0), (-.42, .08, 1.28), (.42, .08, 1.28)], [(0, 2, 1), (3, 4, 2), (0, 3, 2), (1, 2, 4)], white, smooth=False, parent=lean)
        cu, cv = (k % 18 + .5) * u_, 1 - (k // 18 + .5) * u_; du, dv = a['w'] * u_ / 2, a['h'] * u_ / 2; q = 1.02 if a['f'][5] == 'c' or a['f'].startswith('sign-d') else .92; w_, h_ = a['w'] * q, a['h'] * q; mesh('pinface', [(-w_, -.13, 2.55 - h_), (w_, -.13, 2.55 - h_), (w_, -.13, 2.55 + h_), (-w_, -.13, 2.55 + h_)], [(0, 1, 2, 3)], face, [(cu - du, cv - dv), (cu + du, cv - dv), (cu + du, cv + dv), (cu - du, cv + dv)], False, lean); pop(e, FR, f0 + f, 1., 2.2, .36)
PINS = (('sign-c31-3', 6.4, 7.0, 72), ('sign-d3-1', -3.6, 1.9, 104), ('sign-b3-1', -6.6, -1.2, 136))

# The logo: out of the green of the button comes the road of the mark, the car drives up it, and the name gets up. logga.py sheet <from> <to> <step> <scale> <samples> <folder>
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from verktyg import *; from scipy_free import smooth, pchip; from bok import reveal, bake_value, pop; import time
J = json.load(open(FILM + 'bygg/logga.json')); FR = np.arange(2684, 3073); fl = FR.astype(float); U = .01; OX, OY = 295.96, 201.1; X = lambda x: (x - OX) * U; Z = lambda y: (OY - y) * U; NV, GR = '#0f2340', '#10b07c'
cub = lambda c, t: np.stack([(1 - t) ** 3 * c[k] + 3 * (1 - t) ** 2 * t * c[2 + k] + 3 * (1 - t) * t * t * c[4 + k] + t ** 3 * c[6 + k] for k in (0, 1)], -1)
WING = ((88.94, 105.14, 147.77, 137.9, 182.37, 188.41, 197.59, 253.31), (88.94, 105.14, 139.89, 105.79, 184.01, 123.91, 219.71, 160.89)); LEFT = ((197.59, 253.31, 237.51, 144.28, 315.72, 55.48, 423.58, 9.43), (219.71, 160.89, 269.3, 92.71, 342.78, 35.02, 423.58, 9.43)); ROAD = ((208.4, 253, 252.25, 134.15, 345.94, 36.07, 469.5, 0), (310.6, 253, 328.57, 140.64, 392.92, 42.27, 502.98, 0)); RIGHT = ((320.41, 253, 336.22, 154.23, 390.28, 60.18, 484.61, 15.33), (345.43, 253, 352.93, 157.8, 398.55, 64.88, 484.61, 15.33)); LANE = (259.25, 254.49, 290.21, 141.49, 357.27, 54.02, 466.24, 7.38)
def flat(loop, m, front, deep, bev, parent=None, name='part'):
    """A shape of the logo as a raised piece, whose face lies at y = -front."""
    l = [(X(x), Z(y)) for x, y in loop]; a = sum(l[i - 1][0] * l[i][1] - l[i][0] * l[i - 1][1] for i in range(len(l))); l = l if a > 0 else l[::-1]; return shape([l], m, deep / 2, bev, at=(0, -front + deep / 2, 0), parent=parent, name=name)
def band(s, m, front, name, n=60):
    """A part between its two sides, with u along it, so that it can be painted from one end."""
    t = np.linspace(0, 1, n + 1); a, b = cub(s[0], t), cub(s[1], t); v, uv = [], []
    for i in range(n + 1):
        for p, k in ((a[i], 0), (b[i], 1)): v.append((X(p[0]), -front, Z(p[1]))); uv.append((t[i], k))
    return mesh(name, v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], m, uv, False)
def build():
    navy, green, white = mat('lnavy', NV, .65, spec=.2), mat('lgreen', GR, .65, spec=.2), mat('lwhite', '#ffffff', .5)
    flat(J['mark']['road'][0], green, .075, .07, .006, name='road')
    for k, l in enumerate(J['mark']['lane']):
        if l and len(l) > 2: flat(l, white, .088, .006, 0, name='dash')
    for nm, s, f0, f1, back in (('wing', WING, 2714, 2732, False), ('left', LEFT, 2722, 2748, False), ('right', RIGHT, 2722, 2748, False)):
        m = reveal(nm, NV, 1.); band(s, m, .07, nm); q = ease((fl - f0) / (f1 - f0)); bake_value(m, FR, q * 1.02 - .005)
    # the whole mark in one piece takes over when it is painted, so that it has an edge and a shadow
    for nm, loop, at_ in (('wing2', None, 2734), ('left2', None, 2750), ('right2', None, 2750)):
        s = {'wing2': WING, 'left2': LEFT, 'right2': RIGHT}[nm]; t = np.linspace(0, 1, 50); loop = np.concatenate([cub(s[0], t), cub(s[1], t)[::-1]]); o = flat([tuple(p) for p in loop], navy, .07, .065, .004, name=nm); bake(o, 'hide_render', FR, (FR < at_).astype(float), kind='CONSTANT')
    for k, l in enumerate(J['letters']):
        h = empty(f'bokstav{k}', (0, 0, 0)); ls = [[(X(x), Z(y)) for x, y in q] for q in l['loops']]; cx = sum(p[0] for p in ls[0]) / len(ls[0]); base = Z(379.9); o = shape([[(x - cx, z - base) for x, z in q] for q in ls], navy if l['word'] == 'teori' else green, .03, .004, at=(0, 0, 0), parent=h, name='bokstav'); f = 2742 + k * 3; q = spring((fl - f) / 60., 2.4, .5); z = base - .55 * (1 - q); bake(h, 'location', FR, np.stack([0 * q + cx, 0 * q - .035, z], 1)); g = np.maximum(.0001, np.clip((fl - f) / 6., 0, 1) * (1 + .0 * q)); bake(h, 'scale', FR, np.stack([g, g, g * (1 + .22 * np.sin(np.clip((fl - f) / 18., 0, 1) * math.pi))], 1))
def drive():
    """The car on the road of the mark: it grows smaller with the road, as if it drove away, and is gone at the horizon."""
    e, body, wheels = car('du', '#2f93ea', 2.6); t_all = np.linspace(-.35, 1, 1400); t = np.interp(fl, [2684, 2692, 2716, 2744, 2776, 2800], [-.34, -.20, .10, .42, .80, 1.0]); t = smooth(t, 4); c0 = cub(LANE, np.zeros(1))[0]; d0 = (cub(LANE, np.array([.001]))[0] - c0) / .001
    P = np.where(t[:, None] >= 0, cub(LANE, np.clip(t, 0, 1)), c0 + d0 * t[:, None]); D = np.gradient(P, axis=0); l = np.hypot(D[:, 0], D[:, 1]) + 1e-9; w = lambda q: np.hypot(*(cub(ROAD[1], q) - cub(ROAD[0], q)).T); tc = np.clip(t, 0, 1); width = w(tc) * np.where(t < 0, 1 - 1.5 * t, 1.); N_ = np.stack([-D[:, 1], D[:, 0]], 1) / l[:, None]; side = np.where(N_[:, :1] > 0, 1, -1); l = np.maximum(l, 1e-9); P = P + N_ * side * width[:, None] * .235
    s = width * U * .5 * .62 / 1.85 * (1 - ease((fl - 2788) / 14.)); el = np.radians(np.interp(tc, [0, .5, 1], [42, 27, 15])); dx, dy = D[:, 0] / l, -D[:, 1] / l; h = np.stack([dx, np.abs(dy) / np.tan(el), dy], 1); h /= np.linalg.norm(h, axis=1)[:, None]; u0 = np.stack([0 * el, -np.sin(el), np.cos(el)], 1); left = np.cross(u0, h); left /= np.linalg.norm(left, axis=1)[:, None]; up = np.cross(h, left); R = np.stack([left, -h, up], 2); e.rotation_mode = 'QUATERNION'; bake(e, 'rotation_quaternion', FR, quats(R)); bake(e, 'scale', FR, np.stack([np.maximum(s, 1e-5)] * 3, 1)); bake(e, 'location', FR, np.stack([X(P[:, 0]), -.085 - s * 1.2, Z(P[:, 1])], 1))
def view():
    k = ease((fl - 2686) / 92.) ** .72; w = np.exp(np.log(.40) * (1 - k) + np.log(8.41) * k) * (1 - .022 * np.clip((fl - 2780) / 290., 0, 1)); x0, z0 = X(271), Z(213); x1, z1 = 0., -1.25; m = (w - .40) / (8.41 - .40); d = 12.; x = x0 * (1 - m) + x1 * m; z = z0 * (1 - m) + z1 * m; o = eye((0, -12, 0), (0, 0, 0), 30.); o.rotation_euler = (math.pi / 2, 0, 0); wide = 30.; dist = w / (2 * math.tan(math.radians(wide / 2))); bake(o, 'location', FR, np.stack([x, -dist - .08, z], 1)); o.data.clip_start = .01
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); fresh(); build(); drive(); view(); light(.8, 2.0, at=(-.55, -.8, .9), soft=14.); bpy.data.objects['sun'].visible_glossy = False; w = mesh('wall', [(-30, 0, -30), (30, 0, -30), (30, 0, 30), (-30, 0, 30)], [(0, 1, 2, 3)], mat('wall', '#ffffff', 1.), smooth=False); w.is_shadow_catcher = True
    from rita import draw; print('built', round(time.time() - t0, 1)); draw(A)

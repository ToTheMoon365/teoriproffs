# The door of Prov: the stopwatch lies as a roundabout, the road is the ring that fills, and the minutes run out while the car drives round
from verktyg import *
from bok import pop
R = 5.6
def check(m, size, parent, deep=.30):
    """The thick green check of the app."""
    h = .17; A, B, C = Vector((-.47, .02)), Vector((-.13, -.32)), Vector((.49, .38)); d1, d2 = (B - A).normalized(), (C - B).normalized(); n1, n2 = Vector((-d1.y, d1.x)), Vector((-d2.y, d2.x))
    def cross(p, d, q, e): t = ((q.x - p.x) * e.y - (q.y - p.y) * e.x) / (d.x * e.y - d.y * e.x); return p + d * t
    pts = [A + n1 * h, A - n1 * h, cross(A - n1 * h, d1, B - n2 * h, d2), C - n2 * h, C + n2 * h, cross(A + n1 * h, d1, B + n2 * h, d2)]; r = [.14, .14, .15, .14, .14, .05]; out = []; k = len(pts)
    for i in range(k):
        p0, p, p1 = pts[i - 1], pts[i], pts[(i + 1) % k]; a, b = (p0 - p).normalized(), (p1 - p).normalized(); half = a.angle(b) / 2; d = r[i] / math.tan(half); c = p + (a + b).normalized() * (r[i] / math.sin(half)); s, e = p + a * d - c, p + b * d - c; a0 = math.atan2(s.y, s.x); w = (math.atan2(e.y, e.x) - a0 + math.pi) % (2 * math.pi) - math.pi; out += [(c.x + r[i] * math.cos(a0 + w * j / 9), c.y + r[i] * math.sin(a0 + w * j / 9)) for j in range(10)]
    return shape([[(x * size, y * size) for x, y in out]], m, deep / 2, .07 * size, parent=parent, turn=(0, 0, 0), name='check')
def clock(g, f0, FR, turned):
    """`turned` goes from 0 to 1 while the car drives its turn and a half."""
    fl = FR.astype(float); chrome, white, navy, ink, violet = mat('silver', '#e9edf0', .36, .55, coat=.35), mat('dial', '#fdfdfb', .55, coat=.15), mat('crown', '#1d2f49', .4, coat=.4), mat('tick', '#16263c', .5), mat('violet', '#4f3c93', .45, coat=.1); k = empty('clock', parent=g); pop(k, FR, f0 + 16, 1., 1.7, .62)
    lathe([(0, 0), (9.45, 0)], white, 128, k); lathe([(9.40, -.02), (9.44, .22), (9.56, .36), (9.9, .44), (10.45, .40), (10.72, .18), (10.80, -.3), (10.66, -1.1), (10.1, -1.65), (9.0, -1.9), (0, -1.95)], chrome, 128, k)
    for m_ in range(60): big = m_ % 5 == 0; r0, r1 = (8.52 if big else 8.84), 9.22; a = math.radians(90 - m_ * 6); o = plate(r1 - r0, .17 if big else .07, .03, .03, ink, at=((r0 + r1) / 2 * math.cos(a), (r0 + r1) / 2 * math.sin(a), .025), turn=(0, 0, 90 - m_ * 6), parent=k, lay=True, bev=.008, seg=2, bseg=1)
    def stud(r, h, at_, deg, m, down=None, ridges=0):
        e = empty('stud', parent=k); e.rotation_euler = (0, 0, math.radians(-deg)); q = empty('stud-in', (0, at_, -.72), (-90, 0, 0), e); o = lathe([(0, h), (r * .80, h), (r * .95, h - r * .10), (r, h - r * .26), (r, 0), (0, 0)], m, 64, q)
        if ridges:
            for j in range(ridges): an = 2 * math.pi * j / ridges; tube([(math.cos(an) * r, math.sin(an) * r, .25), (math.cos(an) * r, math.sin(an) * r, h - .55)], .085, m, 3, q)
        if down is not None: bake(q, 'location', FR, np.stack([0 * fl, at_ - down, 0 * fl - .72], 1))
        return q
    press = .62 * np.exp(-np.maximum(fl - (f0 + 62), 0) / 10.) * ease((fl - (f0 + 54)) / 8.); stud(.95, 1.9, 10.3, 0, chrome); stud(1.72, 1.55, 11.85, 0, navy, press, 26); stud(.72, 1.5, 10.2, 42, chrome); stud(.72, 1.5, 10.2, -42, chrome)
    left = np.round(50 * (1 - np.clip(turned, 0, 1))).astype(int); digits = empty('digits', (0, .62, .03), parent=k); say = text('minuter', 1.02, violet, (0, -1.62, .05), LEX, .02, .008, (0, 0, 0), parent=k)
    for n in range(0, 51):
        on_ = left == n
        if not on_.any(): continue
        t = text(str(n), 3.5, violet, (0, 0, 0), LEX, .05, .016, (0, 0, 0), parent=digits, space=.96); bake(t, 'hide_render', FR, 1. - on_, kind='CONSTANT')
    gone = np.maximum(.0001, 1 - ease((fl - (f0 + 196)) / 10.)); bake(digits, 'scale', FR, np.stack([gone] * 3, 1)); bake(say, 'scale', FR, np.stack([gone] * 3, 1))
    c = empty('done', (0, .1, .35), parent=k); check(mat('good', '#12a871', .32, coat=.55), 4.3, c, .6); pop(c, FR, f0 + 200, 1., 2.3, .42)

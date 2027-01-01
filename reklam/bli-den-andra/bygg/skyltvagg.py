# The door of Vägmärken: all 324 signs of the app, 12 by 27, which turn round one after another as the car comes by; then the one that the lesson was about steps forward
from verktyg import *
from bok import pop
CO, RO, STEP = 18, 18, 1.74
def wall(f0, FR, carx, c):
    """Every sign has its own piece of the one sheet, a grey back and a little thickness."""
    ark = json.load(open(FILM + 'tex/ark.json', encoding='utf-8')); n = len(ark); ix = {a['f']: k for k, a in enumerate(ark)}; hero = ix['sign-a28-1'] if 'sign-a28-1' in ix else next(k for k, a in enumerate(ark) if a['f'].startswith('sign-a28'))
    face = mat('ark', '#ffffff', .38, image=FILM + 'tex/ark.png', alpha=True, coat=.25); back = mat('arkback', '#aeb7c1', .4, .7, new=True); t = back.node_tree; i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(FILM + 'tex/ark.png', check_existing=True); t.links.new(i.outputs[1], t.nodes['Principled BSDF'].inputs['Alpha'])
    # the well-known ones stand in the middle, where the eye is, and the rest above and below
    rnd = random.Random(11); well = [k for k in range(n) if .8 < ark[k]['a'] < 1.25 and re_known(ark[k]['f'])]; rest = [k for k in range(n) if k not in set(well)]; rnd.shuffle(well); rnd.shuffle(rest); rows = sorted(range(RO), key=lambda r: abs(r - 7.5)); order = [None] * (RO * CO); pool = (well + rest) + [None] * (RO * CO - n); p = 0
    for r in rows:
        for q in rnd.sample(range(CO), CO): order[r * CO + q] = pool[p]; p += 1
    h_at = order.index(hero); t_ = 7 * CO + 8
    order[h_at], order[t_] = order[t_], order[h_at]; u = 1 / 18; RAD = 62.; out = []
    root = empty('wall', (c.x + 1.0, c.y + 11.5, c.z - 2.6)); AWAY = Vector((c.x - 1.0, c.y + 7, c.z + .2)); bake(root, 'location', FR, np.where((FR < 1500)[:, None], np.array(root.location)[None], np.array(AWAY)[None]), kind='CONSTANT'); fl = FR.astype(float)
    for k in range(RO * CO):
        s = order[k]; r, q = divmod(k, CO)
        if s is None: continue
        a = ark[s]; w, h = a['w'] * STEP * .97, a['h'] * STEP * .97; cu, cv = (s % 18 + .5) * u, 1 - (s // 18 + .5) * u; du, dv = a['w'] * u / 2, a['h'] * u / 2; x = (q - (CO - 1) / 2) * STEP; z = ((RO - 1) / 2 - r) * STEP; th = x / RAD
        uv = [(cu - du, cv - dv), (cu + du, cv - dv), (cu + du, cv + dv), (cu - du, cv + dv)]; v = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]; e = empty(f's{k}', (RAD * math.sin(th), -RAD * (1 - math.cos(th)) * 1., z), parent=root)
        mesh(f's{k}', v, [(0, 1, 2, 3)], mat('hjalte', '#ffffff', .7, image=FILM + 'tex/ark.png', alpha=True, spec=.15) if k == t_ else face, uv, False, e)
        for j in (1, 2, 3): mesh(f'b{k}{j}', [(x_, .022 * j, z_) for x_, _, z_ in v], [(0, 1, 2, 3)], back, uv, False, e)
        # when the car comes by, the wave starts at its height and runs outward
        wx = root.location.x + e.location.x; near = f0 + 44 + np.hypot((c.x + 10.5 - wx) * 1.0, (z - 1.0) * .78) * 2.35 + rnd.uniform(-2, 2); tt = (fl - near) / 60; turn = spring(tt, 1.9, .5); size = spring(tt, 2.2, .62); leave = ease((fl - (f0 + 150 + abs(z) * .5 + rnd.uniform(0, 10))) / 26.)
        ang = math.radians(200) * (1 - turn) + math.radians(150) * leave - th; sz = np.maximum(.0001, size * (1 - leave)); back_ = spring((fl - (2150 + r * .9 + rnd.uniform(0, 8))) / 60., 2.0, .6); ang = np.where(fl < f0 + 300, ang, -th); sz = np.where(fl < f0 + 300, sz, np.maximum(.0001, back_))
        if k == t_:
            # the sign of the lesson: it comes forward and grows, and stays a little longer
            go = ease((fl - (f0 + 108)) / 28.); off = ease((fl - (f0 + 160)) / 18.); ex = e.location.copy(); tx, ty, tz = -.6 - root.location.x + c.x, -12.5, 6.3; bake(e, 'location', FR, np.stack([ex.x + (tx - ex.x) * go, ex.y + (ty - ex.y) * go, ex.z + (tz - ex.z) * go], 1)); ang = math.radians(200) * (1 - turn) - th * (1 - go) + math.radians(360) * go; sz = np.maximum(.0001, size * (1 + 2.6 * go) * (1 - off))
        keep = ((fl >= near - 3) & (fl <= f0 + 215)) | ((fl >= 2146) & (fl <= 2400)); sz = np.where(keep, sz, .0001); bake(e, 'rotation_euler', FR, np.stack([0 * ang, 0 * ang, ang], 1)); bake(e, 'scale', FR, np.stack([sz] * 3, 1)); out.append(e)
    g = empty('hemma1', AWAY); bake(g, 'scale', FR, np.ones((len(FR), 3))); root['small'] = .62; return root
def re_known(f): import re; return bool(re.match(r'sign-(a|b|c|d|e(1|2|5|7|9|11|13|16|18|19|20|22|24|25)|h|i)\d*(-|$)', f) or re.match(r'sign-(a|b|c|d)\d', f) or re.match(r'sign-(e|h)\d', f))

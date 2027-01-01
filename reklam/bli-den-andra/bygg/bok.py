# The door of Teorikunskap: a book as large as a square, whose picture stands up from the page
from verktyg import *
PW, PH = 10.6, 15.14; CARY = -4.72
def rise(u): u = np.minimum(1., np.abs(u)); return .42 + .72 * (1 - np.exp(-7.5 * u)) * (1 - .45 * u)
def strip(name, x0, x1, y, high, m, z=.02, n=40, parent=None):
    """A flat band that lies on a page, with u from 0 to 1 along it."""
    v, uv = [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        for s in (-1, 1): v.append((x, y + s * high / 2, float(rise(x / PW)) + z)); uv.append((i / n, (s + 1) / 2))
    return mesh(name, v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], m, uv, True, parent)
def reveal(name, colour, alpha, grows=True):
    """A paint that grows along u; gives the value that says how far."""
    m = mat(name, colour, .6, new=True); t = m.node_tree; N, K = t.nodes, t.links; uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; s = N.new('ShaderNodeSeparateXYZ'); K.new(uv.outputs[0], s.inputs[0]); v = N.new('ShaderNodeValue'); v.name = v.label = 'head'; a = N.new('ShaderNodeMath'); a.operation = 'LESS_THAN'; K.new(s.outputs[0], a.inputs[0]); K.new(v.outputs[0], a.inputs[1]); b = N.new('ShaderNodeMath'); b.operation = 'MULTIPLY'; b.inputs[1].default_value = alpha; K.new(a.outputs[0], b.inputs[0]); K.new(b.outputs[0], N['Principled BSDF'].inputs['Alpha']); return m
def bake_value(m, frames, values, node='head'):
    nt = m.node_tree
    if not nt.animation_data: nt.animation_data_create()
    if not nt.animation_data.action: nt.animation_data.action = bpy.data.actions.new(m.name)
    c = nt.animation_data.action.fcurve_ensure_for_datablock(nt, f'nodes["{node}"].outputs[0].default_value'); n = len(frames); c.keyframe_points.clear(); c.keyframe_points.add(n); co = np.empty(n * 2, 'f4'); co[::2] = frames; co[1::2] = values; c.keyframe_points.foreach_set('co', co); c.keyframe_points.foreach_set('interpolation', [1] * n); c.update()
def book(g, f0, FR, carx):
    """`carx` is where the car is across the book in every picture."""
    TEX = FILM + 'tex/'; paper, navy, mint = mat('paper', '#efe8d8', .85), mat('cover', '#1c2f4c', .45, coat=.3), mat('mint', '#17b581', .45, coat=.2); N = 36
    for sd, pic in ((-1, 'vanster'), (1, 'hoger')):
        v, uv = [], []
        for i in range(N + 1):
            u = i / N
            for z in (0, 1): v.append((sd * u * PW, (z - .5) * PH, float(rise(u)))); uv.append((u if sd > 0 else 1 - u, z))
        mesh('page' + pic, v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) if sd > 0 else (2 * i + 1, 2 * i + 3, 2 * i + 2, 2 * i) for i in range(N)], mat('p' + pic, '#ffffff', .8, image=TEX + pic + '.png'), uv, parent=g)
        for z in (-1, 1): mesh('edge', [(sd * i / N * PW, z * PH / 2, k * float(rise(i / N))) for i in range(N + 1) for k in (0, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)], paper, parent=g)
        mesh('fore', [(sd * PW, y * PH / 2, k * float(rise(1))) for y in (-1, 1) for k in (0, 1)], [(0, 1, 3, 2)], paper, smooth=False, parent=g)
        for k in range(1, 7): h = float(rise(1)) * k / 7; tube([(sd * (PW + .01), -PH / 2, h), (sd * (PW + .01), PH / 2, h)], .018, mat('leaf', '#d6cdb9', .9), 2, g)
        for k in range(1, 6): tube([(sd * i / 20 * PW, -PH / 2 - .01, float(rise(i / 20)) * k / 6) for i in range(21)], .016, mat('leaf', '#d6cdb9', .9), 2, g)
        plate(PW + .55, PH + 1.1, .42, .55, navy, at=(sd * (PW + .55) / 2, 0, .0), parent=g, lay=True, bev=.10, name='cover')
    # the line that stays lit where the car has read
    px = PW / 1400; x0, x1 = -PW + 104 * px, -PW + 1306 * px
    for k, yy in enumerate((1520, 1636)):
        m = reveal(f'lit{k}', '#35d6a0', .42); strip(f'lit{k}', x0, x1, PH / 2 - yy * PH / 2000, .80, m, parent=g); bake_value(m, FR, (carx - 1.0 - x0) / (x1 - x0))
    # a leaf that turns before the car comes, and the right page, which turns after it has left
    def leaf_paint(name, front, back):
        m = mat(name, '#ffffff', .8, new=True); t = m.node_tree; N, K = t.nodes, t.links; uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; sep = N.new('ShaderNodeSeparateXYZ'); K.new(uv.outputs[0], sep.inputs[0]); inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; K.new(sep.outputs[0], inv.inputs[1]); com = N.new('ShaderNodeCombineXYZ'); K.new(inv.outputs[0], com.inputs[0]); K.new(sep.outputs[1], com.inputs[1]); geo = N.new('ShaderNodeNewGeometry'); mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; K.new(geo.outputs['Backfacing'], mix.inputs['Factor'])
        for slot, pic, vec in ((6, front, uv.outputs[0]), (7, back, com.outputs[0])): i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(TEX + pic + '.png', check_existing=True); i.extension = 'EXTEND'; K.new(vec, i.inputs[0]); K.new(i.outputs[0], mix.inputs[slot])
        K.new(mix.outputs[2], N['Principled BSDF'].inputs['Base Color']); return m
    left, right = (next(o for o in bpy.data.objects if o.name.startswith('page' + k)) for k in ('vanster', 'hoger'))
    def page_swap(o, first, then, when, until=9999):
        """Another picture on a page from a given moment, under the leaf that hides it."""
        q = o.copy(); q.data = o.data.copy(); q.data.materials.clear(); q.data.materials.append(mat('p' + first, '#ffffff', .8, image=TEX + first + '.png')); coll(HERE[0]).objects.link(q); o.data.materials.clear(); o.data.materials.append(mat('p' + then, '#ffffff', .8, image=TEX + then + '.png')); gone = (FR >= when) & (FR < until); bake(q, 'hide_render', FR, gone.astype(float), kind='CONSTANT'); bake(o, 'hide_render', FR, (~gone).astype(float), kind='CONSTANT')
    for k, (a, b_, front, back) in enumerate(((f0, f0 + 36, 'blad2', 'vanster'), (f0 + 161, f0 + 201, 'hoger', 'blad2'))):
        h = empty(f'leaf{k}', (0, 0, .62), parent=g); M_ = 30; us = np.arange(M_ + 1) / M_; v, uv = [], []
        for u in us:
            for z in (0, 1): v.append((u * PW, (z - .5) * PH, 0)); uv.append((u, z))
        o = mesh(f'leaf{k}', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(M_)], leaf_paint(f'leafp{k}', front, back), uv, parent=h); o.shape_key_add(name='flat'); R_, L_, B_ = (o.shape_key_add(name=n) for n in ('R', 'L', 'bow')); hi = rise(us) - .62 + .03
        for i, u in enumerate(us):
            ang = 1.15 * u; r_ = PW / 1.15
            for z in (0, 1): y = (z - .5) * PH; R_.data[2 * i + z].co = (u * PW, y, hi[i]); L_.data[2 * i + z].co = (u * PW, y, -hi[i]); B_.data[2 * i + z].co = (r_ * math.sin(ang), y, r_ * (1 - math.cos(ang)))
        for q_ in (R_, L_, B_): q_.slider_min, q_.slider_max = -1.5, 1.5
        t = np.clip((FR - a) / (b_ - a), 0, 1); q = t * t * (3 - 2 * t); bake(h, 'rotation_euler', FR, np.stack([0 * q, -q * math.pi, 0 * q], 1)); sk = o.data.shape_keys; sk.animation_data_create(); sk.animation_data.action = bpy.data.actions.new(f'bow{k}')
        for nm, val in (('R', (1 - q) ** 2), ('L', q ** 2), ('bow', -np.sin(np.pi * q) * .9)):
            c = sk.animation_data.action.fcurve_ensure_for_datablock(sk, f'key_blocks["{nm}"].value'); c.keyframe_points.add(len(FR)); co = np.empty(len(FR) * 2, 'f4'); co[::2] = FR; co[1::2] = val; c.keyframe_points.foreach_set('co', co); c.keyframe_points.foreach_set('interpolation', [1] * len(FR)); c.update()
        bake(o, 'hide_render', FR, ((FR > b_) if k == 0 else (FR < a) | (FR > f0 + 800)).astype(float), kind='CONSTANT')
    page_swap(left, 'blad', 'vanster', f0 + 37); page_swap(right, 'hoger', 'blad', f0 + 161, f0 + 800)
def pop(o, FR, f, size=1., fr=2.4, damp=.40, out=None, again=None):
    """Lets a thing spring up at the picture f, and lie down again at `out`."""
    k = spring((FR - f) / 60., fr, damp)
    if out: k = k * (1 - ease((FR - out) / 16.))
    if again: k = np.maximum(k, spring((FR - again) / 60., fr, damp))
    k = np.maximum(k, .0001) * size; bake(o, 'scale', FR, np.stack([k, k, k], 1))
def popup(g, f, FR, LAST=None):
    """The crossing of the lesson, which stands up from the picture of the right page while the car drives by."""
    from korsning import crossing, cottage, leafy, fir, puff
    k = .335; px = PW / 1400; mid = (104 + 1196 / 2) * px; top = PH / 2 - (110 + 1010 / 2) * PH / 2000; e = empty('popup', (mid, top, float(rise(mid / PW)) + .02), parent=g); e.rotation_euler = (0, math.radians(-math.degrees(math.atan((float(rise(.9)) - float(rise(.15))) / (.75 * PW)))) * 1., 0); s = empty('popup-size', parent=e)
    crossing(s, 0, half=(1196 * px / 2 / k, 1010 * PH / 2000 / 2 / k, 1.55)); pop(s, FR, f, k, 2.0, .62, LAST, 2160)
    things = [(cottage, (-7.6, 6.6, 12), dict(seed=1)), (cottage, (7.9, 6.8, -16), dict(w=4.6, d=3.6, colour='#e0b64a', seed=2)), (leafy, (-3.9, 9.1, 4.6, 1), {}), (fir, (4.3, 8.9, 4.4, 4), {}), (fir, (-11.5, 8.6, 4.8, 3), {}), (leafy, (11.6, 9.0, 4.4, 5), {}), (fir, (-11.2, -5.4, 3.6, 7), {}), (leafy, (-6.4, -7.0, 3.6, 6), {}), (leafy, (6.6, -6.6, 3.4, 9), {}), (fir, (11.0, -6.6, 3.8, 8), {})]
    for n, (make, a, kw) in enumerate(things):
        h = empty(f'pop{n}', (a[0], a[1], .16), parent=s); (make(0, 0, a[2], parent=h, **kw) if make is cottage else make(0, 0, *a[2:], parent=h)); pop(h, FR, f + 8 + n * 4, 1., 2.6, .36)
    white, _, _ = car('vit', '#f4f4f0', 0., plates=False, parent=s); white.rotation_euler = (0, 0, math.radians(180)); white.location = (1.32, -5.9, .01)       # it drives along +Y and waits
    yellow, _, wh = car('gul-liten', '#f2b91f', 0., plates=False, parent=s); x = 11.5 - np.clip((FR - (f + 30)) / 60 * 12.5, 0, 23); bake(yellow, 'location', FR, np.stack([x, 0 * x + 1.32, 0 * x + .01], 1)); yellow.rotation_euler = (0, 0, math.radians(-90)); sz = np.clip((12.3 - np.abs(x)) / 1.2, .001, 1); bake(yellow, 'scale', FR, np.stack([sz] * 3, 1)); [bake(w, 'rotation_euler', FR, np.stack([x / .34, 0 * x, 0 * x], 1)) for w in wh]

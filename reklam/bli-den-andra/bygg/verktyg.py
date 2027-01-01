# The tools of the film: materials, soft shapes, letters, the signs of Home, the road of the logo and the car. Metres, Z up, the eye stands at -Y.
import bpy, bmesh, math, sys, random, json, os
import numpy as np
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *
LEX, LEXR, TRA = BOLD, PLAIN, TRATEX

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.render.fps = 60; return s
def lin(h): h = h.lstrip('#'); return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
_mats = {}
def mat(name, color='#808080', rough=.45, metal=0., coat=0., image=None, alpha=False, glow=None, power=0., sheen=0., spec=.5, clear=0., bump=None, new=False):
    if name in _mats and not new: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; i = p.inputs
    i['Base Color'].default_value = (*lin(color), 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .08; i['Sheen Weight'].default_value = sheen; i['Specular IOR Level'].default_value = spec; i['Transmission Weight'].default_value = clear
    if image:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(image, check_existing=True); n.extension = 'EXTEND'; n.interpolation = 'Cubic' if False else 'Linear'; t.links.new(n.outputs[0], i['Base Color'])
        if alpha: t.links.new(n.outputs[1], i['Alpha'])
        if glow == 'image': t.links.new(n.outputs[0], i['Emission Color']); i['Emission Strength'].default_value = power
    if glow and glow != 'image': i['Emission Color'].default_value = (*lin(glow), 1); i['Emission Strength'].default_value = power
    if bump: n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump[0]; n.inputs['Detail'].default_value = 6; b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump[1]; b.inputs['Distance'].default_value = bump[2]; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], i['Normal'])
    _mats[name] = m; return m
def coll(name):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c
HERE = ['set']
def link(o, m=None, smooth=True, parent=None):
    coll(HERE[0]).objects.link(o)
    if m is not None and o.data is not None and hasattr(o.data, 'materials'): o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if parent: o.parent = parent
    return o
def empty(name, at=(0, 0, 0), turn=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); coll(HERE[0]).objects.link(e); e.location = at; e.rotation_euler = [math.radians(a) for a in turn]; e.empty_display_size = .5
    if parent: e.parent = parent
    return e
def mesh(name, v, f, m=None, uv=None, smooth=True, parent=None):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(p) for p in v], [], f); d.update()
    if uv is not None:
        l = d.uv_layers.new(name='uv'); ix = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', ix); l.data.foreach_set('uv', np.asarray(uv, 'f4')[ix].ravel())
    return link(bpy.data.objects.new(name, d), m, smooth, parent)
def round_outline(w, h, r, seg=10, at=(0, 0)):
    """The outline of a plate with round corners, counter-clockwise from its lower right corner."""
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)): p += [(at[0] + cx + r * math.cos(math.radians(a0 + 90 * i / seg)), at[1] + cy + r * math.sin(math.radians(a0 + 90 * i / seg))) for i in range(seg + 1)]
    return p
def plate(w, h, d, r, m, at=(0, 0, 0), turn=(0, 0, 0), bev=.03, seg=10, bseg=4, parent=None, uv=False, name='plate', lay=False):
    """A plate with round corners and soft edges. It stands and faces -Y, or lies and faces up with `lay`. Its front is at y = 0 (or its top at z = 0) and the rest lies behind."""
    out, n = round_outline(w, h, r, seg), 4 * (seg + 1); rings = []
    for k in range(bseg + 1): a = math.pi / 2 * k / bseg; rings.append((bev * (1 - math.sin(a)), bev * (1 - math.cos(a))))
    def ring(inset, depth):
        q = []
        for (x, y) in out:
            sx, sy = max(0, abs(x) - (w / 2 - r)), max(0, abs(y) - (h / 2 - r)); l = math.hypot(sx, sy) or 1; nx, ny = sx / l * (1 if x > 0 else -1), sy / l * (1 if y > 0 else -1); q.append((x - nx * inset, y - ny * inset, depth))
        return q
    rows = [ring(i, dd) for i, dd in rings] + [ring(i, d - dd) for i, dd in reversed(rings)]; v = [p for r_ in rows for p in r_]; f = [tuple(range(n))]
    for a in range(len(rows) - 1): f += [(a * n + k, (a + 1) * n + k, (a + 1) * n + (k + 1) % n, a * n + (k + 1) % n) for k in range(n)]
    f.append(tuple(reversed(range((len(rows) - 1) * n, len(rows) * n)))); uvs = [((x + w / 2) / w, (y + h / 2) / h) for x, y, _ in v] if uv else None
    v = [(x, y, -z) for x, y, z in v] if lay else [(x, z, y) for x, y, z in v]
    o = mesh(name, v, f, m, uvs, True, parent); o.location = at; o.rotation_euler = [math.radians(a) for a in turn]
    o.data.polygons[0].use_smooth = o.data.polygons[-1].use_smooth = False
    return o
def text(s, size, m, at=(0, 0, 0), font=LEX, deep=.03, bev=.006, turn=(90, 0, 0), align='CENTER', valign='CENTER', space=1., parent=None, name=None, res=8, line=1.):
    c = bpy.data.curves.new(name or 'text', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(font, check_existing=True); c.size = size; c.align_x = align; c.align_y = valign; c.extrude = deep; c.bevel_depth = bev; c.bevel_resolution = 2; c.space_character = space; c.resolution_u = res; c.space_line = line
    o = link(bpy.data.objects.new(name or 'text', c), None, False, parent); c.materials.append(m); o.location = at; o.rotation_euler = [math.radians(a) for a in turn]; return o
def shape(loops, m, deep=.02, bev=.004, at=(0, 0, 0), turn=(90, 0, 0), parent=None, name='shape'):
    """Flat loops of points, where a loop inside another is a hole, made a little thick."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = deep; c.bevel_depth = bev; c.bevel_resolution = 2
    for l in loops:
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, l): p.co = (q[0], q[1], 0, 1)
    o = link(bpy.data.objects.new(name, c), None, False, parent); c.materials.append(m); o.location = at; o.rotation_euler = [math.radians(a) for a in turn]; return o
def lathe(pts, m, n=160, parent=None, name='lathe', split=32):
    """Turns a line of (radius, z) round Z."""
    v = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in pts for k in range(n)]; f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(pts) - 1) for k in range(n)]
    o = mesh(name, v, f, m, parent=parent); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(split); return o
def tube(pts, r, m, res=10, parent=None, name='tube', bez=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    c.use_fill_caps = True; o = link(bpy.data.objects.new(name, c), None, False, parent); c.materials.append(m); return o

# ---- the colours of the app
BLUE, NAVY, GREEN, WHITE, CREAM, INK = '#0b5797', '#12294a', '#10b27d', '#fbfaf6', '#faf7f1', '#16263c'
TILE = {'book': '#e4eeb6', 'signs': '#f3da95', 'practice': '#c9ebeb', 'exam': '#e3d5f0', 'sim': '#f4cbba', 'drive': '#d2dff0'}

# ---- the signs of Home
def rounded(points, r, n=7):
    """Rounds the corners of a polygon (counter-clockwise)."""
    out = []; k = len(points)
    for i in range(k):
        p0, p, p1 = (Vector(points[(i + j) % k]) for j in (-1, 0, 1)); a, b = (p0 - p).normalized(), (p1 - p).normalized(); half = a.angle(b) / 2; d = r / math.tan(half); mid = (a + b).normalized() * (r / math.sin(half)); c = p + mid; s, e = p + a * d - c, p + b * d - c; a0 = math.atan2(s.y, s.x); a1 = math.atan2(e.y, e.x); w = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        out += [(c.x + r * math.cos(a0 + w * j / n), c.y + r * math.sin(a0 + w * j / n)) for j in range(n + 1)]
    return out
WORDS = [('TEORIKUNSKAP', 1, 'book', -2.6), ('VÄGMÄRKEN', -1, 'signs', -3.1), ('ÖVNING', 1, 'practice', -1.66), ('PROV', -1, 'exam', -2.06), ('SIMULATOR', 1, 'sim', -1.9), ('ÖV. KÖRNING', -1, 'drive', -3.34)]
LONG = [6.44, 5.66, 4.38, 3.66, 5.32, 5.90]  # the widths of the signs of Home, in their own heights
H = 3.6
def board(i, parent=None):
    """A sign of Home as a real thing: a plate, its white line with the arrow, raised letters and the soft square of its door. Its middle is its origin; it faces -Y."""
    word, way, key, left = WORDS[i]; w, h, e = LONG[i] * H, H, empty(f'sign{i}', parent=parent); blue, white, steel = mat('blue', BLUE, .42, coat=.35), mat('letters', '#fdfcf8', .5, coat=.1), mat('steel', '#c9d0d6', .34, .85)
    plate(w, h, .16, .1 * h, blue, parent=e, bev=.022, name='board')
    a = .0235 * h; L = .0464 * h; x1 = w / 2 - .012 * h; t_out, t_in = .57 * h, .332 * h
    out = [(-w / 2 + a, -h / 2 + a), (x1 - t_out, -h / 2 + a), (x1, 0), (x1 - t_out, h / 2 - a), (-w / 2 + a, h / 2 - a)]; xi = w / 2 - .248 * h
    ins = [(-w / 2 + a + L, -h / 2 + a + L), (xi - t_in, -h / 2 + a + L), (xi, 0), (xi - t_in, h / 2 - a - L), (-w / 2 + a + L, h / 2 - a - L)]
    o, n = rounded(out, .075 * h), rounded(ins, .05 * h)
    if way < 0: o, n = [(-x, y) for x, y in o][::-1], [(-x, y) for x, y in n][::-1]
    shape([o, n], white, .012, .004, at=(0, -.012, 0), parent=e, name='line')
    sq = .755 * h; cx = (-w / 2 + .19 * h + sq / 2) * way; tile = plate(sq, sq, .05, .19 * h, mat('tile' + key, TILE[key], .5, coat=.1), at=(cx, -.035, 0), parent=e, bev=.014, name=f'tile{i}')
    ic = {'book': (1.0, 0, 0), 'signs': (1.0, 0, 0), 'practice': (1.0, 0, 0), 'exam': (1.0, 0, 0), 'sim': (1.0, 0, 0), 'drive': (1.0, 0, 0)}[key]; iw = sq * ic[0] * (216 / 192 if key == 'sim' else 1); ih = sq * ic[0]; q = empty(f'icon{i}', (cx + ic[1] * sq, -.055, ic[2] * sq), parent=e); mesh(f'iconp{i}', [(-iw / 2, -.05, -ih / 2), (iw / 2, -.05, -ih / 2), (iw / 2, -.05, ih / 2), (-iw / 2, -.05, ih / 2)], [(0, 1, 2, 3)], mat('icon' + key, '#ffffff', .55, image=FILM + f'tex/sak-{key}.png', alpha=True), [(0, 0), (1, 0), (1, 1), (0, 1)], False, q)
    x0 = cx + way * (sq / 2); x2 = way * (xi - t_in * .62); mid = (x0 + x2) / 2; t = text(word, .50 * h, white, (mid, -.012, -.01 * h), TRA, .016, .005, space=1.30, parent=e, name=f'word{i}')
    bpy.context.view_layer.update(); span = (abs(x2 - x0) - .34 * h) * .895; t.location.x += (-.32, .14, -.43, .10, 0., .47)[i]
    if t.dimensions.x > span: t.scale = (span / t.dimensions.x,) * 3
    for z in (-.27 * h, .27 * h): plate(1.9, .30, .30, .08, steel, at=(0, .16, z), parent=e, bev=.03, name='clamp')
    return e

# ---- the car of the film, which drives along its own -Y; its wheels turn by themselves
def car(name, paint, lamps=0., plates=True, parent=None):
    from bil import parts_of, PLATES
    e = empty(name, parent=parent); body = empty(name + '-body', parent=e); wheels = []
    black, tyre, alloy = mat('gloss', '#1b222a', .12, coat=1.), mat('tyre', '#1d1f22', .75), mat('alloy', '#cdd2d7', .28, .9); lamp = mat('lamp' + str(lamps), '#f4f6f8', .15, coat=1., glow='#fff3dc', power=lamps); red = mat('tail', '#c22f2b', .28, coat=1., glow='#ff2a1c', power=.25 if lamps else .05); pa = mat('paint' + paint, paint, .30, coat=.85); trim = mat('trim', '#5b6067', .6)
    mats = {'paint': pa, 'plastic': trim, 'gloss': black, 'dark': tyre, 'glass': black, 'rubber': tyre, 'lamp': black, 'beam': lamp, 'glow': lamp, 'lens': black, 'tail': red, 'tailglow': red, 'mirror': alloy, 'plate': lamp}
    def made(pos, ix, m, nm, par):
        v = np.stack([pos[:, 1], -pos[:, 0], pos[:, 2]], 1); return mesh(nm, v.tolist(), ix.tolist(), m, parent=par)
    for p, pos, ix in parts_of('car')[1]:
        if 'wheel' in p:
            for k, (x, y) in enumerate(((1.33, .8), (1.33, -.8), (-1.35, .8), (-1.35, -.8))):
                if len(wheels) <= k: s = empty(f'{name}-steer{k}', (y, -x, .34), parent=e); wheels.append(empty(f'{name}-wheel{k}', parent=s))
                made(pos if y > 0 else pos * [1, -1, 1], ix if y > 0 else ix[:, ::-1], {'tyre': tyre, 'alloy': alloy, 'steel': alloy}[p['material']], 'wheel', wheels[k])
        elif p['material'] in mats:
            if p['material'] == 'plate' and plates: continue
            made(pos, ix, mats[p['material']], name + p['material'], body)
    if plates:
        for k in ('front', 'rear'):
            at, turn = PLATES[k]; q = mesh('plate', [(-.26, -.055, 0), (.26, -.055, 0), (.26, .055, 0), (-.26, .055, 0)], [(0, 1, 2, 3)], mat('plate', image=FILM + 'tex/plat.png', rough=.4), [(0, 0), (1, 0), (1, 1), (0, 1)], False, body); q.matrix_local = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(90 - (4 if k == 'front' else -6)), 4, 'X')
    return e, body, wheels

# ---- the light and the eye
def light(env=.8, sun=3., at=(-.55, -.75, 1.0), soft=9., tint='#fff6ea', turn=120, hdr='studio_small_09_2k.hdr', fill=None):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(LIGHT + hdr); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(turn)); co = t.nodes.new('ShaderNodeTexCoord'); t.links.new(co.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value = env
    if sun: l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = math.radians(soft); l.color = lin(tint); o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def eye(at, aim, wide=34., roll=0., size=(1080, 1920), stop=None, focus=None):
    """`wide` is the angle of the width of the picture."""
    s = bpy.context.scene; c = bpy.data.cameras.get('eye') or bpy.data.cameras.new('eye'); o = bpy.data.objects.get('eye')
    if not o: o = bpy.data.objects.new('eye', c); s.collection.objects.link(o)
    c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 18 / math.tan(math.radians(wide / 2)); c.clip_end = 2000; c.clip_start = .05; o.location = at; q = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y'); o.rotation_euler = (q @ Euler((0, 0, math.radians(roll))).to_quaternion()).to_euler(); s.camera = o
    if stop: c.dof.use_dof = True; c.dof.aperture_fstop = stop; c.dof.focus_distance = focus or (Vector(aim) - Vector(at)).length
    return o
def still(to, scale=50, samples=48, size=(1080, 1920), clear=True):
    s = bpy.context.scene; r = s.render; r.resolution_x, r.resolution_y = size; r.resolution_percentage = scale; r.film_transparent = clear; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPTIX'; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 24; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; r.filepath = to; bpy.ops.render.render(write_still=True)

# ---- movement: many pictures at once
def bake(o, path, frames, values, index=-1, kind='LINEAR'):
    """Sets a value for every picture. `values` is one row for each picture."""
    V = np.asarray(values, 'f4'); V = V[:, None] if V.ndim == 1 else V; a = o.animation_data or o.animation_data_create()
    if not a.action: a.action = bpy.data.actions.new(o.name)
    for j in range(V.shape[1]):
        c = a.action.fcurve_ensure_for_datablock(o, path, index=(index if index >= 0 else j) if (V.shape[1] > 1 or index >= 0) else 0); n = len(frames); c.keyframe_points.clear(); c.keyframe_points.add(n); co = np.empty(n * 2, 'f4'); co[::2] = frames; co[1::2] = V[:, j]; c.keyframe_points.foreach_set('co', co); c.keyframe_points.foreach_set('interpolation', [{'CONSTANT': 0, 'LINEAR': 1, 'BEZIER': 2}[kind]] * n); c.update()
def quats(R):
    """Turns (n, 3, 3) into quaternions that never jump."""
    q = np.array([Matrix(r.tolist()).to_quaternion()[:] for r in R]); 
    for i in range(1, len(q)):
        if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
    return q
def spring(t, f=2.6, damp=.42):
    """From 0 to 1 with one soft overshoot; t in seconds since the start."""
    t = np.maximum(t, 0); w0 = 2 * math.pi * f; wd = w0 * math.sqrt(1 - damp ** 2); return np.where(t <= 0, 0., 1 - np.exp(-damp * w0 * t) * (np.cos(wd * t) + damp / math.sqrt(1 - damp ** 2) * np.sin(wd * t)))
def ease(x): x = np.clip(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10)

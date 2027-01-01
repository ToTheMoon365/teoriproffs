# The phone: it falls round the signpost, and everything was an app all along. mobil.py sheet <from> <to> <step> <scale> <samples> <folder>
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from verktyg import *; from scipy_free import smooth, pchip; import time
#   with the word `kort` at the end it is the phone of the short film: smaller, so that there is room for the words, and with other pages and times.
SW, SH, SR = 4.5, 10., .60; KORT = 'kort' in sys.argv; SMALL = .92 if KORT else 1.
S0, LAND, ZOOM, GONE, SCREENS = (806, 832, 943, 960, 'rut/skarm-kort/0800.jpg') if KORT else (2404, 2432, 2671, 2688, 'rut/skarm/2398.jpg'); FR = np.arange(S0 - 4, GONE + 13); fl = FR.astype(float)
WIDE = 2 * math.degrees(math.atan(math.tan(math.radians(13.795 / 2)) / SMALL)); PX = 148.8 * SMALL; DOWN, SINKS = (100 / PX, .22) if KORT else (.672, .20)
TURNS = {'yaw': ((832, 0), (838, 0), (868, -21), (894, 5), (916, 18), (942, 0), (972, 0)), 'pitch': ((832, 0), (838, 0), (870, 6), (916, 7), (940, 0), (972, 0)), 'roll': ((832, 0), (838, 0), (868, -3), (916, 3), (938, 0), (972, 0))} if KORT else {'yaw': ((2432, 0), (2442, 0), (2486, -25), (2528, -13), (2560, 12), (2600, 25), (2640, 9), (2664, 0), (2700, 0)), 'pitch': ((2432, 0), (2442, 0), (2486, 7), (2560, 3), (2610, 8), (2656, 0), (2700, 0)), 'roll': ((2432, 0), (2442, 0), (2486, -3.2), (2560, 1.5), (2606, 3.2), (2652, 0), (2700, 0))}
def size(f):
    """How large the phone is, where 1 is its place when it lands."""
    f = np.asarray(f, float); t = np.clip((f - S0) / (LAND - S0), 0, 1); q = np.maximum(f - LAND, 0) / 60.; return np.where(f < LAND, np.exp(np.log(4.6) * (1 - t ** 1.9)), 1 - .045 * np.exp(-q * 10) * np.sin(q * 2 * math.pi * 3.6))
def ring(w0, h0, r0, w1, h1, r1, y0, y1, m, parent, name='ring'):
    """A frame that faces the eye, between an inner and an outer outline, from the depth y0 (front) to y1."""
    a, b = round_outline(w0, h0, r0, 16), round_outline(w1, h1, r1, 16); n = len(a); v = [(x, y0, z) for x, z in a] + [(x, y0, z) for x, z in b] + [(x, y1, z) for x, z in a] + [(x, y1, z) for x, z in b]; f = [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [(n + i, 3 * n + i, 3 * n + (i + 1) % n, n + (i + 1) % n) for i in range(n)] + [(2 * n + i, i, (i + 1) % n, 2 * n + (i + 1) % n) for i in range(n)]; o = mesh(name, v, f, m, parent=parent); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .7; return o
def phone(shown=True):
    g = empty('mobil'); glass, steel, back = mat('bezel', '#07090d', .22, coat=.6), mat('steel2', '#aab2bb', .30, .9), mat('back', '#1b2c46', .45, coat=.4); b = .135
    ring(SW, SH, SR, SW + 2 * b, SH + 2 * b, SR + b, -.012, .10, glass, g); ring(SW + 2 * b - .01, SH + 2 * b - .01, SR + b, SW + 2 * b + .07, SH + 2 * b + .07, SR + b + .035, .0, .36, steel, g, 'side'); plate(SW + 2 * b + .02, SH + 2 * b + .02, .05, SR + b, back, at=(0, .33, 0), parent=g, bev=.02, seg=16, name='rear'); bake(bpy.data.objects['rear'], 'hide_render', FR, (FR < LAND).astype(float), kind='CONSTANT')
    for z, h in ((1.9, .62), (.9, 1.05)): plate(.05, h, .13, .02, steel, at=(SW / 2 + b + .05, .12, z), parent=g, bev=.01, name='key')
    dot = lathe([(0, 0), (.080, 0)], glass, 48, g); dot.rotation_euler = (math.radians(90), 0, 0); dot.location = (0, -.006, SH / 2 - .20)
    if shown:
        m = mat('screen', '#000000', .1, new=True); t = m.node_tree; N, K = t.nodes, t.links; p = N['Principled BSDF']; i = N.new('ShaderNodeTexImage'); im = bpy.data.images.load(FILM + SCREENS); im.source = 'SEQUENCE'; i.image = im; i.image_user.use_auto_refresh = True; i.image_user.frame_start = 1; i.image_user.frame_offset = 0; i.image_user.frame_duration = 9999; i.extension = 'EXTEND'; K.new(i.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.; p.inputs['Specular IOR Level'].default_value = 0.; p.inputs['Coat Weight'].default_value = .16; p.inputs['Coat Roughness'].default_value = .03
        o = round_outline(SW + .01, SH + .01, SR, 16); mesh('screen', [(x, 0, z) for x, z in o], [tuple(range(len(o)))], m, [((x / SW + .5), (z / SH + .5)) for x, z in o], False, g); bake(bpy.data.objects['screen'], 'hide_render', FR, (FR < LAND).astype(float), kind='CONSTANT'); q = p.inputs.find('Coat Weight'); bake(t, f'nodes["{p.name}"].inputs[{q}].default_value', FR, .16 * (1 - ease((fl - ZOOM + 9) / 9.)))
    return g
def move(g):
    s = size(fl); yaw, pitch, roll = (smooth(pchip(np.array([a for a, _ in TURNS[w]], float), np.array([b for _, b in TURNS[w]], float), fl), 4 if KORT else 6) for w in ('yaw', 'pitch', 'roll'))
    bake(g, 'location', FR, np.stack([0 * s, 30. / s - 30., -DOWN - SINKS * ease((fl - LAND - 8) / 40.)], 1)); bake(g, 'rotation_euler', FR, np.radians(np.stack([pitch, roll, yaw], 1)))
def view():
    z = ease((fl - ZOOM) / (GONE - ZOOM + .0)) ** 1.25; near = 1.30 * SMALL; d = np.exp(np.log(30.) * (1 - z) + np.log(near) * z); x, zz = .4125, -DOWN - SINKS - 4.2; o = eye((0, -30, 0), (0, 0, 0), WIDE); o.rotation_euler = (math.pi / 2, 0, 0); m = 1 - (d - near) / (30. - near); bake(o, 'location', FR, np.stack([x * m, -d, zz * m], 1)); return o
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); fresh(); g = phone(); move(g); view(); light(.8, 1.9, at=(-.5, -.9, .8), soft=24.); w = mesh('wall', [(-30, 3.2, -30), (30, 3.2, -30), (30, 3.2, 30), (-30, 3.2, 30)], [(0, 1, 2, 3)], mat('wall', '#ffffff', 1.), smooth=False); w.is_shadow_catcher = True; bake(w, 'hide_render', FR, (FR < LAND - 8).astype(float), kind='CONSTANT'); bpy.data.objects['eye'].data.clip_start = .02; bpy.data.objects['sun'].visible_glossy = False
    from rita import draw; print('built', round(time.time() - t0, 1)); draw(A)

# The road of the logo as a ribbon that lies in the air: a mesh along a line, and a paint that lets it grow forward and melt away behind.
from verktyg import *
WIDE, THICK = 4.7, .30
def frames_of(P, up=(0, 0, 1), bank=None):
    """Forward, left and up for every point of a line."""
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; U0 = np.asarray(up, float) * np.ones_like(P); L = np.cross(U0, T); L /= np.linalg.norm(L, axis=1)[:, None]; U = np.cross(T, L)
    if bank is not None: c, s = np.cos(bank)[:, None], np.sin(bank)[:, None]; L, U = L * c + U * s, U * c - L * s
    return T, L, U
def paint(name='road', green=GREEN, navy=NAVY, glow=0.):
    """Its own units: u across in metres from the middle, v along in metres. Nodes `head` and `tail` say between which metres it is there, and `rim` and `rim2` whether these round ends have the dark edge too. It is thin towards its ends, so that nobody sees into it, and it is gone where `out` of the ribbon is below 0, which is inside a world."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, K = t.nodes, t.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = .42; p.inputs['Coat Weight'].default_value = .25; p.inputs['Coat Roughness'].default_value = .2
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; sep = N.new('ShaderNodeSeparateXYZ'); K.new(uv.outputs[0], sep.inputs[0]); u, v = sep.outputs[0], sep.outputs[1]
    def op(kind, a, b=None, c=None):
        n = N.new('ShaderNodeMath'); n.operation = kind
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: K.new(x, n.inputs[i])
        return n.outputs[0]
    au = op('ABSOLUTE', u); r = WIDE / 2; head, tail, rim, rim2 = (N.new('ShaderNodeValue') for _ in range(4))
    for n, name_, start in ((head, 'head', 1e5), (tail, 'tail', -1e5), (rim, 'rim', 1.), (rim2, 'rim2', 1.)): n.name = n.label = name_; n.outputs[0].default_value = start
    def own(name_): n = N.new('ShaderNodeAttribute'); n.attribute_type = 'GEOMETRY'; n.attribute_name = name_; return n.outputs['Fac']
    ahead, behind = op('SUBTRACT', v, op('SUBTRACT', head.outputs[0], r)), op('SUBTRACT', op('ADD', tail.outputs[0], r), v); over = op('MAXIMUM', ahead, behind); past = op('MAXIMUM', over, 0.); from_mid = lambda x: op('SQRT', op('ADD', op('MULTIPLY', u, u), op('MULTIPLY', x, x)))
    dash = op('MULTIPLY', op('LESS_THAN', au, .13), op('LESS_THAN', op('MODULO', op('ADD', v, 5200.), 5.2), 2.7)); edge = op('GREATER_THAN', au, r - .22)
    for way, k_ in ((ahead, rim), (behind, rim2)): edge = op('MAXIMUM', edge, op('MULTIPLY', op('GREATER_THAN', from_mid(op('MAXIMUM', way, 0.)), r - .22), k_.outputs[0]))
    def mix(f, a, b):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; K.new(f, n.inputs['Factor'])
        for s, x in ((n.inputs[6], a), (n.inputs[7], b)):
            if isinstance(x, tuple): s.default_value = (*x, 1)
            else: K.new(x, s)
        return n.outputs[2]
    colour = mix(edge, mix(dash, lin(green), lin('#ffffff')), lin(navy)); K.new(colour, p.inputs['Base Color'])
    thick = op('MAXIMUM', op('MINIMUM', op('DIVIDE', op('MULTIPLY', over, -1.), 9.), 1.), 0.); thick = op('MULTIPLY', op('MULTIPLY', thick, thick), op('SUBTRACT', 3., op('MULTIPLY', thick, 2.))); deep = op('GREATER_THAN', op('ADD', own('down'), op('ADD', op('MULTIPLY', thick, THICK * 1.06), .0715)), 0.)
    there = op('MULTIPLY', op('MULTIPLY', op('LESS_THAN', from_mid(past), r + .001), deep), op('GREATER_THAN', own('out'), 0.))
    K.new(there, p.inputs['Alpha']); bare = N.new('ShaderNodeValue'); bare.name = bare.label = 'plain'; bare.outputs[0].default_value = 0.; geo = N.new('ShaderNodeNewGeometry'); colour = mix(bare.outputs[0], colour, lin('#04805f')); colour = mix(geo.outputs['Backfacing'], colour, lin(navy)); K.new(colour, p.inputs['Base Color'])
    if glow: K.new(colour, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow
    return m, head.outputs[0], tail.outputs[0]
def ribbon(P, L, U, S, m, name='road', wide=WIDE, thick=THICK, bev=.07):
    """The top of it runs through the points."""
    w = wide / 2; sec = [(-w + bev, 0), (-w * .5, 0), (0, 0), (w * .5, 0), (w - bev, 0), (w - bev * .3, -bev * .3), (w, -bev), (w, -thick + bev), (w - bev, -thick), (-w + bev, -thick), (-w, -thick + bev), (-w, -bev), (-w + bev * .3, -bev * .3)]; k = len(sec); n = len(P)
    v = np.concatenate([P[:, None] + L[:, None] * np.array([a for a, _ in sec])[None, :, None] + U[:, None] * np.array([b for _, b in sec])[None, :, None]], 1).reshape(-1, 3); uv = np.stack([np.tile([a for a, _ in sec], n), np.repeat(S, k)], 1)
    f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n - 1) for j in range(k)]; o = mesh(name, v, f, m, uv); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(40)
    for name_, val in (('down', np.tile([b for _, b in sec], n)), ('out', np.ones(n * k))): o.data.attributes.new(name_, 'FLOAT', 'POINT').data.foreach_set('value', val.astype('f4'))
    return o

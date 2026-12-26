# Wurzelgrimm: knorriger Wurzelriese. Teile einzeln, damit das Spiel Kopf und Arme bewegen kann.
# python boss.py preview|bake
import sys; sys.path.insert(0, '.')
from lib import *
import json
s = reset(20, .1); rnd = random.Random(3); W = rnd.uniform
def ramp_mat(name, cols, scale, bump, stretch=(1, 1, 1), moss=None, glow=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; A = n.nodes.new; L = n.links.new; p = n.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = .8
    co = A('ShaderNodeTexCoord'); mp = A('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L(co.outputs['Object'], mp.inputs[0]); t = A('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .65; t.inputs['Distortion'].default_value = .6; L(mp.outputs[0], t.inputs['Vector'])
    r = A('ShaderNodeValToRGB'); e = r.color_ramp.elements; e.new(.5); h = lambda c: tuple(((c >> z & 255) / 255) ** 2.2 for z in (16, 8, 0)) + (1,)
    for i, c in enumerate(cols): e[i].position = .32 + .18 * i; e[i].color = h(c)
    L(t.outputs['Fac'], r.inputs[0]); out = r.outputs[0]; g = A('ShaderNodeNewGeometry')
    if moss:
        sp = A('ShaderNodeSeparateXYZ'); L(g.outputs['Normal'], sp.inputs[0]); a = A('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; L(sp.outputs[2], a.inputs[0]); a.inputs[1].default_value = .5; L(t.outputs['Fac'], a.inputs[2]); q = A('ShaderNodeMapRange'); q.inputs[1].default_value = moss[1]; q.inputs[2].default_value = moss[1] + .1; L(a.outputs[0], q.inputs[0]); mx = A('ShaderNodeMix'); mx.data_type = 'RGBA'; L(q.outputs[0], mx.inputs[0]); L(out, mx.inputs[6]); mx.inputs[7].default_value = h(moss[0]); out = mx.outputs[2]
    L(out, p.inputs['Base Color']); b = A('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .15; L(t.outputs['Fac'], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal'])
    if glow: # glühende Risse
        v = A('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = glow; L(co.outputs['Object'], v.inputs['Vector']); q = A('ShaderNodeMapRange'); q.inputs[1].default_value = .0; q.inputs[2].default_value = .055; q.inputs[3].default_value = 1; q.inputs[4].default_value = 0; L(v.outputs[0], q.inputs[0])
        t2 = A('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = .5; L(co.outputs['Object'], t2.inputs['Vector']); w = A('ShaderNodeMapRange'); w.inputs[1].default_value = .5; w.inputs[2].default_value = .6; L(t2.outputs['Fac'], w.inputs[0]); k = A('ShaderNodeMath'); k.operation = 'MULTIPLY'; L(q.outputs[0], k.inputs[0]); L(w.outputs[0], k.inputs[1]); k2 = A('ShaderNodeMath'); k2.operation = 'MULTIPLY'; L(k.outputs[0], k2.inputs[0]); k2.inputs[1].default_value = 2.2; p.inputs['Emission Color'].default_value = h(0xff3c08); L(k2.outputs[0], p.inputs['Emission Strength'])
    return m
BARK = ramp_mat('rinde', [0x2c1c22, 0x5b3d36, 0x93694c], 1.3, 1, (1, 1, .35), moss=(0x7f9434, .93), glow=1.0); ROOT = ramp_mat('wurzel', [0x3a2526, 0x6d4a3c, 0xa47a56], 1.6, .8, (1, 1, .5)); MOSS = ramp_mat('moos', [0x3f5a1e, 0x748f2c, 0xb5b545], 3.5, 1); BONE = ramp_mat('horn', [0xa98457, 0xdcc190, 0xfff0cc], 1.5, .3, (1, 1, .4)); IRON = ramp_mat('eisen', [0x3d3848, 0x6a6478, 0x9a93a4], 1.2, .5); EYE = mat('auge', 0xffa510, .4, 6); CORE = mat('kern', 0xff3c08, .4, 3); DARK = mat('dunkel', 0x14090f, .9)
PARTS = {}; CUR = None
def add(o, m=None):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    PARTS[CUR].append(o); return o
def part(n):
    global CUR; CUR = n; PARTS[n] = []
def blob(spec, m, vox=.13, disp=.35, ns=.8, ratio=.12):
    """Kugeln und Schläuche zu einem Körper verschmelzen"""
    obs = []
    for q in spec:
        if len(q) == 3: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=q[0]); o = bpy.context.object; o.scale = q[1]; o.rotation_euler = q[2]
        else: o = tube(q[0], q[1], m)
        obs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for a, b in (('REMESH', {'mode': 'VOXEL', 'voxel_size': vox}), ('SMOOTH', {'iterations': 3})): md = o.modifiers.new(a, a); [setattr(md, k, v) for k, v in b.items()]
    t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = ns; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = disp; d.mid_level = .5; q = o.modifiers.new('q', 'DECIMATE'); q.ratio = ratio
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.shade_smooth(); return add(bpy.context.object, m)
def tb(p, r, m): o = tube(p, r, m); o.data.bevel_resolution = 2; o.data.resolution_u = 4; return add(o)
def spike(p, d, l, w, m=BONE): d = Vector(d).normalized(); p = Vector(p); tb([p, p + d * l * .5 + Vector((0, 0, l * .06)), p + d * l + Vector((0, 0, l * .22))], [w, w * .62, .015], m)
# Blender: -y = zum Spieler
part('body')
blob([((0, 0, 2.7), (1.35, 1.0, 1.25), (0, 0, 0)), ((0, .1, 3.75), (1.75, 1.05, .95), (0, 0, 0)), ((0, 0, 1.6), (.95, .8, .8), (0, 0, 0)), ([(-.6, 0, 1.6), (-.85, -.1, .9), (-.95, -.25, .1)], [.6, .5, .62]), ([(.6, 0, 1.6), (.85, -.1, .9), (.95, -.25, .1)], [.6, .5, .62])], BARK)
for i in range(13): a = i / 13 * 6.28; x, y = math.cos(a), math.sin(a); sx = -1 if i % 2 else 1; tb([(sx * .85 + x * .3, y * .3 - .15, .55), (sx * .9 + x * .8, y * .7 - .2, .16), (sx * .95 + x * W(1.2, 1.7), y * W(.9, 1.4) - .2, .03)], [.2, .15, .03], ROOT)
for i in range(9): a = W(-2.6, -.5); q = 1.12; tb([(math.cos(a) * 1.55, math.sin(a) * 1.0, 4.1), (math.cos(a + .25) * 1.5 * q, math.sin(a + .25) * 1.12, 3), (math.cos(a + W(-.1, .6)) * 1.1, math.sin(a + .3) * 1.0, 1.7)], [.16, .13, .05], ROOT)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.42, location=(0, -1.0, 3.1)); add(bpy.context.object, CORE)
for i in range(8): a = i / 8 * 6.28; tb([(math.cos(a) * .72, -.86, 3.1 + math.sin(a) * .72), (math.cos(a + .5) * .52, -1.12, 3.1 + math.sin(a + .5) * .52), (math.cos(a + 1.1) * .2, -1.38, 3.1 + math.sin(a + 1.1) * .2)], [.15, .11, .03], ROOT)
bpy.ops.mesh.primitive_torus_add(major_radius=1.12, minor_radius=.17, major_segments=18, minor_segments=6, location=(0, 0, 1.95)); o = bpy.context.object; o.scale = (1, .86, 1.3); add(o, IRON)
part('head')
blob([((0, -.05, .35), (.82, .72, .72), (0, 0, 0)), ((0, -.55, .0), (.62, .5, .42), (0, 0, 0)), ((0, -.5, .72), (.78, .35, .2), (.3, 0, 0))], BARK, .09, .2, .6, .16)
for sx in (-1, 1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.2, location=(sx * .36, -.8, .42)); o = bpy.context.object; o.scale = (1.35, .7, .75); o.rotation_euler = (0, sx * .35, 0); add(o, EYE)
    tb([(sx * .08, -.98, .5), (sx * .4, -1.03, .68), (sx * .8, -.72, .92)], [.13, .16, .06], BARK)
    tb([(sx * .5, 0, .85), (sx * 1.1, .1, 1.35), (sx * 1.35, -.05, 2.15), (sx * 1.15, -.15, 2.9)], [.24, .2, .14, .02], BONE)
    tb([(sx * 1.1, .1, 1.4), (sx * 1.7, .1, 1.65), (sx * 2.05, 0, 2.2)], [.15, .11, .015], BONE); tb([(sx * 1.32, 0, 2), (sx * .95, .05, 2.4), (sx * .8, -.1, 2.8)], [.12, .08, .015], BONE)
    for k in range(2): spike((sx * (.2 + k * .22), -1.0, -.12), (0, -.3, -1 if k else .9), .38, .08)
for i in range(7): x = (i - 3) * .17; tb([(x, -.85, -.3), (x * 1.2, -.95, -.8), (x * 1.1 + W(-.1, .1), -.8, -1.25 - W(0, .4))], [.11, .09, .02], MOSS)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -.98, .02)); o = bpy.context.object; o.scale = (.62, .2, .2); add(o, DARK)
for sx, nm in ((-1, 'armL'), (1, 'armR')):
    part(nm); blob([([(0, 0, .1), (sx * .45, 0, -.9), (sx * .4, -.35, -2.3)], [.52, .42, .55]), ((sx * .4, -.45, -2.65), (.68, .62, .6), (0, 0, 0))], BARK, .11, .28, .7, .12)
    for k in range(4): tb([(sx * .4 + (k - 1.5) * .3, -.75, -2.75), (sx * .4 + (k - 1.5) * .34, -1.1, -3), (sx * .4 + (k - 1.5) * .28, -.95, -3.3)], [.19, .17, .1], ROOT)
    for k in range(3): tb([(sx * .1, .2 - k * .25, 0), (sx * .75, .1 - k * .2, -1), (sx * .5, -.2 - k * .2, -2.1)], [.13, .12, .05], ROOT)
    if sx > 0:
        tb([(.45, 1.3, -2.9), (.45, -.9, -2.9), (.45, -2.7, -2.75)], [.17, .19, .2], ROOT)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(.45, -2.6, -2.75)); o = bpy.context.object; o.scale = (1.25, 1.15, 2.3); md = o.modifiers.new('b', 'BEVEL'); md.width = .17; md.segments = 2; bpy.ops.object.convert(target='MESH'); add(o, IRON)
        for z in (-3.65, -1.85): bpy.ops.mesh.primitive_cube_add(size=1, location=(.45, -2.6, z)); o = bpy.context.object; o.scale = (1.42, 1.32, .26); md = o.modifiers.new('b', 'BEVEL'); md.width = .06; bpy.ops.object.convert(target='MESH'); add(o, mat('gold', 0xd8962e, .35, metal=.6))
for sx, nm in ((1, 'sh1'), (-1, 'sh2')):
    part(nm); blob([((0, 0, .1), (1.0, .95, .75), (0, 0, 0))], MOSS, .1, .3, .5, .2)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=8, radius=1.06, location=(0, 0, .2)); o = bpy.context.object; o.scale = (1, 1, .8); md = o.modifiers.new('w', 'WIREFRAME'); bpy.ops.object.modifier_remove(modifier='w'); add(o, IRON); o.location.z = -.12
    for (x, y, z, l) in [(.3, 0, .95, 1.3), (.95, 0, .4, 1.1), (.5, -.75, .45, .9), (.5, .7, .45, .8), (-.4, -.55, .75, .7)]: spike((sx * x * .8, y * .8, z * .75), (sx * x, y, z), l, .24)
POS = {'body': (0, 0, 0), 'head': (0, -.7, 4.5), 'armL': (-2.0, 0, 4.0), 'armR': (2.0, 0, 4.0), 'sh1': (1.75, .1, 4.35), 'sh2': (-1.75, .1, 4.35)}
def finish():
    R = {}
    for n, L in PARTS.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in L: o.select_set(True)
        bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = n; o.location = POS[n]; R[n] = o
        for p in o.data.polygons: p.use_smooth = True
    return R
R = finish(); print('Dreiecke', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in R.items()})
if sys.argv[1] == 'preview': bounce_floor(); camera(32, 9.5, 700, 640, (0, 0, 3)); render(OUT + 'boss.png')
else:
    bounce_floor(); im = bpy.data.images.new('bake', 1536, 1536, float_buffer=True); bpy.ops.object.select_all(action='DESELECT')
    for o in R.values():
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='bake'); o.select_set(True)
        for m in o.data.materials:
            if 'BK' not in m.node_tree.nodes: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 'BK'; t.image = im; m.node_tree.nodes.active = t
    bpy.context.view_layer.objects.active = R['body']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.update()
    s.cycles.samples = 24; s.render.bake.margin = 6; bpy.ops.object.bake(type='COMBINED'); s.render.image_settings.color_mode = 'RGB'; im.save_render(OUT + 'bossTex.png', scene=s); D = {}
    for n, o in R.items():
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data; key = {}; V = []; I = []
        for t in me.loop_triangles:
            for li, vi in zip(t.loops, t.vertices):
                c = me.vertices[vi].co; q = (round(c.x, 3), round(c.z, 3), round(-c.y, 3), round(uv[li].uv[0], 4), round(uv[li].uv[1], 4))
                if q not in key: key[q] = len(V); V.append(q)
                I.append(key[q])
        p = POS[n]; D[n] = {'v': V, 'i': I, 'p': [p[0], p[2], -p[1]]}
    json.dump(D, open(OUT + 'boss.json', 'w')); print('gebacken')

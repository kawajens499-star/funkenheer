# Hindernisse: Palisade (ganz/zerstört), Sperre, Sägeblatt, Felsbrocken, Feuerrost
import sys; sys.path.insert(0, '.')
from lib import *
s = reset(20); F = bounce_floor(); os.makedirs(OUT + 'fig', exist_ok=True)
def clear():
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE', 'EMPTY') and o != F: bpy.data.objects.remove(o)
def put(prim, m, loc, rot=(0, 0, 0), scale=(1, 1, 1), bev=0, **kw):
    if prim == 'cube': kw['size'] = 1
    getattr(bpy.ops.mesh, f'primitive_{prim}_add')(location=loc, rotation=rot, **kw); o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if bev: d = o.modifiers.new('b', 'BEVEL'); d.width = bev; d.segments = 2
    return o
wood = mat('holz', 0x6b3f22, .7, col2=0xa06a3a, noise=.4, noise_scale=3); wood2 = mat('holz2', 0x52301f, .7, col2=0x84532f, noise=.4, noise_scale=3); tip = mat('spitze', 0xe3b98a, .7); iron = mat('eisen', 0x4a4560, .35, metal=.7, col2=0x7d778f, noise=.1); red = mat('rot', 0xa3121f, .6, col2=0xd8323a, noise=.2); bone = mat('knochen', 0xf5e6c4, .6); stone = mat('stein', 0x6f6476, .85, col2=0xaa9c98, noise=.7, noise_scale=2.2); glow = mat('glut', 0xff5a14, .4, 6)
def log(x, h, r, y=0, m=None, lean=0): put('cylinder', m or random.choice((wood, wood2)), (x, y, h / 2), (lean, 0, 0), vertices=9, radius=r, depth=h); put('cone', tip, (x, y - math.sin(lean) * h * .5, h + r * 1.1 * .9), (lean, 0, 0), vertices=9, radius1=r, depth=r * 2.4)
def spike(x, z, l=.9): put('cone', bone, (x, -.3 - l / 2, z), (math.radians(100), 0, 0), vertices=7, radius1=.11, depth=l)
def skull(x, z, y=-.45, k=1): put('uv_sphere', bone, (x, y, z), scale=(.3 * k, .26 * k, .32 * k)); [put('uv_sphere', glow, (x + d * k, y - .22 * k, z + .02), radius=.075 * k) for d in (-.11, .11)]
def shot(n, i, pitch, size, px, z=0): camera(pitch, size, px, px, (0, 0, z)); render(f'{OUT}fig/item-{n}-{i:02d}.png')
job = sys.argv[1]; random.seed(3)
if job == 'fort':
    for broken in (0, 1):
        clear(); random.seed(4)
        for i in range(26):
            x = -5.2 + i * .416
            if abs(x) < 1.7: continue
            log(x, random.uniform(2.6, 3.4) * (.45 if broken and abs(x) < 3.4 else 1), .23, random.uniform(-.06, .06), lean=random.uniform(-.25, .25) if broken else 0)
        for s2 in (-1, 1):
            if broken: log(s2 * 1.95, 2.2, .36, -.1, wood2, .2 * s2); continue
            log(s2 * 1.95, 5, .36, -.1, wood2); put('cube', red, (s2 * 3.4, -.32, 2.1), scale=(.9, .05, 1.7)); skull(s2 * 3.4, 2.2); put('cube', iron, (s2 * 1.95, -.1, 3.2), scale=(.9, .9, .16))
            for z in (1.0, 2.4): put('cube', iron, (s2 * 3.5, -.28, z), scale=(3.4, .08, .16))
            put('cylinder', iron, (s2 * 1.95, -.1, 5.5), vertices=8, radius=.42, depth=.35); put('uv_sphere', glow, (s2 * 1.95, -.1, 5.8), radius=.32)
            for z in (.9, 1.8): spike(s2 * 2.8, z); spike(s2 * 4.5, z)
        if not broken:
            for i in range(8): put('cube', (wood, wood2)[i % 2], (-1.4 + i * .4, -.1, 1.7), scale=(.39, .22, 3.4), bev=.04)
            for z in (.7, 1.9, 3): put('cube', iron, (0, -.26, z), scale=(3.3, .1, .22))
            for x in (-1.1, 1.1):
                for z in (.7, 1.9, 3): put('uv_sphere', iron, (x, -.34, z), radius=.11)
            put('cylinder', wood2, (0, -.1, 4.1), (0, math.pi / 2, 0), vertices=9, radius=.3, depth=4.4); skull(0, 4.2, -.5, 2.1)
            for s2 in (-1, 1): t = tube([(s2 * .5, -.5, 4.3), (s2 * 1.2, -.5, 4.6), (s2 * 1.5, -.6, 5.6)], [.2, .15, .02], bone)
        else:
            for i in range(9): put('cube', (wood, wood2)[i % 2], (random.uniform(-1.8, 1.8), random.uniform(-1.2, .3), .2), (random.uniform(-.2, .2), random.uniform(-.3, .3), random.uniform(0, 3)), (.39, 2.2, .2))
        shot('fort', broken, 44, 13, 832, 1.5)
if job == 'small':
    clear()
    for i in range(10): log(-2.0 + i * .44, random.uniform(1.0, 1.5), .22, random.uniform(-.05, .05))
    put('cube', iron, (0, -.28, .55), scale=(4.4, .09, .17)); put('cube', wood2, (0, -.3, 1.0), scale=(4.5, .14, .2))
    for i in range(6): spike(-1.9 + i * .76, .75 + (i % 2) * .3, .8)
    skull(0, .95, -.5, 1.35); shot('fence', 0, 44, 5.6, 400, .4)
    clear(); steel = mat('stahl', 0xb9bdd0, .25, metal=.9, col2=0xe8ecff, noise=.05); dark = mat('dunkel', 0x3a3348, .5, metal=.6); N = 12
    v = [(0, 0, 0)]; f = []
    for i in range(N):
        a0, a1, a2 = [(i + k) / N * math.tau for k in (0, .75, .82)]; v += [(math.cos(a0) * .98, math.sin(a0) * .98, 0), (math.cos(a1) * 1.42, math.sin(a1) * 1.42, 0), (math.cos(a2) * .98, math.sin(a2) * .98, 0)]
    for i in range(3 * N): f.append((0, 1 + i, 1 + (i + 1) % (3 * N)))
    me = bpy.data.meshes.new('b'); me.from_pydata(v, [], f); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); o.location.z = .3; me.materials.append(steel); d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .1
    put('torus', red, (0, 0, .36), major_radius=.72, minor_radius=.07); put('cylinder', dark, (0, 0, .38), vertices=8, radius=.34, depth=.24, scale=(1, 1, 1), bev=.04); put('uv_sphere', mat('nabe', 0xffc23a, .3, metal=.8), (0, 0, .5), radius=.15)
    for i in range(6): put('uv_sphere', dark, (math.cos(i * 1.047) * .5, math.sin(i * 1.047) * .5, .36), radius=.06)
    shot('saw', 0, 90, 3.2, 288)
    clear(); put('cube', dark, (0, 0, .06), scale=(1.9, 1.5, .12), bev=.05); put('cube', glow, (0, 0, .1), scale=(1.6, 1.2, .08))
    for i in range(6): put('cube', iron, (-.75 + i * .3, 0, .16), scale=(.12, 1.4, .1))
    shot('grate', 0, 90, 2.4, 192)
if job == 'rock':
    clear(); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.25); o = bpy.context.object; o.data.materials.append(stone); from mathutils import noise
    for v in o.data.vertices: n = noise.noise(v.co * 1.1); v.co *= 1 + .28 * n + .1 * noise.noise(v.co * 3)
    for p in o.data.polygons: p.use_smooth = False
    moss = mat('moos', 0x5f7a26, .9, col2=0x9aa83c, noise=.4)
    for k in ((.3, .9, .6), (-.8, -.4, .7), (.4, -.8, -.7), (-.3, .5, -1)): d = Vector(k).normalized() * 1.0; q = put('uv_sphere', moss, d, scale=(.5, .5, .5)); q.parent = o
    o.location.z = 1.2; n = stone.node_tree; [setattr(x, 'name', x.name) for x in n.nodes]; g = [x for x in n.nodes if x.type == 'NEW_GEOMETRY'][0]; tc = n.nodes.new('ShaderNodeTexCoord'); t = [x for x in n.nodes if x.type == 'TEX_NOISE'][0]; n.links.new(tc.outputs['Object'], t.inputs['Vector'])
    for i in range(10): o.rotation_euler.x = i / 10 * math.tau; bpy.context.view_layer.update(); shot('rock', i, 48, 3.8, 260, 1.2)
# Neue Hindernisse für Dorf und Friedhof
if job == 'neu':
    clear(); bark = mat('rinde', 0x5a3c28, .85, col2=0x7d5838, noise=.18, noise_scale=1.4); cutm = mat('schnitt', 0xe8c184, .8, col2=0xc99654, noise=.3)
    L = 4.4; o = put('cylinder', bark, (0, 0, .62), (0, math.pi / 2, 0), vertices=14, radius=.62, depth=L, bev=.05); parts = [o]
    for sd in (-1, 1): parts.append(put('cylinder', cutm, (sd * (L / 2 + .02), 0, .62), (0, math.pi / 2, 0), vertices=14, radius=.55, depth=.05))
    for x, a in ((-1.5, .4), (-.4, 2.2), (.7, 4.1), (1.6, 5.4), (0.2, 3.2)): parts.append(put('cylinder', bark, (x, math.cos(a) * .7, .62 + math.sin(a) * .7), (a + math.pi / 2, 0, 0), vertices=7, radius=.13, depth=.42))
    piv = bpy.data.objects.new('p', None); bpy.context.scene.collection.objects.link(piv); piv.location = (0, 0, .62); bpy.context.view_layer.update()
    for p in parts: p.parent = piv; p.matrix_parent_inverse = piv.matrix_world.inverted()
    for i in range(6): piv.rotation_euler.x = i / 6 * math.tau; bpy.context.view_layer.update(); shot('log', i, 46, 5.4, 380, .6)
    def kit(f, loc, k, rz=0):
        ob, _ = load(find(f)); r = [x for x in ob if x.parent is None][0]; r.location = loc; r.scale = (k,) * 3; r.rotation_mode = 'XYZ'; r.rotation_euler = (0, 0, rz); bpy.context.view_layer.update()
    clear() # Mitteltrenner Dorf: Baumstämme gestapelt, Blick entlang der Laufrichtung
    for x, z in ((-.3, .32), (.3, .32), (0, .84)): put('cylinder', bark, (x, 0, z), (math.pi / 2, 0, 0), vertices=10, radius=.32, depth=2.9); put('cylinder', cutm, (x, -1.47, z), (math.pi / 2, 0, 0), vertices=10, radius=.28, depth=.05)
    shot('stamm', 0, 46, 4.2, 300, .5)
    clear(); stm = mat('grst', 0x565a6c, .85, col2=0x7d8192, noise=.2, noise_scale=1.5); moss = mat('moos2', 0x4e5c55, .9, col2=0x6d7f6c, noise=.2, noise_scale=1.5)
    for i in range(3): put('cube', stm if i != 1 else moss, (0, -1 + i, .42), (0, 0, random.uniform(-.06, .06)), (.85, .94, .84), bev=.1)
    shot('mauer', 0, 46, 4.2, 300, .5)
    clear() # Wegweiser: Schild = sicher, Schädel = Gefahr
    for n, col in (('sicher', 0x2f8fb5), ('gefahr', 0xb51f33)):
        clear(); put('cylinder', wood2, (0, .1, 1.1), vertices=9, radius=.13, depth=2.2); b = put('cube', mat('b' + n, col, .6, col2=0xffffff if 0 else col, noise=.2), (0, 0, 1.9), scale=(1.9, .16, 1.5), bev=.09); put('cube', wood, (0, .06, 1.9), scale=(2.15, .14, 1.75), bev=.09)
        w = mat('weiss', 0xfff2dc, .5)
        if n == 'gefahr':
            put('uv_sphere', w, (0, -.12, 2.02), scale=(.46, .16, .42)); put('cube', w, (0, -.12, 1.58), scale=(.5, .2, .3), bev=.06)
            for d in (-.18, .18): put('uv_sphere', mat('aug', 0x3a0810, .9), (d, -.28, 1.98), scale=(.12, .06, .14))
        else: # Schild
            P2 = [(-.5, 2.45), (0, 2.55), (.5, 2.45), (.5, 1.95), (.3, 1.6), (0, 1.32), (-.3, 1.6), (-.5, 1.95)]; me = bpy.data.meshes.new('sch'); me.from_pydata([(x, y, z - .02) for y in (-.2, -.05) for x, z in P2], [], [tuple(range(8)), tuple(range(15, 7, -1))] + [(i, i + 8, (i + 1) % 8 + 8, (i + 1) % 8) for i in range(8)]); me.materials.append(w); link('sch', me) if 'link' in globals() else bpy.context.scene.collection.objects.link(bpy.data.objects.new('sch', me)); put('cube', mat('b2', 0x2f8fb5, .6), (0, -.22, 1.95), scale=(.13, .06, .85)); put('cube', mat('b2', 0x2f8fb5, .6), (0, -.22, 2.08), scale=(.7, .06, .13))
        shot(n, 0, 40, 3.2, 260, 1.4)

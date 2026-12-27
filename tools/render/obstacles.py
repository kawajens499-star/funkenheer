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

if job == 'mehr':
    ice = mat('eisblock', 0x7fd8ff, .12, .35, col2=0xd8f6ff, noise=.15, noise_scale=1.2); ice2 = mat('eis2', 0x3fa8e8, .12, .6)
    clear(); from figures import giant; arm, a, o = giant(); q = arm
    while q.parent: q = q.parent
    q.scale = (1.25,) * 3; pose(arm, a['2H_Melee_Idle'], 3)
    g = bpy.data.materials.new('glas'); g.use_nodes = True; n = g.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.35, .8, 1, 1); b.inputs['Roughness'].default_value = .08; b.inputs['Alpha'].default_value = .2; b.inputs['Emission Color'].default_value = (.2, .6, .9, 1); b.inputs['Emission Strength'].default_value = .25
    from mathutils import noise as ns
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.75, location=(0, 0, 1.6)); k = bpy.context.object; k.scale = (1, .8, 1.15); k.data.materials.append(g)
    for v in k.data.vertices: v.co *= 1 + .3 * ns.noise(v.co * 1.4)
    d = k.modifiers.new('d', 'DECIMATE'); d.ratio = .35
    for i in range(16): w = i / 16 * 6.283; l = random.uniform(.9, 2.2) * (.55 if math.sin(w) < -.2 else 1.1); put('cone', random.choice((ice, ice2)), (math.cos(w) * 1.55, math.sin(w) * 1.2, l * .3), (math.sin(w) * -.5, math.cos(w) * .5, 0), vertices=5, radius1=.42, radius2=0, depth=l)
    shot('eis', 0, 44, 6.4, 460, 1.4)
    clear(); br = mat('ramm', 0x6e4426, .8, col2=0x9a6638, noise=.25, noise_scale=2)
    put('cylinder', br, (0, 0, .95), (math.pi / 2, 0, 0), vertices=14, radius=.5, depth=5); put('cone', iron, (0, 2.95, .95), (-math.pi / 2, 0, 0), vertices=10, radius1=.62, radius2=.2, depth=.95); put('cylinder', iron, (0, 2.4, .95), (math.pi / 2, 0, 0), vertices=14, radius=.6, depth=.4)
    for y in (-1.8, -.5, .9): put('torus', iron, (0, y, .95), (math.pi / 2, 0, 0), major_radius=.52, minor_radius=.07); put('cylinder', wood2, (0, y + .3, .9), (0, math.pi / 2, 0), vertices=8, radius=.1, depth=3)
    for s2 in (-1, 1): tube([(s2 * .2, 2.9, 1.3), (s2 * .85, 2.7, 1.5), (s2 * .95, 3.3, 1.3)], [.18, .13, .02], bone)
    shot('ramme', 0, 57, 6.6, 460, .8)
    clear()
    for x in (-1, 1):
        for y in (-.8, .8): put('cube', wood2, (x, y, 1), scale=(.2, .2, 2.1), bev=.03)
    for z in (.1, 2.05): put('cube', wood, (0, 0, z), scale=(2.3, 1.9, .18), bev=.04)
    for i in range(5):
        for y in (-.85, .85): put('cylinder', iron, (-.66 + i * .33, y, 1), vertices=8, radius=.055, depth=1.9)
    for y in (-.4, 0, .4):
        for x in (-1.02, 1.02): put('cylinder', iron, (x, y, 1), vertices=8, radius=.055, depth=1.9)
    shot('kaefig', 0, 44, 3.8, 300, 1)
if job == 'icon': # Symbole fürs Menü
    def kit(f, k, rot, loc=(0, 0, 0)):
        ob, _ = load(find(f)); r = [x for x in ob if x.parent is None][0]; r.scale = (k,) * 3; r.rotation_mode = 'XYZ'; r.rotation_euler = rot; r.location = loc; bpy.context.view_layer.update(); return ob
    F.hide_render = True
    def ico(n, size, z, pitch=14): camera(pitch, size, 256, 256, (0, 0, z)); render(f'{OUT}icon-{n}.png')
    gold = mat('gold2', 0xffb41e, .3, metal=.3, emit=.25)
    clear(); put('cylinder', gold, (0, 0, 1), (math.pi / 2, 0, .35), vertices=32, radius=1, depth=.28, bev=.06); put('torus', gold, (.05, -.14, 1), (math.pi / 2, 0, .35), major_radius=.82, minor_radius=.07); put('cone', mat('funke', 0xff6a1a, .4, .8), (.06, -.2, 1), (0, 0, .35), scale=(.5, .3, .62), vertices=4, radius1=.8, depth=1.3); ico('muenze', 2.35, 1)
    clear(); [x.data.materials.clear() or x.data.materials.append(mat('schildblau', 0x1a9fd0, .45, col2=0x35c4ea, noise=.1)) for x in kit('shield_square_color.gltf', 1.55, (0, 0, math.pi + .1), (0, .25, 1)) if x.type == 'MESH']; put('uv_sphere', gold, (0, -.02, 1.35), radius=.3); kit('sword_1handed.gltf', 1.25, (0, math.radians(42), 0), (-.75, -.35, .2)); kit('sword_1handed.gltf', 1.25, (0, math.radians(-42), 0), (.75, -.4, .2)); ico('lager', 3.3, 1)
    clear(); pg = mat('papier', 0xf2d9a0, .85, col2=0xd9b56e, noise=.2, noise_scale=2)
    for i in range(3): put('cube', pg, (-.72 + i * .72, .1 * (i % 2), 1), (0, 0, (.35, -.35, .35)[i]), (.78, .05, 1.7))
    for i in range(5): put('cube', mat('weg', 0xa8552a, .8), (-.75 + i * .3, -.12 - .05 * (i % 2), .55 + i * .17), (0, -.5, 0), (.2, .06, .09))
    for r in (.75, -.75): put('cube', red, (.72, -.2, 1.45), (0, r, 0), (.5, .08, .13))
    ico('karte', 2.6, 1)
    clear(); kit('trunk_large_A.gltf.glb', 1.0, (0, 0, -.45)); ico('truhe', 2.8, .7, 24)
    clear(); put('cylinder', wood2, (-.65, 0, 1), vertices=9, radius=.09, depth=2.6); f = put('cube', red, (.12, 0, 1.6), scale=(1.4, .08, 1.0)); skull(.1, 1.6, -.12, .8); ico('fahne', 2.8, 1)
    clear(); put('uv_sphere', mat('kopf', 0xffe9b8, .5), (0, 0, 1.15), scale=(.85, .7, .75)); put('cube', mat('kopf', 0xffe9b8, .5), (0, -.1, .5), scale=(.85, .7, .5), bev=.1)
    for d in (-.33, .33): put('uv_sphere', mat('hohl', 0x2a0d18, .9), (d, -.6, 1.1), scale=(.22, .14, .26))
    for d in (-.2, 0, .2): put('cube', mat('hohl', 0x2a0d18, .9), (d, -.48, .42), scale=(.05, .1, .3))
    ico('schaedel', 2.3, .95)

if job == 'app': # App-Symbol: Rammbock schräg von vorn
    F.hide_render = True; clear(); br = mat('ramm2', 0x8a5228, .75, col2=0xb87840, noise=.25, noise_scale=2); iron = mat('stahl', 0x5a6480, .32, metal=.55); gold = mat('gold3', 0xffb41e, .3, metal=.3, emit=.2)
    def P(p, m, y, r, d, **k): put(p, m, (0, y, 0), (math.pi / 2, 0, 0), **k)
    put('cylinder', br, (0, 1.6, 0), (math.pi / 2, 0, 0), vertices=18, radius=.95, depth=5)
    put('cylinder', iron, (0, -.9, 0), (math.pi / 2, 0, 0), vertices=18, radius=1.06, depth=.7, bev=.08); put('cone', iron, (0, -1.75, 0), (math.pi / 2, 0, 0), vertices=18, radius1=1.0, radius2=.45, depth=1.05); put('uv_sphere', iron, (0, -2.25, 0), scale=(.5, .42, .5))
    put('torus', gold, (0, -.55, 0), (math.pi / 2, 0, 0), major_radius=1.07, minor_radius=.13)
    for s2 in (-1, 1):
        tube([(s2 * .75, -.9, .5), (s2 * 1.9, -1.0, 1.15), (s2 * 2.45, -1.5, .5), (s2 * 1.95, -2.3, .15), (s2 * 1.6, -2.75, .7)], [.42, .4, .3, .17, .02], bone); put('uv_sphere', mat('auge', 0xffd23a, .4, 1.6), (s2 * .42, -1.75, .52), scale=(.2, .14, .15)); put('cube', mat('braue', 0x2c3044, .4, metal=.4), (s2 * .45, -1.86, .74), (0, s2 * -.45, 0), (.62, .3, .16), bev=.05)
    o = bpy.data.objects['c'] if 'c' in bpy.data.objects else None
    camera(24, 6.1, 512, 512, (0, -1.2, .15)); render(f'{OUT}app.png')

if job == 'ziel':  # Bogen am Ende normaler Level und das Lager dahinter
    tuch, gold, holz = mat('zieltuch', 0x18a7d8, .7, col2=0x0f7fb4, noise=.2), mat('zielgold', 0xffc42e, .4), mat('zielholz', 0x7a4a28, .7, col2=0xa06a3a, noise=.4, noise_scale=3)
    clear()
    for s in (-1, 1):
        put('cylinder', holz, (s * 5, 0, 2.6), vertices=14, radius=.24, depth=5.2); put('uv_sphere', gold, (s * 5, 0, 5.3), radius=.34)
        for z in (.5, 4.2): put('torus', gold, (s * 5, 0, z), major_radius=.27, minor_radius=.07)
        o, _ = load(find('flag_blue.gltf')); r = [x for x in o if x.parent is None][0]; r.location = (s * 5, 0, 5.2); r.scale = (3.4,) * 3
    put('cylinder', holz, (0, 0, 4.75), (0, math.pi / 2, 0), vertices=12, radius=.13, depth=10)
    for i in range(20): x = -4.75 + i * .5; l = 1.15 + .35 * abs(x) / 5 + (.16 if i % 2 else 0); put('cube', tuch if i % 4 < 2 else gold, (x, -.12 + .05 * math.sin(i * 1.3), 4.7 - l / 2), scale=(.5, .07, l), bev=.02)
    shot('ziel', 0, 44, 11.6, 720, 2.6)
# Rollender Baumstamm, leicht schräg gelegt, damit man eine Schnittfläche sieht
if job == 'rolle':
    clear(); from mathutils import Matrix; R = .66; parts = baumstamm(4.3, R); piv = bpy.data.objects.new('p', None); bpy.context.scene.collection.objects.link(piv)
    for q in parts: q.parent = piv
    for i in range(10): piv.matrix_world = Matrix.Translation((0, 0, R)) @ Matrix.Rotation(math.radians(13), 4, 'Z') @ Matrix.Rotation(i / 10 * math.tau, 4, 'X'); bpy.context.view_layer.update(); shot('log', i, 46, 5.4, 380, .6)

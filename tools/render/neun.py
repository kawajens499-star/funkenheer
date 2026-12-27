# Die neun späten Sachen: Bierfass, Suppenkessel, Kriegshorn, Fallgitter, Pendelaxt, Bodenplatte, Zugbrücke, Sturmreiter, Balliste
import sys; sys.path.insert(0, '.')
from orte import *
from mathutils import noise as ns
s = reset(20); F = bounce_floor(); os.makedirs(OUT + 'fig', exist_ok=True)
def put(prim, m, loc, rot=(0, 0, 0), scale=(1, 1, 1), bev=0, **kw):
    if prim == 'cube': kw['size'] = 1
    getattr(bpy.ops.mesh, f'primitive_{prim}_add')(location=loc, rotation=rot, **kw); o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if bev: d = o.modifiers.new('b', 'BEVEL'); d.width = bev; d.segments = 2
    if prim in ('uv_sphere', 'cylinder', 'torus', 'cone'): bpy.ops.object.shade_auto_smooth(angle=.7)
    return o
def kit(f, loc, k, rot=(0, 0, 0)):
    ob, _ = load(find(f)); r = [x for x in ob if x.parent is None][0]; r.location = loc; r.scale = (k,) * 3; r.rotation_mode = 'XYZ'; r.rotation_euler = rot; bpy.context.view_layer.update(); return ob
def shot(n, i, pitch, size, px, z=0): camera(pitch, size, px, px, (0, 0, z)); render(f'{OUT}fig/item-{n}-{i:02d}.png')
wood = mat('holz', 0x7a4a28, .75, col2=0xa9703e, noise=.35, noise_scale=3); wood2 = mat('holz2', 0x5a3722, .8, col2=0x84532f, noise=.35, noise_scale=3); iron = mat('eisen', 0x4a4560, .35, metal=.7, col2=0x7d778f, noise=.1); steel = mat('stahl', 0xb9bdd0, .22, metal=.85, col2=0xe8ecff, noise=.05)
gold = mat('gold', 0xffb41e, .3, metal=.35, emit=.2); red = mat('rot', 0xa3121f, .6, col2=0xd8323a, noise=.15); weiss = mat('schaum', 0xfff6e2, .8, .15); bier = mat('bier', 0xffa31a, .15, .5); bone = mat('knochen', 0xf5e6c4, .6); glut = mat('glut', 0xff5a14, .4, 6); kupfer = mat('kupfer', 0xb5562a, .3, metal=.7, col2=0xe08a4a, noise=.08)
job = sys.argv[1]; random.seed(3)
if job == 'bier': # liegendes Fass auf Bock, Zapfhahn nach vorn, überschäumender Krug davor
    for x in (-.75, .75): put('cube', wood2, (x, 0, .28), (0, .0, 0), (.2, 1.7, .5), .04)
    for i in range(16):
        a = i / 16 * math.tau; put('cube', (wood, wood2)[i % 2], (math.cos(a) * .98, 0, 1.4 + math.sin(a) * .98), (0, -a, 0), (.16, 1.9, .39), .03)
    put('cylinder', wood, (0, -.86, 1.4), (math.pi / 2, 0, 0), vertices=24, radius=.94, depth=.14)
    for y in (-.8, -.3, .35, .85): put('torus', iron, (0, y, 1.4), (math.pi / 2, 0, 0), major_radius=1.07, minor_radius=.06)
    put('cylinder', gold, (0, -1.08, 1.0), (math.pi / 2, 0, 0), vertices=10, radius=.1, depth=.4); put('cylinder', gold, (0, -1.25, .92), vertices=10, radius=.09, depth=.3); put('cube', gold, (0, -1.12, 1.24), scale=(.34, .08, .1), bev=.03)
    put('cylinder', wood, (0, -1.5, .5), vertices=14, radius=.36, depth=.72); [put('torus', gold, (0, -1.5, z), major_radius=.37, minor_radius=.045) for z in (.24, .72)]; put('torus', gold, (.45, -1.5, .5), (math.pi / 2, 0, 0), major_radius=.2, minor_radius=.055)
    for i in range(9): w = i * 2.4; put('uv_sphere', weiss, (math.cos(w) * .22 * (i > 0), -1.5 + math.sin(w) * .22 * (i > 0), .92 + (.12 if i == 0 else 0)), radius=.19)
    put('uv_sphere', weiss, (-.3, -1.68, .74), scale=(.1, .1, .22)); put('cylinder', gold, (0, -.95, 1.75), (math.pi / 2, 0, 0), vertices=20, radius=.27, depth=.08); shot('bier', 0, 40, 4.6, 380, .9)
if job == 'kessel': # Suppenkessel über der Glut, mit Kelle und Dampf-freiem Rand
    for i in range(7): a = i / 7 * math.tau; put('cylinder', wood2, (math.cos(a) * .55, math.sin(a) * .55, .16), (math.pi / 2 - .25, 0, a + math.pi / 2), vertices=8, radius=.12, depth=1.1)
    for i in range(6): a = i / 6 * math.tau + .3; put('uv_sphere', glut, (math.cos(a) * .42, math.sin(a) * .42, .22), radius=.17)
    o = put('uv_sphere', kupfer, (0, 0, 1.15), scale=(1.12, 1.12, .92), segments=32, ring_count=16)
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .72], context='VERTS'); bm.to_mesh(o.data); bm.free(); put('torus', kupfer, (0, 0, 1.72), major_radius=.95, minor_radius=.11); suppe = mat('suppe', 0xff8a1e, .2, .55, col2=0xffc04a, noise=.1); put('cylinder', suppe, (0, 0, 1.76), vertices=28, radius=.88, depth=.1)
    for x, y, c in ((-.4, .2, 0xe8412c), (.25, .4, 0x7fb63a), (.1, -.35, 0xfff1c8), (-.2, -.15, 0x7fb63a), (.5, -.1, 0xe8412c), (-.55, -.3, 0xfff1c8)): put('cube', mat('stk%x' % c, c, .6), (x, y, 1.83), (random.random(), random.random(), random.random()), (.19, .19, .19), .03)
    for a in (0, 2.09, 4.19): put('cylinder', iron, (math.cos(a) * .75, math.sin(a) * .75, .45), (math.sin(a) * .25, -math.cos(a) * .25, 0), vertices=8, radius=.1, depth=.9)
    tube([(.3, .2, 1.8), (.75, .35, 2.3), (1.15, .45, 2.75)], [.08, .07, .07], wood); [put('torus', gold, (x, -.1, 1.45), (0, math.pi / 2, 0), major_radius=.2, minor_radius=.05) for x in (-1.15, 1.15)]
    shot('kessel', 0, 42, 4, 360, 1.1)
if job == 'horn': # großes Kriegshorn auf Dreibein
    horn = mat('horn', 0xe9d3a4, .4, col2=0x9a6a3c, noise=.12, noise_scale=1.1); P = [(-1.25, .1, 1.45), (-.8, 0, 1.0), (0, -.1, .95), (.75, -.2, 1.45), (1.15, -.35, 2.35)]; tube(P, [.1, .22, .36, .52, .74], horn)
    d = Vector((.35, -.2, 1)).normalized(); q = d.to_track_quat('Z', 'Y').to_euler(); e = Vector(P[-1]); put('torus', gold, e, q, major_radius=.74, minor_radius=.1); put('cylinder', mat('innen', 0x3a2016, .9), e + d * .03, q, vertices=24, radius=.7, depth=.04)
    for p, r in (((-.5, -.03, .97), .3), ((.42, -.15, 1.17), .47)): put('torus', gold, p, (0, math.pi / 2 - (.0 if p[0] < 0 else .5), 0), major_radius=r, minor_radius=.08)
    put('uv_sphere', gold, (-1.3, .1, 1.5), radius=.16)
    for x, y in ((-.7, .5), (.7, .5), (0, -.7)): put('cylinder', wood2, (x * .55, y * .55 + .05, .45), (-y * .7, x * .7, 0), vertices=8, radius=.09, depth=1.15)
    for i, x in enumerate((-.25, .15)): put('cube', red, (x, -.42, .55), (0, .1 * (i * 2 - 1), 0), (.26, .05, .8), .02)
    shot('horn', 0, 42, 4, 360, 1.1)
if job == 'gitter': # Fallgitter mit Spitzen, 3,1 m breit
    for i in range(6): x = -1.35 + i * .54; put('cube', iron, (x, 0, 1.55), scale=(.17, .17, 2.6), bev=.03); put('cone', steel, (x, 0, .12), (math.pi, 0, 0), vertices=6, radius1=.15, radius2=0, depth=.42)
    for z in (.65, 1.35, 2.05, 2.7): put('cube', iron, (0, -.06, z), scale=(3.05, .15, .17), bev=.03)
    for i in range(6):
        for z in (.65, 1.35, 2.05, 2.7): put('uv_sphere', steel, (-1.35 + i * .54, -.17, z), radius=.075)
    shot('gitter', 0, 44, 4.2, 360, 1.4)
if job == 'axt': # große Doppelaxt an der Stange, Drehpunkt oben (liegt in der Bildmitte)
    put('cylinder', wood2, (0, 0, -1.7), vertices=10, radius=.13, depth=3.4)
    for z in (-.3, -1.2, -2.2): put('torus', iron, (0, 0, z), major_radius=.15, minor_radius=.05)
    for sd in (-1, 1):
        N = 12; V = []; pts = [(sd * .1, -3.0), (sd * .1, -4.0)] + [(sd * (1.25 + .28 * math.cos((i / N - .5) * math.pi)), -3.5 - 1.05 * math.sin((i / N - .5) * math.pi)) for i in range(N, -1, -1)]
        me = bpy.data.meshes.new('kl'); me.from_pydata([(x, 0, z) for x, z in pts], [], [tuple(range(len(pts)))]); me.materials.append(steel); o = bpy.data.objects.new('kl', me); s.collection.objects.link(o); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .16; m.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .05
        put('cube', red, (sd * .62, 0, -3.5), scale=(.5, .22, .34), bev=.05)
    put('cylinder', iron, (0, 0, -3.5), vertices=10, radius=.26, depth=1.25); put('uv_sphere', gold, (0, -.2, -3.5), radius=.2); F.location.z = -5
    camera(4, 9.6, 520, 520, (0, 0, 0)); render(f'{OUT}fig/item-axt-00.png')
if job == 'platte': # Bodenplatte von oben: heil, rissig, stark rissig
    st = mat('platte', 0x8a8494, .85, col2=0xa8a2ae, noise=.15, noise_scale=2); dk = mat('fuge', 0x17131c, 1); F.hide_render = True
    for k in range(3):
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o != F: bpy.data.objects.remove(o)
        random.seed(5); put('cube', dk, (0, 0, -.1), scale=(3.9, 3.9, .1))
        if k == 0: put('cube', st, (0, 0, 0), scale=(3.84, 3.84, .3))
        else:
            from mathutils.geometry import delaunay_2d_cdt
            P = [Vector((random.uniform(-1.9, 1.9), random.uniform(-1.9, 1.9))) for _ in range(9 if k == 1 else 16)]; R = 130; g = 3.9 / R
            H = [[min(range(len(P)), key=lambda q: (P[q] - Vector((-1.95 + (i + .5) * g + .16 * ns.noise(Vector((i * g * 2, j * g * 2, 1))), -1.95 + (j + .5) * g + .16 * ns.noise(Vector((i * g * 2, j * g * 2, 9)))))).length) for i in range(R)] for j in range(R)]
            for q in range(len(P)):
                V, Q = [], []
                for j in range(R):
                    for i in range(R):
                        if H[j][i] != q: continue
                        x, y = -1.95 + i * g, -1.95 + j * g; n = len(V); V += [(x, y, 0), (x + g, y, 0), (x + g, y + g, 0), (x, y + g, 0)]; Q.append((n, n + 1, n + 2, n + 3))
                if not V: continue
                c = sum((Vector(v) for v in V), Vector()) / len(V); me = bpy.data.meshes.new('st'); me.from_pydata([tuple((Vector(v) - c) * (.96 if k == 1 else .9)) for v in V], [], Q); me.materials.append(st); o = bpy.data.objects.new('st', me); s.collection.objects.link(o); o.location = c + Vector((0, 0, .15 - .06 * k * random.random())); o.rotation_euler = [random.uniform(-.05, .05) * k for _ in range(2)] + [random.uniform(-.03, .03) * k]; m = o.modifiers.new('w', 'WELD'); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .3
        shot('platte', k, 90, 4.1, 300)
if job == 'bruecke': # 0 = liegende Bohlen von oben (5,2 m breit, 5 m lang), 1 = hochgeklappt von vorn mit Ketten
    F.hide_render = True
    for i in range(10): put('cube', (wood, wood2)[i % 2], (random.uniform(-.05, .05), -2.25 + i * .5, 0), (0, 0, random.uniform(-.012, .012)), (5.2, .46, .2), .04)
    for x in (-2.1, 2.1): put('cube', iron, (x, 0, .12), scale=(.24, 5, .08), bev=.02); [put('uv_sphere', steel, (x, -2.25 + i * .5, .17), radius=.07) for i in range(10)]
    shot('bruecke', 0, 90, 5.4, 380)
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o != F: bpy.data.objects.remove(o)
    F.hide_render = False
    for i in range(12): put('cube', (wood, wood2)[i % 2], (-2.4 + i * .436, 0, 1.75), scale=(.42, .22, 3.5 + random.uniform(-.1, .1)), bev=.04)
    for z in (.5, 1.75, 3): put('cube', iron, (0, -.15, z), scale=(5.3, .1, .24), bev=.02); [put('uv_sphere', steel, (-2.4 + i * .436, -.22, z), radius=.07) for i in range(12)]
    shot('bruecke', 1, 44, 6, 400, 1.6)
if job == 'balliste': # auf Rädern, zeigt nach hinten (+y). 0 = gespannt, 1 = abgeschossen
    for k in (0, 1):
        for o in list(bpy.data.objects):
            if o.type in ('MESH', 'CURVE') and o != F: bpy.data.objects.remove(o)
        for x in (-.85, .85): put('cylinder', wood, (x, -.2, .55), (0, math.pi / 2, 0), vertices=20, radius=.55, depth=.18); put('torus', iron, (x, -.2, .55), (0, math.pi / 2, 0), major_radius=.55, minor_radius=.06); put('cylinder', gold, (x * 1.14, -.2, .55), (0, math.pi / 2, 0), vertices=10, radius=.15, depth=.14); [put('cube', wood2, (x * 1.02, -.2, .55), (i * math.pi / 4, 0, 0), (.1, .1, 1.05)) for i in range(4)]
        put('cylinder', wood2, (0, -.2, .55), (0, math.pi / 2, 0), vertices=8, radius=.1, depth=1.8); put('cube', wood, (0, -.1, 1.05), (.14, 0, 0), (.42, 3.1, .3), .05); put('cube', wood2, (0, .2, .8), scale=(.6, .6, .4), bev=.04)
        for sd in (-1, 1): put('cube', iron, (sd * .3, 1.0, 1.3), scale=(.22, .34, .75), bev=.04); y = (.55, 1.5)[k]; tube([(sd * .3, 1.0, 1.35), (sd * 1.0, (.95, 1.25)[k], 1.38), (sd * 1.6, y, 1.36)], [.14, .11, .06], wood); tube([(sd * 1.6, y, 1.36), (sd * .8, (y - 1.3) / 2 if k == 0 else 1.5, 1.35), (0, -1.15 if k == 0 else 1.5, 1.35)], [.025] * 3, bone)
        put('cube', red, (0, -1.4, .75), scale=(.7, .06, .55), bev=.02); put('cube', gold, (0, -1.44, .78), scale=(.24, .05, .24), bev=.02)
        if k == 0: put('cylinder', wood2, (0, .3, 1.4), (math.pi / 2, 0, 0), vertices=8, radius=.07, depth=2.9); put('cone', steel, (0, 1.95, 1.4), (-math.pi / 2, 0, 0), vertices=6, radius1=.2, radius2=0, depth=.6); [put('cube', red, (0, -.95, 1.4), (0, r, 0), (.42, .5, .03)) for r in (0, math.pi / 2)]
        shot('balliste', k, 57, 4.6, 400, .8)
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE') and o != F: bpy.data.objects.remove(o)
    put('cylinder', wood2, (0, 0, 1), (math.pi / 2, 0, 0), vertices=8, radius=.1, depth=3.4); put('cone', steel, (0, 1.95, 1), (-math.pi / 2, 0, 0), vertices=6, radius1=.3, radius2=0, depth=.8); [put('cube', red, (0, -1.4, 1), (0, r, 0), (.62, .8, .04)) for r in (.6, .6 + math.pi / 2)]; shot('bolzen', 0, 57, 4.6, 300, 1)
if job == 'reiter': # schwarzes Schlachtross im Galopp mit gepanzertem Reiter, Lanze voraus. Blick nach -y
    fell = mat('fell', 0x2b2433, .7, col2=0x40364a, noise=.12, noise_scale=2); huf = mat('huf', 0x14101a, .5); maehne = mat('maehne', 0x8c1420, .8, col2=0xc92a34, noise=.2); decke = mat('decke', 0x8f1220, .7, col2=0xc4202e, noise=.1); auge = mat('auge', 0xffb020, .3, 5)
    arm, a, o = burg('leer')
    root = arm
    while root.parent: root = root.parent
    sitz = 'Sit_Chair_Idle' if 'Sit_Chair_Idle' in a else 'Idle'; pose(arm, a[sitz], 2); root.scale = (1.0,) * 3
    def bein(x, y, w, hinten):
        l1, l2 = .62, .6; h = Vector((x, y, 1.42)); a1 = w; k1 = h + Vector((0, -math.sin(a1) * l1, -math.cos(a1) * l1)); a2 = a1 + (-1 if hinten else 1) * -.75 * max(0, math.cos(w * 1.2)) * (.6 if w > 0 else 1.2) - (.25 if not hinten else -.35); f = k1 + Vector((0, -math.sin(a2) * l2, -math.cos(a2) * l2)); T.append(tube([h, (h + k1) / 2, k1, (k1 + f) / 2, f], [.27, .22, .15, .11, .12], fell)); T.append(put('cylinder', huf, f + Vector((0, 0, -.04)), (a2 * -1, 0, 0), vertices=10, radius=.16, depth=.2))
    T = []
    for i in range(int(sys.argv[2]) if len(sys.argv) > 2 else 0, 8):
        for q in T: bpy.data.objects.remove(q)
        T = []; p = i / 8 * math.tau; hub = .12 * math.sin(p); nick = .1 * math.sin(p + .8)
        B = lambda y, z: Vector((0, y, z + hub + y * nick * -.5))
        T.append(tube([B(1.15, 1.5), B(.7, 1.62), B(0, 1.55), B(-.6, 1.62), B(-1.0, 1.75)], [.34, .56, .54, .58, .36], fell))
        T.append(tube([B(-.75, 1.75), B(-1.15, 2.2), B(-1.5, 2.6)], [.44, .32, .24], fell)); T.append(tube([B(-1.42, 2.68), B(-1.8, 2.5), B(-2.15, 2.2)], [.27, .22, .16], fell)); T.append(put('cube', iron, B(-1.86, 2.62), (.62 + nick, 0, 0), (.34, .66, .1), .05)); T.append(put('cone', gold, B(-1.72, 2.85), (.9, 0, 0), vertices=6, radius1=.1, radius2=0, depth=.45))
        for sd in (-1, 1): T.append(put('cone', fell, B(-1.4, 2.95) + Vector((sd * .15, 0, 0)), (.1, sd * .2, 0), vertices=6, radius1=.09, radius2=.01, depth=.32)); T.append(put('uv_sphere', auge, B(-1.68, 2.56) + Vector((sd * .235, 0, 0)), radius=.065)); T.append(put('cube', decke, B(.1, 1.45) + Vector((sd * .58, 0, -.05)), (0, sd * -.12, 0), (.07, 1.5, .95), .03)); T.append(put('cube', gold, B(.1, 1.0) + Vector((sd * .64, 0, 0)), (0, sd * -.12, 0), (.08, 1.52, .1), .02))
        for q in range(7): u = q / 6; T.append(put('uv_sphere', maehne, B(-1.45 + u * .75, 2.95 - u * .75) + Vector((0, .1, 0)), (.5, 0, 0), (.12, .26 + .06 * math.sin(p + q), .24)))
        T.append(tube([B(1.3, 1.7), B(1.8, 1.75 + .15 * math.sin(p)), B(2.3, 1.3 + .3 * math.sin(p + .6))], [.14, .2, .05], maehne))
        for x, y, ph, hi in ((-.32, -.62, 0, 0), (.32, -.62, .7, 0), (-.32, .85, math.pi, 1), (.32, .85, math.pi + .7, 1)): bein(x, y, .75 * math.sin(p + ph), hi)
        root.location = (0, .1, 1.62 + hub - .55); root.rotation_euler = (.12, 0, 0) if root.rotation_mode != 'QUATERNION' else root.rotation_euler
        T.append(tube([(.55, 1.2, 2.5 + hub), (.5, -.6, 2.35 + hub), (.45, -3, 2.1 + hub)], [.09, .1, .05], wood2)); T.append(put('cone', steel, (.45, -3.2, 2.08 + hub), (math.pi / 2 + .1, 0, 0), vertices=8, radius1=.17, radius2=0, depth=.7))
        for o_ in s.objects: o_.select_set(False)
        camera(46, 7.2, 480, 480, (0, 0, 1.6), -26); render(f'{OUT}fig/item-reiter-{i:02d}.png')
        if len(sys.argv) > 2: break

if job == 'zacke': # Schroffe Felsen stoßen aus dem Boden: fünf ganz verschiedene Brocken, je acht Bilder. Dunkler Fels, am Fuß noch glühend. Eine unsichtbare Bodenplatte schneidet alles unter der Erde ab
    import bmesh; from mathutils import Matrix
    fels = bpy.data.materials.new('basalt'); fels.use_nodes = True; N = fels.node_tree; A = N.nodes.new; L_ = N.links.new; bs = N.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .7; h_ = lambda c: tuple(((c >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)) + (1,)
    ge = A('ShaderNodeNewGeometry'); no = A('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 8; L_(ge.outputs['Position'], no.inputs['Vector']); r_ = A('ShaderNodeValToRGB'); r_.color_ramp.elements[0].position = .34; r_.color_ramp.elements[1].position = .7; r_.color_ramp.elements[0].color = h_(0x1c1620); r_.color_ramp.elements[1].color = h_(0x564a58); L_(no.outputs['Fac'], r_.inputs[0]); L_(r_.outputs[0], bs.inputs['Base Color'])
    vo = A('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 2.6; L_(ge.outputs['Position'], vo.inputs['Vector']); ri = A('ShaderNodeMapRange'); ri.inputs[1].default_value = .0; ri.inputs[2].default_value = .07; ri.inputs[3].default_value = 1; ri.inputs[4].default_value = 0; L_(vo.outputs['Distance'], ri.inputs[0]) # glühende Adern
    se = A('ShaderNodeSeparateXYZ'); L_(ge.outputs['Position'], se.inputs[0]); fu = A('ShaderNodeMapRange'); fu.inputs[1].default_value = .05; fu.inputs[2].default_value = 1.0; fu.inputs[3].default_value = 1; fu.inputs[4].default_value = 0; L_(se.outputs['Z'], fu.inputs[0]); pw = A('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3; L_(fu.outputs[0], pw.inputs[0]); m1 = A('ShaderNodeMath'); m1.operation = 'MULTIPLY'; L_(ri.outputs[0], m1.inputs[0]); L_(fu.outputs[0], m1.inputs[1]); m2 = A('ShaderNodeMath'); m2.operation = 'MULTIPLY_ADD'; m2.inputs[1].default_value = 2.4; L_(m1.outputs[0], m2.inputs[0]); m3 = A('ShaderNodeMath'); m3.operation = 'MULTIPLY'; m3.inputs[1].default_value = .42; L_(pw.outputs[0], m3.inputs[0]); L_(m3.outputs[0], m2.inputs[2]); bs.inputs['Emission Color'].default_value = h_(0xff4204); L_(m2.outputs[0], bs.inputs['Emission Strength'])
    kalt = mat('kalt', 0x1c1620, .8, col2=0x564a58, noise=.5, noise_scale=2.2); erde = mat('erde', 0x2a1d1a, .95, col2=0x57402f, noise=.5, noise_scale=3)
    p = put('cube', erde, (0, 0, -3), scale=(30, 30, 6)); p.is_holdout = True; p.visible_shadow = p.visible_diffuse = p.visible_glossy = False
    def splitter(h, r, spitz, seiten): # unregelmäßiger Felssplitter: jede Kante eigen, Knick auf halber Höhe, Spitze versetzt oder schräg abgebrochen
        U = random.uniform; bm = bmesh.new(); K = [U(.5, 1.3) for _ in range(seiten)]; W_ = [(j + U(-.28, .28)) / seiten * math.tau for j in range(seiten)]; kn = (U(-.22, .22) * r, U(-.22, .22) * r); T_ = (0, .16, .42, .7, .9, 1); R_ = []
        for q in T_:
            s_ = (1.12 if q == 0 else 1) * (1 - q ** U(1.2, 1.7) * (1 if spitz else .48)); ring = []
            for j in range(seiten): rr = r * K[j] * max(.05, s_) * U(.8, 1.18); z_ = q * h + (0 if q == 0 else U(-.05, .05) * h) + (0 if spitz or q < 1 else math.cos(W_[j] - 1) * r * .55); ring.append(bm.verts.new((math.cos(W_[j]) * rr + kn[0] * math.sin(q * 3), math.sin(W_[j]) * rr + kn[1] * math.sin(q * 3), z_)))
            R_.append(ring)
        for q, w in zip(R_, R_[1:]):
            for j in range(seiten): bm.faces.new((q[j], q[(j + 1) % seiten], w[(j + 1) % seiten], w[j]))
        bm.faces.new(R_[-1]); me = bpy.data.meshes.new('sp'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('sp', me); s.collection.objects.link(o); me.materials.append(fels); d = o.modifiers.new('b', 'BEVEL'); d.width = .02; d.segments = 1; return o
    HUB = (.12, .4, .74, 1.02, 1.06, 1.0); WALL = (.5, .8, 1, 1, 1, 1)
    # x, y, Höhe, Dicke, Neigung x, Neigung y, spitz, Verzug
    FORM = [[(-.12, .1, 2.9, .72, -.1, .30, 1, 0), (.72, -.1, 1.25, .4, .05, .62, 1, .12), (-.8, -.2, .8, .42, .1, -.5, 0, .2)],
            [(-.42, .12, 2.1, .5, -.05, -.36, 1, .04), (.46, 0, 2.5, .46, .06, .34, 1, 0), (.02, -.5, .75, .34, .42, .1, 1, .2)],
            [(0, .05, 1.35, .98, .08, -.12, 0, 0), (.86, -.28, 1.5, .3, .1, .5, 1, .14), (-.78, -.42, .6, .36, .4, -.4, 0, .22)],
            [(-.5, .3, 1.35, .34, -.1, -.3, 1, .1), (.3, .22, 1.9, .38, -.12, .12, 1, 0), (.72, -.4, .95, .34, .25, .6, 1, .16), (-.42, -.45, 1.05, .4, .35, -.2, 0, .1)],
            [(-.3, .05, 2.4, .6, .12, .56, 1, 0), (-.72, .1, 1.1, .5, 0, -.25, 0, .1), (.5, -.55, .7, .3, .5, .3, 1, .24)]]
    for k in range(5):
        if 'nur' in sys.argv and str(k) not in sys.argv: continue
        random.seed(23 + k * 11); Z = []; W = []
        for x, y, h, r, nx, ny, sp, d in FORM[k]:
            o = splitter(h * 1.35, r, sp, random.randint(5, 7)); o.location = (x, y, 0); o.rotation_euler = (nx, ny, 0); Z.append((o, h, d, Vector(o.location)))
            a0 = random.random() * 7
            for j in range(random.randint(4, 7)): # ein paar hochgedrückte Schollen, nicht rundum
                a = a0 + j * random.uniform(.45, 1.1); R = r * random.uniform(1.05, 1.5); q = random.uniform(.12, .36); W.append((put('cube', (erde, kalt, kalt)[random.randrange(3)], (x + math.cos(a) * R, y + math.sin(a) * R * .9, 0), (-math.sin(a) * random.uniform(.3, 1), math.cos(a) * random.uniform(.3, 1), a + random.uniform(-.5, .5)), (q * random.uniform(.8, 1.5), q * random.uniform(.9, 1.9), q * random.uniform(.5, .9)), .03), q))
        for i in range(9): a = random.random() * math.tau; q = random.uniform(.05, .13); W.append((put('ico_sphere', erde, (math.cos(a) * random.uniform(.9, 1.6), math.sin(a) * random.uniform(.7, 1.25), 0), (random.random() * 3,) * 3, (q, q * 1.3, q * .8), subdivisions=1), q))
        bpy.context.view_layer.update()
        for i in range(8):
            if 'probe' in sys.argv and i not in (1, 5, 7): continue
            for o, h, d, L in Z: u = HUB[i] if i < 6 else (.5, 0)[i - 6]; u = max(-.1, u - d * 1.6 * max(0, 1 - u)); o.location = L + (o.rotation_euler.to_matrix() @ Vector((0, 0, 1))) * (h * 1.12 * (u - 1) - .12)
            for o, q in W: w = WALL[i] if i < 6 else (.9, .7)[i - 6]; o.location.z = q * (.34 * w - .3 * (1 - w))
            shot('zacke', k * 8 + i, 45, 4.4, 300, 1.0)
        [bpy.data.objects.remove(q[0]) for q in Z + W]
if job == 'eisenkugel': # Stachelkugel des Kugelschwingers mit Kettenrest
    put('uv_sphere', iron, (0, 0, 1), radius=.72, segments=28, ring_count=16); n = 20
    for i in range(n): z = 1 - 2 * (i + .5) / n; a = i * 2.39996; d = Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)); put('cone', steel, Vector((0, 0, 1)) + d * .84, d.to_track_quat('Z', 'Y').to_euler(), vertices=6, radius1=.15, radius2=0, depth=.42)
    for i in range(4): put('torus', steel, (0, .3 + i * .24, 1.75 + i * .2), (.8, 0, i % 2 * 1.57), major_radius=.15, minor_radius=.045)
    shot('eisenkugel', 0, 45, 3.6, 240, 1.15)

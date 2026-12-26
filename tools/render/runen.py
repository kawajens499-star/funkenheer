# Runensteine fürs Menü: zwölf Steine mit eigener Form, eingemeißelter glühender Rune und Beiwerk, das die Wirkung zeigt.   runen.py [name …] → OUT/rune/NAME.png
import sys; sys.path.insert(0, '.')
from lib import *
from mathutils import noise
PX = int(os.environ.get('PX', '384')); G = {'weit': 'M12 2V38M12 17L3 4M12 17L21 4', 'dick': 'M4 38V5L19 14V38', 'geld': 'M4 38L20 16L12 4L4 16L20 38', 'trotz': 'M12 2V38M12 2L3 12M12 2L21 12', 'herz': 'M6 2V38M6 14L19 3M6 26L19 15', 'donner': 'M6 2V38M6 10L18 20L6 30', 'kette': 'M12 2V38M4 14L20 26', 'ruf': 'M6 2V38M6 2L18 11L6 20L18 29L6 38', 'schild': 'M7 38V2L18 13', 'glut': 'M18 3L6 20L18 37', 'zugabe': 'M3 4L21 36M21 4L3 36', 'rausch': 'M6 2V38M6 3L18 13M6 15L18 25'}
def striche(d):
    out = []; x = y = 0
    for k, a in __import__('re').findall(r'([MLV])([\d. ]+)', d):
        v = [float(q) for q in a.split()]
        if k == 'M': x, y = v; out.append([(x, y)])
        else: x, y = (v if k == 'L' else (x, v[0])); out[-1].append((x, y))
    xs = [p[0] for s in out for p in s]; m = (min(xs) + max(xs)) / 2; return [[((px - m) * .043, (20 - py) * .043) for px, py in s] for s in out]
def stein(m, w, h, form, seed, ecken=.13, tief=.42):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        p = v.co.copy(); a = math.atan2(p.z, p.x); r = math.hypot(p.x, p.z); k = form(a); e = 1 / max(abs(p.x) ** 4 + abs(p.y) ** 4 + abs(p.z) ** 4, 1e-6) ** .25 if h > 1.2 else 1 / max(abs(p.y) ** 4 + r ** 4, 1e-6) ** .25
        p = p * e; n = noise.voronoi(p * 1.5 + Vector((seed, 0, 0)))[0][0] * ecken * 1.6 + noise.noise(p * 3.2 + Vector((0, seed, 0))) * ecken * .5; p *= 1 - n
        v.co = (p.x * w * k, max(-.27, p.y * tief) if p.y < 0 else p.y * tief, p.z * h * k)
    o.data.materials.append(m); return o
def riss(m, pts, r=.022): return tube([(x, -.3, z) for x, z in pts], [r * (1 if 0 < i < len(pts) - 1 else .3) for i in range(len(pts))], m)
def splitter(m, x, y, z, s, rot, lang=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (1, .8, lang); o.data.materials.append(m); return o
def kristall(m, x, y, z, r, l, neig, vor=-.15):
    d = Vector((math.sin(neig), vor, math.cos(neig))).normalized(); q = d.to_track_quat('Z', 'Y').to_euler(); a = Vector((x, y, z))
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=l, location=a + d * l / 2, rotation=q); bpy.context.object.data.materials.append(m)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, depth=r * 1.9, location=a + d * (l + r * .95), rotation=q); bpy.context.object.data.materials.append(m)
def pfeil(x, z, w, holz, feder, l=.9):
    d = Vector((math.sin(w), -.75, math.cos(w))).normalized(); a = Vector((x, -.2, z)); tube([a, a + d * l * .5, a + d * l], [.032] * 3, holz)
    for k in range(3):
        b = a + d * (l - .13); bpy.ops.mesh.primitive_cube_add(size=1, location=b, rotation=(d.to_track_quat('Z', 'Y') @ __import__('mathutils').Quaternion((0, 0, 1), k * 2.09)).to_euler()); o = bpy.context.object; o.scale = (.17, .014, .26); o.data.materials.append(feder)
rund = lambda a: 1
def zack(n, t, ph=0): return lambda a: 1 - t * abs(math.sin((a + ph) * n / 2))
FARBE = {'weit': 0xc0f03a, 'dick': 0xc4d4f0, 'geld': 0x1fe0ae, 'trotz': 0xff6a80, 'herz': 0x3dff6e, 'zugabe': 0xffb81e, 'kette': 0xff6a14, 'schild': 0x5ce0ff, 'donner': 0x7a7dff, 'ruf': 0xff3340, 'glut': 0xff4a08, 'rausch': 0xff3fc0}
STEIN = {'weit': (0x56603a, 0x98a46a), 'dick': (0x484c58, 0x8c94a4), 'geld': (0x2f5650, 0x6a9a8c), 'trotz': (0x6a4a44, 0xb08a7c), 'herz': (0x4c5a4a, 0x8a9a78), 'zugabe': (0x7a5a34, 0xc09a60), 'kette': (0x54474a, 0x8f7b72), 'schild': (0x62788c, 0xb4cad6), 'donner': (0x3a3f66, 0x6d74a6), 'ruf': (0x5a2e30, 0x9a5850), 'glut': (0x1d1719, 0x453636), 'rausch': (0x4a2f5c, 0x86609c)}
for n in sys.argv[1:] or G:
    s = reset(48, -.15); random.seed(n); c = FARBE[n]; dk = lambda q: sum(int((q >> k & 255) * .66) << k for k in (16, 8, 0)); m = mat('stein', dk(STEIN[n][0]), .8, col2=dk(STEIN[n][1]), noise=.55, noise_scale=2.6); glow = mat('glut', c, .4, 2.6); eisen = mat('eisen', 0x5a5668, .3, metal=.85, col2=0x9a96a8, noise=.12, noise_scale=5); gold = mat('gold', 0xd98a12, .28, metal=.9, col2=0xffc84a, noise=.08)
    F = {'weit': (.96, 1.24, zack(3, .1, -math.pi / 2)), 'dick': (1.1, 1.14, zack(4, .05)), 'geld': (.98, 1.2, zack(6, .08)), 'trotz': (.98, 1.24, zack(5, .1, .6)), 'herz': (.92, 1.28, zack(2, .06)), 'zugabe': (1.02, 1.2, zack(6, .1, .5)), 'kette': (1.0, 1.24, zack(4, .08)), 'schild': (1.16, 1.16, rund), 'donner': (.86, 1.34, zack(5, .16, 1.2)), 'ruf': (.94, 1.16, zack(3, .12, math.pi / 2)), 'glut': (1.02, 1.22, zack(7, .1)), 'rausch': (.84, 1.28, zack(5, .12))}[n]
    o = stein(m, *F, seed=sum(map(ord, n)) * .37, ecken=.2 if n in ('donner', 'glut', 'kette') else .13)
    cut = []
    for st in striche(G[n]):
        P = [Vector((x, -.29, z)) for x, z in st]
        for a, b in zip(P, P[1:]):
            d = b - a; bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.125, depth=d.length + .1, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); cut.append(bpy.context.object)
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.075, depth=d.length + .05, location=(a + b) / 2 + Vector((0, .055, 0)), rotation=d.to_track_quat('Z', 'Y').to_euler()); bpy.context.object.data.materials.append(glow)
    for q in cut: b = o.modifiers.new('b', 'BOOLEAN'); b.object = q; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; q.hide_render = True
    if n == 'herz': # Efeu und Blüten: Leben kommt zurück
        blatt = mat('blatt', 0x2f8f2f, .6, col2=0x7ed348, noise=.1); ranke = mat('ranke', 0x4a6a24, .7); bl = mat('bluete', 0xfff2f6, .5); mitte = mat('mitte', 0xffc42e, .5, 1)
        R = [(-.95 + .16 * math.sin(i * .9), -.3 - .08 * math.sin(i), -1.15 + i * .2) for i in range(10)]; R2 = [(.2 + i * .13, -.4, -1.12 + .05 * i * i * .32) for i in range(8)]
        for Q in (R, R2):
            tube(Q, [.045] * len(Q), ranke)
            for i, p in enumerate(Q):
                for sd in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1, location=(p[0] + sd * .13, p[1] - .06, p[2] + .04), rotation=(.5, sd * .9, random.random())); q = bpy.context.object; q.scale = (.15, .035, .09); q.data.materials.append(blatt)
        for x, z in ((-.86, .5), (.74, -.98), (-.98, -.72)):
            for k in range(5): splitter(bl, x + .1 * math.cos(k * 1.257), -.56, z + .1 * math.sin(k * 1.257), .075, (0, 0, 0))
            splitter(mitte, x, -.62, z, .06, (0, 0, 0))
    if n == 'zugabe': # Pfeile stecken drin, Goldband, Münzen
        holz = mat('holz', 0x9a6232, .7); fe = mat('feder', 0xf2ead8, .7); rot = mat('rot', 0xe8373f, .7)
        for x, z, w, f in ((-.72, .72, -.5, fe), (.62, .92, .35, rot), (.86, .3, .95, fe)): pfeil(x, z, w, holz, f, 1.0)
        for i in range(9): bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.2, depth=.07, location=(-.95 + i * .235, -.42 - .12 * (i % 2), -1.2 + .1 * (i % 3)), rotation=(random.uniform(.2, 1.4), random.uniform(-.5, .5), 0)); bpy.context.object.data.materials.append(gold)
    if n == 'kette': # Eisenkette, Risse, abgesprengte Brocken
        for i in range(15):
            t = i / 14; x = -1.12 + 2.24 * t; z = -.72 + .62 * t - .22 * math.sin(math.pi * t); bpy.ops.mesh.primitive_torus_add(major_radius=.135, minor_radius=.04, location=(x, -.42 if .06 < t < .94 else -.2, z), rotation=(math.pi / 2 if i % 2 else .25, .27, 0), major_segments=20, minor_segments=8); q = bpy.context.object; q.scale = (1.15, .8, 1); q.data.materials.append(eisen)
        riss(glow, [(.45, .95), (.6, .7), (.52, .5), (.78, .28)]); riss(glow, [(-.5, .9), (-.66, .62), (-.56, .4), (-.84, .2)])
        for x, z, k in ((1.12, .95, .15), (.92, 1.2, .1), (-1.12, .86, .13), (-.86, 1.2, .08), (1.28, .55, .08)): splitter(m, x, -.2, z, k, (x, z, 1))
    if n == 'schild': # runder Schild: Eisenring mit Nieten und Lichtkranz
        bpy.ops.mesh.primitive_torus_add(major_radius=1.1, minor_radius=.13, location=(0, -.12, 0), rotation=(math.pi / 2, 0, 0), major_segments=64, minor_segments=12); bpy.context.object.data.materials.append(eisen)
        for k in range(8): bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, segments=14, ring_count=8, location=(1.1 * math.cos(k * math.pi / 4 + .39), -.26, 1.1 * math.sin(k * math.pi / 4 + .39))); bpy.context.object.data.materials.append(gold)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.32, minor_radius=.022, location=(0, .1, 0), rotation=(math.pi / 2, 0, 0), major_segments=64); bpy.context.object.data.materials.append(glow)
    if n == 'donner': # Blitze schlagen heraus, Splitter schweben
        for sd in (-1, 1):
            riss(glow, [(sd * .55, .5), (sd * .95, .66), (sd * .88, .86), (sd * 1.34, 1.16)], .05); riss(glow, [(sd * .55, -.4), (sd * .98, -.32), (sd * .92, -.6), (sd * 1.36, -.72)], .045)
        for x, z, k in ((1.2, .3, .15), (-1.22, .22, .13), (-1.0, 1.3, .11), (.86, 1.4, .13), (1.05, -1.1, .12), (-1.08, -1.12, .14)): splitter(m, x, -.1, z, k, (x * 2, z, .5), 1.5)
    if n == 'ruf': # Kriegshörner
        bein = mat('bein', 0xe8d2a4, .45, col2=0xfff2d2, noise=.1); dunkel = mat('dunkel', 0x54372a, .5)
        for sd in (-1, 1):
            tube([(sd * .62, 0, .55), (sd * 1.12, -.1, .62), (sd * 1.42, -.2, 1.02), (sd * 1.26, -.3, 1.46)], [.25, .21, .13, .015], bein); tube([(sd * .6, 0, .54), (sd * .84, -.04, .56)], [.29, .27], gold)
        riss(glow, [(-.3, .98), (-.1, .82), (.12, .96), (.34, .84)], .03)
    if n == 'glut': # Lavastein: glühende Risse, Funken
        for P in ([(-.3, 1.1), (-.42, .82), (-.72, .62), (-.94, .3)], [(.45, 1.02), (.6, .66), (.92, .5)], [(-.86, -.3), (-.6, -.5), (-.68, -.8), (-.4, -1.05)], [(.86, -.1), (.62, -.42), (.8, -.7), (.5, -1.0)], [(-.05, -1.1), (.1, -.92), (.3, -.95)]): riss(glow, P, .042)
        fl = mat('flamme', 0xffa01e, .4, 2.4)
        for x, z, k, l in ((-.5, 1.12, .17, .62), (-.18, 1.2, .21, .9), (.16, 1.2, .19, .74), (.46, 1.08, .15, .5)): tube([(x, .1, z - .2), (x - .06, .05, z + l * .35), (x + .1, .05, z + l * .68), (x + .02, .05, z + l)], [k, k * .95, k * .45, .01], fl if k < .18 else glow)
        for i in range(12): splitter(glow, random.uniform(-1.2, 1.2), -.4, random.uniform(.9, 1.75), random.uniform(.02, .045), (0, 0, 0))
    if n == 'rausch': # Kristalle brechen heraus
        kr = mat('kristall', 0xe01e9c, .12, .9, col2=0xff8ae0); kr2 = mat('kristall2', 0xa01ee0, .12, .7, col2=0xd98aff)
        for x, z, r, l, w in ((-.7, -.95, .19, .75, -.75), (-.86, -.55, .13, .45, -1.15), (.72, -.92, .2, .85, .7), (.86, -.45, .14, .5, 1.1), (-.42, 1.0, .13, .4, -.3), (.36, 1.06, .16, .52, .32), (-.35, -1.15, .13, .25, -.35), (.3, -1.2, .12, .22, .4)): kristall(random.choice((kr, kr2)), x, -.2, z, r, l, w)
    if n == 'weit': # Adlerfedern stehen seitlich ab, Pfeile fliegen heraus
        holz = mat('holz', 0x9a6232, .7); fe = mat('feder', 0xfff6e2, .7); braun = mat('braun', 0x7a4a24, .7, col2=0xc08a4a, noise=.2)
        for sd in (-1, 1):
            for k in range(5):
                a = .5 + k * .36; bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1, location=(sd * (.86 + .36 * math.sin(a)), -.12 - .05 * k, .25 + .42 * math.cos(a)), rotation=(0, sd * a, 0)); q = bpy.context.object; q.scale = (.13, .045, .56 - .05 * k); q.data.materials.append(fe if k % 2 else braun)
        for x, z, w in ((-.3, .95, -.18), (.32, .95, .2)): pfeil(x, z, w, holz, fe, .75)
    if n == 'dick': # Eisenhelm mit Beule sitzt oben drauf
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1, location=(0, .02, .74)); q = bpy.context.object; q.scale = (.98, .62, .78); q.data.materials.append(eisen)
        for v in q.data.vertices:
            if v.co.z < 0: v.co.z = 0
            d = (v.co - Vector((.5, -.6, .62))).length
            if d < .34: v.co *= 1 - .22 * (1 - d / .34)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=.09, location=(0, .02, .76), major_segments=48, minor_segments=10); q = bpy.context.object; q.scale = (1.0, .66, 1); q.data.materials.append(gold)
        for k in range(7): a = math.pi + (k + .5) * math.pi / 7; bpy.ops.mesh.primitive_uv_sphere_add(radius=.06, segments=12, ring_count=8, location=(1.06 * math.cos(a), .02 + .72 * math.sin(a), .78)); bpy.context.object.data.materials.append(eisen)
    if n == 'geld': # Bierkrug und Münzen
        bier = mat('bier', 0xe08a14, .25, col2=0xffb83a, noise=.05); schaum = mat('schaum', 0xfff6e0, .7); holz = mat('holz', 0x8a5228, .6)
        for i in range(13): bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.21, depth=.07, location=(-1.1 + (i % 7) * .24, -.4 - .13 * (i % 2), -1.22 + .16 * (i // 7) + .05 * (i % 3)), rotation=(random.uniform(.2, 1.3), random.uniform(-.5, .5), 0)); bpy.context.object.data.materials.append(gold)
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=.36, depth=.72, location=(.92, -.5, -.8)); bpy.context.object.data.materials.append(bier)
        for z in (-1.08, -.56): bpy.ops.mesh.primitive_torus_add(major_radius=.37, minor_radius=.045, location=(.92, -.5, z)); bpy.context.object.data.materials.append(holz)
        bpy.ops.mesh.primitive_torus_add(major_radius=.2, minor_radius=.055, location=(1.34, -.5, -.8), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(holz)
        for k in range(8): bpy.ops.mesh.primitive_uv_sphere_add(radius=.17, segments=14, ring_count=8, location=(.92 + .22 * math.cos(k * .785), -.5 + .22 * math.sin(k * .785), -.42 + .05 * (k % 2))); bpy.context.object.data.materials.append(schaum)
    if n == 'trotz': # Verband und Pflaster: angeschlagen, aber steht noch
        stoff = mat('stoff', 0xf4ead6, .8, col2=0xdccdb0, noise=.15); pfl = mat('pfl', 0xe0a070, .7)
        for z, nx in ((.82, .16), (.98, .1)): bpy.ops.mesh.primitive_torus_add(major_radius=.86, minor_radius=.1, location=(0, .0, z), rotation=(0, nx, 0), major_segments=48, minor_segments=10); q = bpy.context.object; q.scale = (1.0, .5, 1.1); q.data.materials.append(stoff)
        for w in (.5, -.4): bpy.ops.mesh.primitive_cube_add(size=1, location=(.92, -.34, 1.08), rotation=(0, w, 0)); q = bpy.context.object; q.scale = (.11, .05, .5); q.data.materials.append(stoff)
        for w in (.6, -.97): bpy.ops.mesh.primitive_cube_add(size=1, location=(-.66, -.42 - (.02 if w > 0 else 0), -.72), rotation=(0, w, 0)); q = bpy.context.object; q.scale = (.16, .04, .56); b = q.modifiers.new('b', 'BEVEL'); b.width = .03; q.data.materials.append(pfl)
        riss(glow, [(.7, .4), (.56, .1), (.74, -.15), (.6, -.45)], .035)
    l = bpy.data.lights.new('l', 'POINT'); l.energy = 90; l.color = tuple(((c >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)); l.shadow_soft_size = .4; q = bpy.data.objects.new('l', l); q.location = (0, -1.5, -.3); bpy.context.scene.collection.objects.link(q); sun((5, 4, 3), 3.5, (.6, .8, 1), 8)
    os.makedirs(OUT + 'rune', exist_ok=True); camera(10, {'glut': 3.75, 'rausch': 4.0}.get(n, 3.5), PX, PX, (0, 0, {'glut': .36, 'ruf': .16, 'zugabe': .06, 'rausch': .12}.get(n, 0)), 12 if n != 'schild' else 8); render(f'{OUT}rune/{n}.png')
    # zweites Bild: nur was leuchtet, daraus macht runen_webp.py den Lichtschein
    for x in bpy.data.lights: x.energy = 0
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; s.cycles.samples = 8; s.cycles.max_bounces = 0; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; render(f'{OUT}rune/{n}-g.png')

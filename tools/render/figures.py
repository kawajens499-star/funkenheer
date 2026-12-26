# Figuren unserer Welt aus den CC0-Modellen: Farben, Bögen, Köcher, Dornen
from lib import *
def P(*a): return [o for o in a]
def hide(objs, names):
    for o in list(objs):
        if any(o.name.split('.')[0] == n for n in names): objs.remove(o); bpy.data.objects.remove(o)
def rig(objs): return [o for o in objs if o.type == 'ARMATURE'][0]
def bow(arm, wood, bone='handslot.l'):
    pts = [(0, 0, .95), (0, -.12, .8), (0, .2, .42), (0, .28, 0), (0, .2, -.42), (0, -.12, -.8), (0, 0, -.95)]
    b = tube(pts, [.02, .035, .055, .07, .055, .035, .02], wood); s = tube([(0, 0, .95), (0, -.02, 0), (0, 0, -.95)], [.012] * 3, mat('sehne', 0xfff6dd, .5, .6)); s.parent = b
    return b
def archer():
    o, a = load(find('Rogue_Hooded.glb')); arm = rig(o); hide(o, ['1H_Crossbow', '2H_Crossbow', 'Knife', 'Knife_Offhand', 'Throwable'])
    recolor(o, frm=.42, to=.515, width=.12, sat=1.2, val=1.35)
    b = bow(arm, mat('bogen', 0xc9752b, .45)); attach(b, arm, 'handslot.l', (0, 0, 0), (0, 60, 0), 1.3)
    q, _ = load(find('quiver.gltf')); r = [x for x in q if x.parent is None][0]; attach(r, arm, 'chest', (.05, .1, -.5), (0, 0, -32), 1.15)
    cr = mat('creme', 0xfff0cf, .8); t = mesh_obj('torus', cr, major_radius=.43, minor_radius=.085, major_segments=24, minor_segments=8); attach(t, arm, 'chest', (0, .37, 0), (90, 0, 0))
    return arm, a, o
def captain():
    o, a = load(find('Mage.glb')); arm = rig(o); hide(o, ['1H_Wand', 'Spellbook', 'Spellbook_open', '2H_Staff'])
    hide(o, ['Mage_Hat'])
    o2 = [x for x in o if x.name.startswith('Mage')]
    recolor(o2, frm=.66, to=.125, width=.12, sat=2.1, val=2.0); recolor(o2, frm=.93, to=.515, width=.09, sat=1.15, val=1.25)
    w, g = mat('stab', 0x6b4128, .6), mat('gold', 0xffc23a, .3, metal=.8); st = tube([(0, 0, -1.1), (0, 0, .3), (0, 0, 1.9)], [.05, .05, .055], w); attach(st, arm, 'chest', (-.80, -.1, .18), (-90, 0, 10))
    hr = mat('haar', 0xb8381a, .42, col2=0xe8622a, noise=.12, noise_scale=3); hd = [x for x in o if 'Head' in x.name][0]; bb = [Vector(c) for c in hd.bound_box]; print('Kopf', [round(v, 2) for v in (*bb[0], *bb[6])])
    k = mesh_obj('uv_sphere', hr, segments=28, ring_count=16, radius=.6); attach(k, arm, 'head', (0, .5, -.1)); k.scale = (1.03, .98, 1.0)
    for q in [((0, .75, -.6), (.05, .55, -1.0), (.0, .0, -1.05), (.1, -.55, -.8)), ((.2, .5, -.6), (.32, .2, -.85), (.25, -.3, -.75), (.3, -.5, -.7)), ((-.2, .5, -.6), (-.3, .2, -.85), (-.22, -.3, -.78), (-.2, -.6, -.7))]: t = tube(q, [.2, .24, .19, .03], hr); attach(t, arm, 'head')
    R = .56; rub, saph, pz = mat('rubin', 0xd0142c, .1, .5), mat('saphir', 0x18a0c8, .1, .5), mat('pelz', 0xf4e8d4, .95, col2=0xd8c4a4, noise=.6, noise_scale=9)
    for r, q, y in [(R, .055, .70), (R + .01, .036, .84)]: t = mesh_obj('torus', g, major_radius=r, minor_radius=q, major_segments=36, minor_segments=10); attach(t, arm, 'head', (0, y, -.09), (90, 0, 0))
    for i in range(8):
        w8 = i / 8 * 6.283; x, z = math.sin(w8), math.cos(w8); c = mesh_obj('cone', g, vertices=14, radius1=.12, radius2=.015, depth=.36); attach(c, arm, 'head', (x * R, 1.0, -.09 + z * R), (-90, 0, 0)); c = mesh_obj('uv_sphere', g, segments=12, ring_count=8, radius=.055); attach(c, arm, 'head', (x * R, 1.19, -.09 + z * R))
        c = mesh_obj('uv_sphere', rub if i % 2 == 0 else saph, segments=12, ring_count=8, radius=.075); attach(c, arm, 'head', (x * R * 1.08, .77, -.09 + z * R * 1.08))
    for i in range(16): w8 = i / 16 * 6.283; c = mesh_obj('ico_sphere', pz, subdivisions=2, radius=.15); attach(c, arm, 'chest', (math.sin(w8) * .47, .22, math.cos(w8) * .40 - .04))
    for sd in (-1, 1): c = mesh_obj('uv_sphere', g, segments=18, ring_count=12, radius=.23); attach(c, arm, 'chest', (sd * .52, .12, 0)); c.scale = (1, .8, 1.1)
    hk = tube([(0, 0, 1.85), (0, -.05, 2.2), (0, -.45, 2.2), (0, -.5, 1.95)], [.05, .05, .045, .03], g); hk.parent = st
    for z, r1, h in [(1.92, .2, .16), (1.36, .22, .08)]: c = mesh_obj('cone', g, vertices=6, radius1=r1, radius2=.06 if h > .1 else r1, depth=h); c.parent = st; c.location = (0, -.5, z)
    l = mesh_obj('cylinder', mat('licht', 0xffb52e, .5, 9), vertices=6, radius=.15, depth=.42); l.parent = st; l.location = (0, -.5, 1.62)
    return arm, a, o
def horns(arm, m, spec, bone='head'):
    for (p, q, r, w) in spec:
        t = tube([p, q, r], [w, w * .75, .012], m); attach(t, arm, bone)
THORN = [((.38, .5, 0), (.7, .62, 0), (.86, 1.05, .1), .13), ((-.38, .5, 0), (-.7, .62, 0), (-.86, 1.05, .1), .13)]
def grunt(v):
    f = ['Skeleton_Minion.glb', 'Skeleton_Rogue.glb', 'Skeleton_Warrior.glb'][v]
    o, a = load(find(f)); arm = rig(o); bone = mat('horn', 0xf3dfb4, .5, col2=0xd9b27a, noise_scale=3)
    if v == 0:
        cl = [x for x in o if 'Cloak' in x.name or 'Body' in x.name]
        for x in cl: x.material_slots[0].material = x.material_slots[0].material.copy() if x is cl[0] else cl[0].material_slots[0].material
        recolor(cl, frm=.05, to=-.012, width=.045, sat=1.4, val=.8)
    else: recolor(o, frm=.95, to=.975, width=.08, sat=1.25, val=1.3)
    if v < 2: horns(arm, bone, THORN)
    w = find(['Skeleton_Blade.gltf', 'Skeleton_Axe.gltf', 'Skeleton_Blade.gltf'][v]); q, _ = load(w); r = [x for x in q if x.parent is None][0]; attach(r, arm, 'handslot.r')
    if v != 1: q, _ = load(find('Skeleton_Shield_Small_A.gltf')); r = [x for x in q if x.parent is None][0]; attach(r, arm, 'handslot.l')
    return arm, a, o
def brute():
    o, a = load(find('Skeleton_Warrior.glb')); arm = rig(o); bone = mat('horn', 0xf3dfb4, .5, col2=0xd9b27a, noise_scale=3); recolor(o, frm=.95, to=.94, width=.08, sat=1.2, val=1.1)
    q, _ = load(find('axe_2handed.gltf')); r = [x for x in q if x.parent is None][0]; attach(r, arm, 'handslot.r', scale=1.15)
    iron = mat('eisen', 0x6d6580, .4, metal=.6, col2=0x4d4560, noise=.2)
    for s in (-1, 1):
        k = mesh_obj('uv_sphere', iron, segments=20, ring_count=10, radius=.42); attach(k, arm, 'chest', (s * .52, .3, 0)); k.scale = (1, .8, 1)
        for i, (x, y, z) in enumerate([(.25, .35, 0), (.42, .1, .1), (.05, .42, -.1)]):
            t = tube([(s * (.5 + x * .6), .3 + y * .6, z), (s * (.5 + x * 1.5), .3 + y * 1.5, z), (s * (.5 + x * 2.2), .3 + y * 2.3, z)], [.09, .06, .01], bone); attach(t, arm, 'chest')
    return arm, a, o
def gear(name, arm, bone, **kw):
    q, _ = load(find(name)); r = [x for x in q if x.parent is None][0]; attach(r, arm, bone, **kw); return r
def plume(arm, m, pts, r=(.05, .13, .12, .02)): t = tube(pts, r, m); attach(t, arm, 'head'); return t
def paint(o, name, m):
    for x in o:
        if x.name.startswith(name): x.data.materials.clear(); x.data.materials.append(m)
def swordsman():
    o, a = load(find('Barbarian.glb')); arm = rig(o); hide(o, ['1H_Axe', '1H_Axe_Offhand', '2H_Axe', 'Mug', 'Barbarian_Round_Shield', 'Barbarian_Hat'])
    paint(o, 'Barbarian_Cape', mat('umhang', 0x0f97a8, .75, col2=0x0b7d92, noise=.2)); hr = mat('blond', 0xe0912c, .6, col2=0xf6c25a, noise=.3, noise_scale=5); k = mesh_obj('uv_sphere', hr, segments=24, ring_count=12, radius=.57); attach(k, arm, 'head', (0, .56, -.08)); k.scale = (1, .95, 1)
    gear('sword_2handed_color.gltf', arm, 'handslot.r', scale=1.15)
    cloth = mat('tuch', 0x12a4b4, .7); t = mesh_obj('torus', cloth, major_radius=.56, minor_radius=.1, major_segments=28, minor_segments=8); attach(t, arm, 'head', (0, .5, -.03), (84, 0, 0))
    for s in (-1, 1): k = tube([(s * .05, .5, -.6), (s * .18, .4, -.95), (s * .3, .05, -1.1)], [.09, .1, .02], cloth); attach(k, arm, 'head')
    return arm, a, o
def knight():
    o, a = load(find('Knight.glb')); arm = rig(o); hide(o, ['1H_Sword_Offhand', '2H_Sword', 'Badge_Shield', 'Round_Shield', 'Spike_Shield'])
    recolor([x for x in o if x.type == 'MESH'], frm=.0, to=.515, width=.09, sat=1.15, val=1.25)
    paint(o, 'Knight_Cape', mat('umhang', 0x0f97a8, .75, col2=0x0b7d92, noise=.2))
    fe = mat('feder', 0x16b6c4, .6, col2=0x0f8fa5, noise=.3, noise_scale=5); plume(arm, fe, [(0, 1.0, .3), (0, 1.45, .1), (0, 1.35, -.5), (0, .8, -.95)], (.08, .17, .18, .03))
    return arm, a, o
def mage():
    o, a = load(find('Mage.glb')); arm = rig(o); hide(o, ['1H_Wand', 'Spellbook', 'Spellbook_open', '2H_Staff'])
    m = [x for x in o if x.type == 'MESH']; recolor(m, frm=.75, to=.63, width=.12, sat=1.25, val=1.25); recolor(m, frm=.93, to=.515, width=.09, sat=1.15, val=1.25)
    st = gear('staff.gltf', arm, 'handslot.r'); k = mesh_obj('uv_sphere', mat('kugel', 0x46d8ff, .3, 6), segments=16, ring_count=8, radius=.2); k.parent = st; k.location = (0, 0, 1.25)
    return arm, a, o
def shieldman():
    o, a = load(find('Skeleton_Warrior.glb')); arm = rig(o); recolor([x for x in o if x.type == 'MESH'], frm=.95, to=.975, width=.08, sat=1.3, val=1.3)
    r = gear('Skeleton_Shield_Large_A.gltf', arm, 'handslot.l', scale=1.35); gear('Skeleton_Axe.gltf', arm, 'handslot.r'); paint([x for x in bpy.data.objects if x.type == 'MESH' and 'Shield' in x.name], '', mat('schild', 0xa3121f, .45, col2=0xd8323a, noise=.3, noise_scale=3)); b = mesh_obj('uv_sphere', mat('buckel', 0xffc23a, .3, metal=.8), segments=16, ring_count=8, radius=.22); b.parent = r; b.location = (0, .0, .22); return arm, a, o
def runner():
    o, a = load(find('Skeleton_Minion.glb')); arm = rig(o); ye = mat('gift', 0xffb400, .5, 1.2); horns(arm, ye, THORN); recolor([x for x in o if 'Cloak' in x.name], frm=.05, to=.13, width=.06, sat=1.8, val=1.6)
    k = mesh_obj('uv_sphere', mat('schopf', 0xff8a12, .6, .5), segments=16, ring_count=8, radius=.5); attach(k, arm, 'head', (0, .75, -.1)); k.scale = (.75, .5, .9)
    for s in 'lr': gear('Skeleton_Blade.gltf', arm, 'handslot.' + s, scale=.8)
    return arm, a, o
def shaman():
    o, a = load(find('Skeleton_Mage.glb')); arm = rig(o); recolor([x for x in o if x.type == 'MESH' and ('Hat' in x.name or 'Body' in x.name)], sat=1.7, val=1.35, frm=None)
    st = gear('Skeleton_Staff.gltf', arm, 'handslot.r', scale=1.2); k = mesh_obj('uv_sphere', mat('fluch', 0xb43cff, .3, 7), segments=16, ring_count=8, radius=.26); k.parent = st; k.location = (0, 0, 1.3); return arm, a, o
def king():
    arm, a, o = brute(); g = mat('krone', 0xffc23a, .3, metal=.8); t = mesh_obj('torus', g, major_radius=.6, minor_radius=.08, major_segments=28, minor_segments=8); attach(t, arm, 'head', (0, .95, 0), (90, 0, 0))
    for i in range(8): w7 = i / 8 * 6.283; c = mesh_obj('cone', g, vertices=5, radius1=.13, radius2=0, depth=.55); attach(c, arm, 'head', (math.sin(w7) * .6, 1.2, math.cos(w7) * .6), (-90, 0, 0))
    em = mat('kglut', 0xff4a12, .4, 5)
    for s in (-1, 1): e = mesh_obj('uv_sphere', em, segments=10, ring_count=6, radius=.1); attach(e, arm, 'head', (s * .2, .42, .53))
    cp = mat('mantel', 0x7a0f1e, .7, col2=0x4d0a1c, noise=.3, noise_scale=3); m = mesh_obj('cube', cp, size=1); attach(m, arm, 'chest', (0, -.45, -.5), (12, 0, 0)); m.scale = (1.5, 1.9, .1); md = m.modifiers.new('b', 'BEVEL'); md.width = .04
    return arm, a, o

def spearman():
    arm, a, o = grunt(1); hide(o, ['Skeleton_Axe'])
    for x in list(bpy.data.objects):
        if 'Skeleton_Axe' in x.name: bpy.data.objects.remove(x)
    wd, st = mat('speer', 0x7a4a28, .6), mat('spitze', 0xf2f4ff, .25, metal=.6); sp = tube([(0, 0, -1.3), (0, 0, 0), (0, 0, 2.5)], [.055, .06, .055], wd); sp.name = 'speerschaft'; attach(sp, arm, 'chest', (-.78, -.1, .35), (-90, 0, 0), 1)
    c = mesh_obj('cone', st, vertices=4, radius1=.2, radius2=0, depth=.8); c.parent = sp; c.location = (0, 0, 2.85); rd = mat('wimpel', 0xe0202c, .7); t = mesh_obj('cone', rd, vertices=4, radius1=.26, radius2=.05, depth=.34); t.parent = sp; t.location = (0, 0, 2.35)
    k = tube([(0, .9, .3), (0, 1.45, .1), (0, 1.3, -.45), (0, .75, -.8)], [.08, .17, .16, .03], rd); attach(k, arm, 'head'); return arm, a, o
def giant():
    """Eisgolem: Felsbrocken an den Knochen des Barbaren, dessen Körper unsichtbar bleibt"""
    o, a = load(find('Barbarian.glb')); arm = rig(o); R = random.Random(5)
    for x in o:
        if x.type == 'MESH': x.hide_render = True
    fels, dunkel = mat('gfels', 0x7d9cc4, .8, col2=0x3f5f92, noise=.5, noise_scale=1.6), mat('gdunkel', 0x2c4266, .85, col2=0x1d2d4a, noise=.4, noise_scale=2)
    eis, schnee, glut = mat('geis', 0x7fe0ff, .12, .55, col2=0x3aa8e8, noise=.3, noise_scale=2), mat('gschnee', 0xf4fbff, .9, .12), mat('gglut', 0x7ff4ff, .4, 7)
    def fel(m, bone, loc, sc, rot=(0, 0, 0), sub=2, amp=.13):
        x = mesh_obj('ico_sphere', m, subdivisions=sub, radius=1)
        for v in x.data.vertices: v.co *= 1 + R.uniform(-amp, amp)
        for p in x.data.polygons: p.use_smooth = False
        attach(x, arm, bone, loc, rot); x.scale = sc; b = x.modifiers.new('b', 'BEVEL'); b.width = .035; b.segments = 2; return x
    def kristall(bone, loc, rot, l, r): x = mesh_obj('cone', eis, vertices=6, radius1=r, radius2=r * .12, depth=l); attach(x, arm, bone, loc, rot); return x
    fel(dunkel, 'hips', (0, .05, 0), (.36, .24, .3)); fel(fels, 'spine', (0, .16, .02), (.42, .3, .34)); fel(fels, 'chest', (0, .16, -.02), (.66, .4, .46)); fel(schnee, 'chest', (0, .4, .02), (.36, .1, .2), amp=.08)
    licht = mat('glicht', 0x35d6ff, .25, 5, col2=0x9ff4ff, noise=.4, noise_scale=3)
    for x, y, z, l, r, w in ((0, .34, -.4, .8, .17, 0), (-.27, .24, -.38, .55, .12, 22), (.27, .24, -.38, .55, .12, -22), (0, .02, -.42, .45, .11, 0)): q = mesh_obj('cone', licht, vertices=6, radius1=r, radius2=r * .1, depth=l); attach(q, arm, 'chest', (x, y, z), (-90 - 40, 0, w))  # leuchtende Kristalle auf dem Rücken
    fel(eis, 'chest', (0, .08, .4), (.2, .24, .1), sub=1)                                                                    # Herz aus Eis
    fel(fels, 'head', (0, .16, .2), (.27, .25, .27)); fel(dunkel, 'head', (0, .27, .33), (.29, .07, .16), sub=1, amp=.06); fel(eis, 'head', (0, -.02, .4), (.17, .22, .12), (12, 0, 0), sub=1)  # Kopf, Braue, Eisbart
    for s in (-1, 1):
        e = mesh_obj('uv_sphere', glut, segments=10, ring_count=6, radius=.055); attach(e, arm, 'head', (s * .11, .19, .46))
        kristall('head', (s * .24, .4, .08), (-90 + 25, 0, s * -30), .42, .09)
        c = '.l' if s > 0 else '.r'
        fel(fels, 'upperarm' + c, (0, .06, 0), (.36, .34, .38)); fel(schnee, 'chest', (s * .54, .44, .02), (.2, .08, .2), amp=.08); fel(licht, 'lowerarm' + c, (0, .24, -.24), (.13, .17, .08), sub=1)
        for x, y, z, l, w in ((.5, .62, -.1, .62, 24), (.72, .5, .06, .46, 48), (.4, .55, -.32, .5, 12)): kristall('chest', (s * x, y, z), (-90 - 14, s * w, 0), l, .13)
        fel(dunkel, 'lowerarm' + c, (0, .02, 0), (.2, .24, .2)); fel(fels, 'lowerarm' + c, (0, .24, 0), (.29, .3, .3)); fel(fels, 'hand' + c, (0, .1, 0), (.32, .27, .32)); kristall('lowerarm' + c, (0, .16, -.28), (-150, 0, 0), .4, .1)
        fel(dunkel, 'upperleg' + c, (0, .08, 0), (.22, .22, .22)); fel(fels, 'lowerleg' + c, (0, .05, 0), (.25, .2, .27)); fel(fels, 'foot' + c, (0, .1, -.02), (.25, .24, .16))
    return arm, a, o

def meister():
    """Sägemeister: der Hüne mit einem Sägeblatt als Waffe und Lederschürze"""
    arm, a, o = brute()
    for x in list(bpy.data.objects):
        if 'axe_2handed' in x.name: x.hide_render = True
    st, led, rot = mat('saegestahl', 0xd6dcea, .25, metal=.8), mat('leder', 0x7a4526, .7, col2=0x5a2f1a, noise=.3), mat('tuch', 0xd8302c, .7); g = bpy.data.objects.new('blatt', None); bpy.context.scene.collection.objects.link(g); attach(g, arm, 'handslot.r', (0, .0, 0))
    stiel = mesh_obj('cylinder', led, vertices=10, radius=.07, depth=1.7); stiel.parent = g; stiel.location = (0, .5, 0); stiel.rotation_euler = (math.pi / 2, 0, 0); d = mesh_obj('cylinder', st, vertices=36, radius=.72, depth=.08); d.parent = g; d.location = (0, 1.4, 0); d.rotation_euler = (0, math.pi / 2, 0)
    for i in range(14): w = i / 14 * 6.283; z = mesh_obj('cone', st, vertices=4, radius1=.13, radius2=0, depth=.26); z.parent = g; z.location = (0, 1.4 + math.cos(w) * .78, math.sin(w) * .78); z.rotation_euler = (w - math.pi / 2 + math.pi, 0, 0) if False else (math.atan2(-math.cos(w), math.sin(w)), 0, 0)
    n = mesh_obj('cylinder', rot, vertices=16, radius=.2, depth=.14); n.parent = g; n.location = (0, 1.4, 0); n.rotation_euler = (0, math.pi / 2, 0); t = mesh_obj('torus', rot, major_radius=.56, minor_radius=.11, major_segments=24, minor_segments=8); attach(t, arm, 'head', (0, .62, 0), (90, 0, 0)); return arm, a, o
def graeber():
    """Totengräber: der Hexer mit Laterne und Grabstein auf dem Rücken"""
    arm, a, o = shaman(); st, moos, gl = mat('grabstein', 0x8a94a0, .85, col2=0x5c6672, noise=.5, noise_scale=2), mat('moos', 0x5c8a4a, .9), mat('ggl', 0x7dff9a, .4, 8)
    b = mesh_obj('cube', st, size=1); attach(b, arm, 'chest', (0, .45, -.52), (8, 0, 0)); b.scale = (.95, 1.2, .24); r = mesh_obj('cylinder', st, vertices=24, radius=.475, depth=.24); attach(r, arm, 'chest', (0, 1.05, -.6), (8, 0, 0)); m = mesh_obj('uv_sphere', moos, segments=12, ring_count=8, radius=.3); attach(m, arm, 'chest', (.3, 1.36, -.62)); m.scale = (1, .35, .6)
    for s in (-1, 1): e = mesh_obj('uv_sphere', gl, segments=10, ring_count=6, radius=.09); attach(e, arm, 'head', (s * .19, .4, .5))
    return arm, a, o
def kerker():
    """Kerkermeister: Schildträger mit Ketten, Schlüsselring und Eisenkappe"""
    arm, a, o = shieldman(); ei, go = mat('kette', 0x565066, .35, metal=.8, col2=0x8d86a0, noise=.1), mat('schluessel', 0xffc23a, .3, metal=.8)
    k = mesh_obj('uv_sphere', ei, segments=20, ring_count=12, radius=.6); attach(k, arm, 'head', (0, .62, 0)); k.scale = (1, .62, 1)
    for i in range(5): c = mesh_obj('cone', ei, vertices=6, radius1=.1, radius2=0, depth=.42); w = i / 5 * 6.283; attach(c, arm, 'head', (math.sin(w) * .42, 1.02, math.cos(w) * .42), (-90, 0, 0))
    for i in range(12): w = -1 + i / 11 * 2; t = mesh_obj('torus', ei, major_radius=.11, minor_radius=.035, major_segments=12, minor_segments=6); attach(t, arm, 'chest', (w * .6, .28 - w * .5, .36 - abs(w) * .1), (0, 90 * (i % 2), 45))
    r = mesh_obj('torus', go, major_radius=.2, minor_radius=.035, major_segments=20, minor_segments=6); attach(r, arm, 'hips', (.42, .05, .2), (0, 60, 0)); return arm, a, o

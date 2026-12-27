# Gegner je Ort: gleiche Rollen (g0 g1 g2 runner shield spear brute), eigenes Aussehen, dazu ein besonderer Gegner (x)
from figures import *
from mathutils import Matrix, Vector
def frisch(glb, weg=()):
    o, a = load(find(glb)); arm = rig(o); hide(o, ['1H_Axe', '1H_Axe_Offhand', '2H_Axe', 'Barbarian_Round_Shield', 'Mug', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Knife_Offhand', 'Throwable', '1H_Sword', '1H_Sword_Offhand', '2H_Sword', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', *weg]); return o, a, arm
def haut(o): return [x for x in o if x.type == 'MESH']
def kugel(arm, m, bone, p, r, sc=(1, 1, 1), rot=(0, 0, 0)): q = mesh_obj('uv_sphere', m, segments=24, ring_count=14, radius=r); attach(q, arm, bone, p, rot); q.scale = sc; return q
def reif(arm, m, bone, p, R, r, rot=(90, 0, 0)): q = mesh_obj('torus', m, major_radius=R, minor_radius=r, major_segments=28, minor_segments=8); attach(q, arm, bone, p, rot); return q
def klotz(arm, m, bone, p, sc, rot=(0, 0, 0), b=.04): q = mesh_obj('cube', m, size=1); attach(q, arm, bone, p, rot); q.scale = sc; v = q.modifiers.new('b', 'BEVEL'); v.width = b; v.segments = 2; return q
def an(t, q, loc, rot=(0, 0, 0)): q.parent = t; q.location = loc; q.rotation_euler = [math.radians(v) for v in rot]; return q
def leer_(arm, bone, loc=(0, 0, 0), rot=(0, 0, 0), s=1): g = bpy.data.objects.new('griff', None); bpy.context.scene.collection.objects.link(g); attach(g, arm, bone, loc, rot, s); return g
def speer(arm, kopf, farbe, schaft=0x7a4a28):
    """Lange Waffe, liegt beim Laufen über der Schulter (bake_fig.py dreht 'speerschaft')"""
    sp = tube([(0, 0, -1.3), (0, 0, 0), (0, 0, 2.5)], [.055, .06, .055], mat('speer', schaft, .6)); sp.name = 'speerschaft'; attach(sp, arm, 'chest', (-.78, -.1, .35), (-90, 0, 0), 1); st = mat('spitze', 0xf2f4ff, .25, metal=.6)
    if kopf == 'spitze': an(sp, mesh_obj('cone', st, vertices=4, radius1=.2, radius2=0, depth=.8), (0, 0, 2.85))
    if kopf == 'haken': an(sp, tube([(0, 0, 0), (0, 0, .5), (0, -.35, .75), (0, -.6, .4)], [.07, .07, .06, .01], st), (0, 0, 2.4)); an(sp, mesh_obj('cone', st, vertices=4, radius1=.12, radius2=0, depth=.5), (0, 0, 3))
    if kopf == 'sense': an(sp, tube([(0, .1, 0), (0, -.4, .28), (0, -1.0, .2), (0, -1.45, -.25)], [.07, .16, .13, .01], st), (0, 0, 2.45))
    if kopf == 'beil': q = an(sp, mesh_obj('cylinder', st, vertices=20, radius=.45, depth=.07), (0, -.2, 2.35), (0, 90, 0)); an(sp, mesh_obj('cone', st, vertices=4, radius1=.13, radius2=0, depth=.7), (0, 0, 2.85))
    if kopf == 'bohrer':
        for i in range(4): an(sp, mesh_obj('cone', st, vertices=8, radius1=.26 - i * .06, radius2=.05, depth=.34), (0, 0, 2.5 + i * .22))
    an(sp, mesh_obj('cone', mat('wimpel', farbe, .7), vertices=4, radius1=.26, radius2=.05, depth=.34), (0, 0, 2.2))
# ── Kopfbedeckungen und Werkzeug ──
def muetze(arm, col, z=.0):
    w, b = mat('wolle', col, .95, col2=col, noise=.35, noise_scale=9), mat('bund', 0x3a2420, .95, col2=0x4e3028, noise=.4, noise_scale=9); kugel(arm, w, 'head', (0, .66 + z, -.04), .60, (1, .82, 1)); reif(arm, b, 'head', (0, .66 + z, -.02), .54, .12, (84, 0, 0)); kugel(arm, b, 'head', (0, 1.2 + z, -.1), .17)
def grubenhelm(arm, col=0xffb52a, hoch=0):
    m, l = mat('helm', col, .4, col2=col, noise=.05), mat('lampe', 0xfff2b0, .3, 14); kugel(arm, m, 'head', (0, .62 + hoch, -.02), .64, (1, .82, 1.02)); q = mesh_obj('cylinder', m, vertices=28, radius=.76, depth=.07); attach(q, arm, 'head', (0, .62 + hoch, .04), (84, 0, 0))
    kugel(arm, mat('fassung', 0x4a3a30, .5, metal=.6), 'head', (0, .9 + hoch, .46), .2); kugel(arm, l, 'head', (0, .92 + hoch, .56), .17)
def hacke(arm, s=1):
    g = leer_(arm, 'handslot.r', s=s); an(g, tube([(0, 0, -.3), (0, 0, .5), (0, 0, 1.25)], [.06, .06, .07], mat('stiel', 0x8a5a32, .6)), (0, 0, 0)); st = mat('hackstahl', 0xc8d2e0, .3, metal=.7); an(g, tube([(0, -.75, .95), (0, -.35, 1.2), (0, 0, 1.27), (0, .35, 1.2), (0, .75, .95)], [.01, .09, .12, .09, .01], st), (0, 0, 0))
def bretter(arm, m, dunkel, hoch=1.9, breit=1.35):
    g = leer_(arm, 'handslot.l', (0, .1, 0)); 
    for i in range(4): q = mesh_obj('cube', m, size=1); an(g, q, (-breit / 2 + (i + .5) * breit / 4, 0, .1)); q.scale = (breit / 4 - .03, .12, hoch * (1 - .05 * (i % 2))); v = q.modifiers.new('b', 'BEVEL'); v.width = .03
    for z in (-.5, .6): q = mesh_obj('cube', dunkel, size=1); an(g, q, (0, 0, z)); q.scale = (breit, .26, .16)
def augen(o, col, st=9):
    for x in o:
        if 'Eyes' in x.name: x.data.materials.clear(); x.data.materials.append(mat('augen', col, .3, st))
# ── Sägemühle: Holzfällerbande ──
HOLZ = dict(rot=0xc8261c, braun=0x7a4526)
def dorf(k):
    leer = k == 'o'; k = 'x' if leer else k # o = Stammträger, der seinen Stamm schon geworfen hat
    if k in ('g0', 'runner', 'spear'):
        o, a, arm = frisch('Rogue.glb', ['Rogue_Cape']); recolor(haut(o), frm=.42, to=.0, width=.12, sat=1.35, val=1.5); muetze(arm, {'g0': 0xc8261c, 'runner': 0xff9a12, 'spear': 0x8c2a1c}[k])
    else:
        o, a, arm = frisch('Barbarian.glb', ['Barbarian_Hat', 'Barbarian_Cape']); recolor(haut(o), frm=.57, to=.0, width=.09, sat=1.9, val=1.25); 
        if k != 'brute': muetze(arm, {'g1': 0xb02018, 'g2': 0x7a4526, 'shield': 0xc8261c, 'x': 0xc8261c}[k])
        else: fell = mat('fell', 0x6a4224, .95, col2=0x3f2614, noise=.6, noise_scale=7); kugel(arm, fell, 'chest', (0, .28, -.12), .62, (1.3, .6, .95)); muetze(arm, 0x8c1a14)
    if k == 'g0' or k == 'g1': gear('axe_1handed.gltf', arm, 'handslot.r', scale=1.15)
    if k == 'g2': gear('axe_1handed.gltf', arm, 'handslot.r', scale=1.1); gear('shield_round_barbarian.gltf', arm, 'handslot.l')
    if k == 'runner':
        for s in 'lr': gear('axe_1handed.gltf', arm, 'handslot.' + s, scale=.85)
    if k == 'shield': bretter(arm, mat('planke', 0xb0703a, .7, col2=0x8a5026, noise=.3, noise_scale=4), mat('leiste', 0x5e3318, .7)); gear('axe_1handed.gltf', arm, 'handslot.r')
    if k == 'spear': speer(arm, 'haken', 0xe0202c)
    if k == 'brute': gear('axe_2handed.gltf', arm, 'handslot.r', scale=1.35)
    if k == 'x' and not leer: # Stammträger: der Stamm liegt quer vor der Brust
        g = leer_(arm, 'chest', (0, .02, .74), (0, 24, 10))
        for q in baumstamm(2.9, .36): q.parent = g
    return arm, a, o
# ── Nebelfriedhof: Skelette ohne Dornen, dunkles Leichentuch, grüne Augen ──
def friedhof(k):
    f = {'g0': 'Skeleton_Minion.glb', 'g1': 'Skeleton_Rogue.glb', 'g2': 'Skeleton_Warrior.glb', 'runner': 'Skeleton_Minion.glb', 'shield': 'Skeleton_Warrior.glb', 'spear': 'Skeleton_Rogue.glb', 'brute': 'Skeleton_Warrior.glb', 'x': 'Skeleton_Warrior.glb'}[k]
    o, a, arm = frisch(f, ['Skeleton_Minion_Cloak'] if k == 'runner' else ['Skeleton_Warrior_Cloak'] if k == 'x' else ()); tuch = {'g0': 0x4a2a5e, 'g1': 0x7a1f3a, 'g2': 0x3a2a55, 'spear': 0x2f4a3a, 'shield': 0x4a2a5e, 'brute': 0x5a1a34}.get(k)
    recolor([x for x in haut(o) if not any(w in x.name for w in ('Cloak', 'Cape', 'Hood', 'Eyes'))], sat=.75, val=1.35)
    if tuch:
        for w in ('Skeleton_Minion_Cloak', 'Skeleton_Rogue_Cape', 'Skeleton_Rogue_Hood', 'Skeleton_Warrior_Cloak'): paint(o, w, mat('leichentuch', tuch, .9, col2=tuch, noise=.4, noise_scale=6))
    gr = 0x6dff8a; augen(o, gr); r = lambda n, b, **kw: gear(n, arm, b, **kw)
    if k in ('g0', 'g2', 'shield'): r('Skeleton_Blade.gltf', 'handslot.r')
    if k == 'g1': r('Skeleton_Axe.gltf', 'handslot.r')
    if k == 'g2': r('Skeleton_Shield_Small_B.gltf', 'handslot.l')
    if k == 'runner':
        for s in 'lr': r('Skeleton_Blade.gltf', 'handslot.' + s, scale=.8)
        kugel(arm, mat('irrlicht', gr, .5, 5), 'chest', (0, .1, .05), .24)
    if k == 'shield': bretter(arm, mat('sarg', 0x6a4632, .7, col2=0x4a2e20, noise=.3, noise_scale=4), mat('beschlag', 0xb8a070, .4, metal=.6), 2.1, 1.25)
    if k == 'spear': speer(arm, 'sense', 0x4a2a5e, 0x4a3a30)
    if k == 'brute': r('axe_2handed.gltf', 'handslot.r', scale=1.2); [kugel(arm, mat('knochen', 0xf0e6cc, .6), 'chest', (s * .56, .34, 0), .34, (1, .8, 1)) for s in (-1, 1)]; horns(arm, mat('knochen', 0xf0e6cc, .6), THORN)
    if k == 'x': # Wiedergänger: grünes Feuer zwischen den Rippen, steht einmal wieder auf
        g = mat('gruft', gr, .4, 6); kugel(arm, g, 'chest', (0, .06, .08), .32); r('Skeleton_Axe.gltf', 'handslot.r', scale=1.25); r('Skeleton_Shield_Small_A.gltf', 'handslot.l')
        for x, h, w in ((0, 1.6, 0), (-.28, 1.35, 12), (.28, 1.35, -12)): attach(tube([(0, 0, 0), (.05, 0, .3), (0, 0, .62)], [.16, .13, .01], g), arm, 'head', (x, h - .5, -.05), (-90, w, 0))
    return arm, a, o
# ── Bergwerk: Grubenkerle mit Helmlampe und Spitzhacke ──
def mine(k):
    if k in ('g1', 'runner', 'spear'):
        o, a, arm = frisch('Rogue.glb', ['Rogue_Cape']); recolor(haut(o), frm=.42, to=.045 if k != 'runner' else .09, width=.12, sat=1.5, val=1.6)
    else:
        o, a, arm = frisch('Barbarian.glb', ['Barbarian_Hat', 'Barbarian_Cape']); recolor(haut(o), frm=.57, to=.03 if k != 'g2' else .0, width=.09, sat=2, val=1.2)
    grubenhelm(arm, {'g0': 0xffb52a, 'g1': 0xf08a1c, 'g2': 0xd8402a, 'runner': 0xffd84a, 'brute': 0xc8342a, 'x': 0xd8302a}.get(k, 0xffb52a)); kohle, ei = mat('kohle', 0x3a3038, .8, col2=0x201a22, noise=.4), mat('blech', 0x8a93a4, .4, metal=.7, col2=0x5c6474, noise=.2, noise_scale=3)
    if k in ('g0', 'g1', 'g2'): hacke(arm)
    if k == 'g2': gear('shield_round.gltf', arm, 'handslot.l')
    if k == 'runner':
        for s in 'lr': gear('dagger.gltf', arm, 'handslot.' + s)
    if k == 'shield': bretter(arm, ei, mat('rost', 0xb04a22, .7, metal=.4), 1.8, 1.45); hacke(arm, .8)
    if k == 'spear': speer(arm, 'bohrer', 0xf08a1c)
    if k == 'brute':
        g = leer_(arm, 'handslot.r'); an(g, tube([(0, 0, -.6), (0, 0, .6), (0, 0, 1.7)], [.09, .09, .1], mat('stiel', 0x8a5a32, .6)), (0, 0, 0)); q = an(g, mesh_obj('cube', ei, size=1), (0, 0, 1.7)); q.scale = (.62, 1.25, .62); v = q.modifiers.new('b', 'BEVEL'); v.width = .09; v.segments = 3
        for s in (-1, 1): kugel(arm, ei, 'chest', (s * .56, .32, 0), .36, (1, .8, 1))
    if k == 'x': # Sprengmeister: Pulverfass auf dem Rücken, die Lunte brennt
        f, b, gl = mat('fass', 0xc8301c, .6, col2=0x9a2014, noise=.2, noise_scale=4), mat('reifen', 0x3a3038, .4, metal=.7), mat('funke', 0xffd24a, .4, 22); q = mesh_obj('cylinder', f, vertices=24, radius=.62, depth=1.35); attach(q, arm, 'chest', (0, .25, -.86), (90, 0, 0)); v = q.modifiers.new('b', 'BEVEL'); v.width = .1; v.segments = 3
        for h in (-.35, .85): reif(arm, b, 'chest', (0, h, -.86), .63, .05)
        attach(tube([(0, 0, 0), (.05, 0, .3), (.2, 0, .5)], [.04, .04, .035], kohle), arm, 'chest', (0, .92, -.86), (-90, 0, 0)); kugel(arm, gl, 'chest', (.2, 1.48, -.86), .17); hacke(arm, .8)
    return arm, a, o
# ── Verlies: Kerkerwachen, Eisen und Kapuzen in Weinrot ──
def verlies(k):
    if k in ('g0', 'runner', 'spear'):
        o, a, arm = frisch('Rogue_Hooded.glb'); recolor(haut(o), frm=.42, to=1.0 if k != 'runner' else .06, width=.12, sat=1.1, val=.62 if k != 'runner' else 1.6)
    elif k in ('brute', 'x'):
        o, a, arm = frisch('Barbarian.glb', ['Barbarian_Hat', 'Barbarian_Cape']); recolor(haut(o), frm=.57, to=.92, width=.09, sat=1.6, val=.75)
        ka, ro = mat('kapuze', 0x3a1428, .85, col2=0x2a0e20, noise=.3, noise_scale=6), mat('schlitz', 0xff5a2a, .4, 9); kugel(arm, ka, 'head', (0, .46, -.01), .64, (1, 1.05, 1.0)); q = mesh_obj('cone', ka, vertices=24, radius1=.42, radius2=.02, depth=.7); attach(q, arm, 'head', (0, 1.2, -.12), (-100, 0, 0))
        for s in (-1, 1): kugel(arm, ro, 'head', (s * .2, .5, .58), .085, (1.3, .7, .6))
    else:
        o, a, arm = frisch('Knight.glb'); recolor(haut(o), sat=.8, val=.45); recolor(haut(o), frm=.0, to=.97, width=.09, sat=1.4, val=1.8); paint(o, 'Knight_Cape', mat('umhang', 0x7a1638, .8, col2=0x541028, noise=.2))
    ei = mat('kette', 0x8d8a9c, .35, metal=.8, col2=0x5c586c, noise=.1)
    if k == 'g0': gear('axe_1handed.gltf', arm, 'handslot.r')
    if k in ('g1', 'g2', 'shield'): gear('sword_1handed.gltf', arm, 'handslot.r')
    if k == 'g2': gear('shield_spikes.gltf', arm, 'handslot.l')
    if k == 'runner':
        for s in 'lr': gear('dagger.gltf', arm, 'handslot.' + s)
    if k == 'shield': bretter(arm, mat('eisentuer', 0x6a6478, .45, metal=.7, col2=0x48425a, noise=.2), mat('band', 0xa8324a, .5), 1.9, 1.35)
    if k == 'spear': speer(arm, 'beil', 0xa8203c, 0x4a3038)
    if k == 'brute': gear('axe_2handed.gltf', arm, 'handslot.r', scale=1.35)
    if k == 'x': # Kugelschwinger: Kette mit Eisenkugel
        g = leer_(arm, 'handslot.r'); an(g, tube([(0, 0, -.4), (0, 0, .2), (0, 0, .8)], [.07, .07, .08], mat('stiel', 0x4a3038, .6)), (0, 0, 0))
        for i in range(5): an(g, mesh_obj('torus', ei, major_radius=.11, minor_radius=.04, major_segments=12, minor_segments=6), (0, 0, .9 + i * .16), (90 * (i % 2), 90, 0))
        an(g, mesh_obj('uv_sphere', ei, segments=24, ring_count=14, radius=.46), (0, 0, 2.05))
        for i in range(10): w = i * 2.4; z = 1 - (i + .5) / 5; h = math.sqrt(1 - z * z); d = Vector((math.cos(w) * h, math.sin(w) * h, z)); c = mesh_obj('cone', ei, vertices=6, radius1=.12, radius2=0, depth=.3); c.parent = g; c.location = Vector((0, 0, 2.05)) + d * .55; c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return arm, a, o
# ── Dornenburg: schwarze Garde mit rotem Helmbusch ──
def burg(k):
    if k in ('g1', 'runner'):
        o, a, arm = frisch('Rogue_Hooded.glb'); recolor(haut(o), frm=.42, to=-.01 if k == 'g1' else .07, width=.12, sat=1.6, val=.8 if k == 'g1' else 1.7)
    else:
        o, a, arm = frisch('Knight.glb'); recolor(haut(o), sat=.7, val=.2); recolor(haut(o), frm=.0, to=.985, width=.09, sat=1.6, val=3); paint(o, 'Knight_Cape', mat('umhang', 0xb81420, .7, col2=0x7a0c18, noise=.2))
        fe = mat('feder', 0xf02a2e, .6, col2=0xb0121e, noise=.3, noise_scale=5); plume(arm, fe, [(0, 1.0, .3), (0, 1.45, .1), (0, 1.35, -.5), (0, .8, -.95)], (.08, .17, .18, .03))
    if k in ('g0', 'g1', 'g2', 'shield'): gear('sword_1handed.gltf', arm, 'handslot.r', scale=1.1)
    if k == 'g0': gear('shield_round_color.gltf', arm, 'handslot.l'); recolor([x for x in bpy.data.objects if x.type == 'MESH' and 'shield_round' in x.name], frm=.57, to=.99, width=.2, sat=1.3, val=1.1)
    if k == 'g2': gear('shield_spikes.gltf', arm, 'handslot.l')
    if k == 'runner':
        for s in 'lr': gear('dagger.gltf', arm, 'handslot.' + s, scale=1.2)
    if k == 'shield': bretter(arm, mat('garde', 0xb01824, .45, col2=0x7a0f1a, noise=.2), mat('goldband', 0xffc23a, .3, metal=.8), 1.95, 1.35)
    if k == 'spear': speer(arm, 'spitze', 0xf02a2e, 0x2a2430)
    if k == 'brute': gear('sword_2handed.gltf', arm, 'handslot.r', scale=1.4); horns(arm, mat('horn', 0xf3dfb4, .5), THORN); [kugel(arm, mat('panzer', 0x2c2836, .35, metal=.7), 'chest', (s * .58, .34, 0), .4, (1, .85, 1)) for s in (-1, 1)]
    if k == 'x': # Bannerträger: solange er steht, halten die anderen mehr aus
        ho, go, st = mat('stange', 0x4a2c1a, .6), mat('gold', 0xffc23a, .3, metal=.8), mat('banner', 0xe01c26, .8, .25, col2=0xb01420, noise=.15); g = leer_(arm, 'chest', (0, -.2, -.42), (-90, 0, 0)); an(g, tube([(0, 0, -.4), (0, 0, 1.4), (0, 0, 3.1)], [.07, .07, .07], ho), (0, 0, 0)); an(g, tube([(-.75, 0, 0), (0, 0, 0), (.75, 0, 0)], [.05, .05, .05], ho), (0, 0, 2.95)); an(g, mesh_obj('cone', go, vertices=4, radius1=.14, radius2=0, depth=.5), (0, 0, 3.35))
        q = an(g, mesh_obj('cube', st, size=1), (0, 0, 2.1)); q.scale = (1.35, .06, 1.6); d = an(g, mesh_obj('uv_sphere', go, segments=20, ring_count=10, radius=.36), (0, 0, 2.2)); d.scale = (1, .35, 1); gear('sword_1handed.gltf', arm, 'handslot.r', scale=1.1)
    return arm, a, o
# ── Herbstdamm: nur der besondere Gegner ist neu, ein Trommler ──
# Große Schnurtrommel vor dem Bauch, dicke rote Schlägel, goldene Mütze mit Feder. Die Schlägel führt trommeln() Bild für Bild, die Arme folgen
def damm(k):
    arm, a, o = grunt(1); bpy.context.view_layer.update()
    for x in list(bpy.data.objects):
        if any(w in x.name for w in ('Skeleton_Axe', 'Hood', 'Cape')) or x.name.startswith('tube'): bpy.data.objects.remove(x)
    r, f, g, w, d = mat('trommel', 0xc8261c, .5, col2=0xa01a14, noise=.1), mat('fell2', 0xfff3dc, .8), mat('gold', 0xffc23a, .35, metal=.6), mat('schnur', 0xfff8ea, .7), mat('dunkel', 0x4a1a16, .9)
    T = bpy.data.objects.new('trommel', None); bpy.context.scene.collection.objects.link(T); attach(T, arm, 'chest', (0, 0, 0)); bpy.context.view_layer.update(); T.matrix_world = Matrix.Translation((0, -1.0, .52)) @ Matrix.Rotation(math.radians(9), 4, 'X'); R, H = .8, .84
    an(T, mesh_obj('cylinder', r, vertices=36, radius=R, depth=H), (0, 0, 0)); an(T, mesh_obj('cylinder', f, vertices=36, radius=R - .05, depth=H + .05), (0, 0, 0)); an(T, mesh_obj('cylinder', mat('fleck', 0xe9cfa4, .9), vertices=28, radius=.3, depth=H + .056), (0, 0, 0))
    for s in (-1, 1): an(T, mesh_obj('torus', g, major_radius=R + .01, minor_radius=.085, major_segments=36, minor_segments=8), (0, 0, s * H / 2))
    P = [(math.cos(i / 20 * math.tau) * (R + .03), math.sin(i / 20 * math.tau) * (R + .03), (.33 if i % 2 else -.33)) for i in range(21)]; an(T, tube(P, [.034] * 21, w), (0, 0, 0))  # Zickzack der Spannschnur: daran erkennt man eine Trommel
    kugel(arm, g, 'head', (0, .84, -.12), .54, (1, .8, 1)); reif(arm, d, 'head', (0, .74, -.1), .53, .11, (76, 0, 0)); q = leer_(arm, 'head', (0, 1.16, -.22), (0, 0, 0))
    for i, (h, b) in enumerate(((.0, .1), (.22, .19), (.44, .2), (.64, .13))): an(q, mesh_obj('uv_sphere', r, segments=14, ring_count=8, radius=b * 1.25), (.05 * i * i, h, -.1 * i)).scale = (1.05, 1.2, .8)
    arm['schlegel'] = 1
    for s in 'lr':
        z = bpy.data.objects.new('ziel.' + s, None); bpy.context.scene.collection.objects.link(z); c = arm.pose.bones['lowerarm.' + s].constraints.new('IK'); c.target = z; c.chain_count = 2
        k_ = bpy.data.objects.new('stock.' + s, None); bpy.context.scene.collection.objects.link(k_); an(k_, tube([(0, 0, -.14), (0, 0, .4), (0, 0, .86)], [.06, .055, .05], mat('stock', 0xf0c078, .6)), (0, 0, 0)); an(k_, mesh_obj('uv_sphere', mat('kopf', 0xe8302a, .6), segments=18, ring_count=10, radius=.2), (0, 0, .92))
    return arm, a, o
HUB = (0, .3, .55, .74, .88, .96, 1, 1, 1, .95, .8, .45)  # wie hoch ein Schlägel nach seinem Schlag steht, 12 Bilder = zwei Schläge
def trommeln(arm, name, i, n):
    for s, sd, v in (('l', 1, 0), ('r', -1, 6)):
        h = HUB[(i - v) % 12] if name == 'run' else 1; A, B = Vector((sd * .5, -.4, 1.2)), Vector((sd * .74, -.12, 1.62)); a, b = Vector((sd * .2, -1.05, 1.12)), Vector((sd * 1.12, -.35, 2.5)); q = min(1, i / 4) if name == 'die' else 0
        H, T = A.lerp(B, h), a.lerp(b, h); H, T = H.lerp(Vector((sd * .95, -.5, .25)), q), T.lerp(Vector((sd * 1.5, -1.1, .12)), q); bpy.data.objects['ziel.' + s].location = H; k = bpy.data.objects['stock.' + s]; k.location = H; k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = (T - H).to_track_quat('Z', 'Y'); arm.pose.bones['lowerarm.' + s].constraints[0].influence = 1 - q
    bpy.context.view_layer.update()
ORTE = {'damm': damm, 'dorf': dorf, 'friedhof': friedhof, 'mine': mine, 'verlies': verlies, 'burg': burg}

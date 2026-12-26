# Ferne Landschaft hinter der Straße, je Ort ein Streifen, dazu Wolken. python horizont.py damm|dorf|friedhof|mine|verlies|burg|wolken
import sys; sys.path.insert(0, '.'); from lib import *
W0 = sys.argv[1]; s = reset(16, -.1); R = random.Random(len(W0) * 7 + ord(W0[0])); U = R.uniform; C = {}
def put(f, x, y, z, k, rz=0, frm=None, to=None, sat=1, val=1):
    q = (f, frm, to, sat, val)
    if q not in C:
        o, _ = load(find(f)); me = [i for i in o if i.type == 'MESH']
        if frm is not None or sat != 1 or val != 1: recolor(me, frm=frm, to=to, sat=sat, val=val, width=.17)
        bpy.context.view_layer.update(); C[q] = [(i.data, i.matrix_world.copy()) for i in me]
        for i in o: bpy.data.objects.remove(i)
    for d, m in C[q]: b = bpy.data.objects.new('p', d); b.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4) @ m; s.collection.objects.link(b)
def reihe(fs, y, k, n, z=0, mitte=0, **kw):
    for i in range(n):
        x = -21 + 42 * (i + U(.1, .9)) / n
        if abs(x) < mitte: continue
        put(R.choice(fs), x, y + U(-.6, .6), z - .1, k * U(.75, 1.3), U(0, 6), **kw)
B = ['mountain_A.gltf', 'mountain_B.gltf', 'mountain_C.gltf']; T = ['trees_A_large.gltf', 'trees_B_large.gltf', 'trees_A_medium.gltf']; H = ['hills_A.gltf', 'hills_B.gltf', 'hills_C.gltf']; HT = ['hills_A_trees.gltf', 'hills_B_trees.gltf', 'hills_C_trees.gltf']
if W0 == 'damm':
    reihe(B, 12, 4.6, 9, frm=.25, to=.1, sat=.8); reihe(HT, 6, 3.4, 13, frm=.3, to=.085, sat=1.1); reihe(T, 1, 2.4, 22, frm=.42, to=.07, val=1.5); put('building_castle_red.gltf', 9, 7, 2.2, 3); put('building_windmill_red.gltf', -9, 2, .8, 2.6, .4)
elif W0 == 'dorf':
    reihe(H, 10, 5, 11, frm=.25, to=.17); reihe(HT, 6, 3.2, 13); reihe(T, 1, 2, 16, val=1.2)
    for i, f in enumerate(['building_windmill_yellow', 'building_church_yellow', 'building_home_A_yellow', 'building_home_B_green', 'building_windmill_green', 'building_home_B_yellow']): put(f + '.gltf', -17 + i * 6.6, 3, .9, 2.6, U(-.6, .6))
elif W0 == 'friedhof':
    reihe(B, 12, 4.4, 8, frm=.25, to=.4, sat=.35, val=.5); reihe(['tree_pine_orange_large.gltf', 'tree_pine_yellow_large.gltf'], 5, 1.5, 26, sat=.5, val=.55); reihe(['tree_dead_large.gltf'], 1, 1.7, 10, mitte=3); put('building_church_green.gltf', 7.5, 3, .3, 3.6, -.4, sat=.5, val=.6)
elif W0 == 'mine':
    reihe(B, 13, 8, 8, frm=.25, to=.57, sat=.3, val=1.5); reihe(B, 6, 5, 10, frm=.25, to=.57, sat=.35, val=1.2); reihe(H, 1, 3.4, 12, frm=.25, to=.57, sat=.25, val=1.6); put('building_mine_blue.gltf', -8, 0, .4, 3, .3); put('building_tower_A_blue.gltf', 10, 5, 3, 3)
elif W0 == 'verlies':
    w = mat('kw', 0x6b5f72, .85, col2=0x4a4152, noise=.5, noise_scale=1.5); d = mat('kd', 0x17121c, 1); g = mat('kg', 0xff9a3a, .8, 5)
    for i in range(-6, 7):
        for z in range(9): mesh_obj('cube', w, size=1, location=(i * 3.6, 3, z * 1.15 + .5)).scale = (.95, 1.4 + (z % 2) * .12, 1.1)
        if i < 6: mesh_obj('cube', d, size=1, location=(i * 3.6 + 1.8, 6, 4)).scale = (3.6, .2, 10); mesh_obj('torus', w, major_radius=1.8, minor_radius=.32, major_segments=24, minor_segments=6, location=(i * 3.6 + 1.8, 3, 6.6), rotation=(math.pi / 2, 0, 0)); mesh_obj('uv_sphere', g, radius=.17, location=(i * 3.6, 2, 3.4))
    for i in range(13): mesh_obj('cube', w, size=1, location=(-21.6 + i * 3.6, 3, 10)).scale = (3.5, 1.6, 2.2)
elif W0 == 'burg':
    reihe(B, 14, 6, 8, frm=.25, to=.1, sat=.6); put('building_castle_red.gltf', 0, 8, .5, 8); w = mat('bw', 0x9a97a5, .85, col2=0x7c7a89, noise=.4, noise_scale=1.5)
    for i in range(22): mesh_obj('cube', w, size=1, location=(-21 + i * 2, 4, 1.4)).scale = (1.96, 1, 3); mesh_obj('cube', w, size=1, location=(-21 + i * 2, 4, 3.2)).scale = (1, 1, .8)
    for x in (-18, -11.5, 11.5, 18): put('building_tower_A_red.gltf', x, 3, 0, 4.6)
    for x in (-15, -8, 8, 15): put('building_home_B_red.gltf' if x % 2 else 'building_tavern_red.gltf', x, 1, 0, 2.6, U(-.5, .5))
if W0 == 'wolken':
    for x, z, k, f in [(-15, 7.6, 4.2, 'big'), (-6, 9.6, 2.8, 'small'), (3.5, 6.6, 3.4, 'big'), (11, 9.4, 3.6, 'big'), (17.6, 6.8, 2.6, 'small'), (-9.5, 5.2, 2.4, 'small')]: put(f'cloud_{f}.gltf', x, 3, z, k, U(-.3, .3) + math.pi / 2 * 0)
c = camera(7, 40, 1536, 512, (0, 3, 6)); c.data.sensor_fit = 'HORIZONTAL'; c.data.ortho_scale = 40; c.data.clip_end = 300; render(OUT + f'horizont-{W0}.png')

# Weltkarte fürs Menü: sechs Gegenden mit je zehn Leveln entlang eines Weges, von unten nach oben. Schreibt karte.png und karte.json (Lage der Orte in Prozent)
import sys, json; from lib import *
random.seed(4); test = 'test' in sys.argv
s = reset(6 if test else 14, .1); N, DY = 60, 1.22; W, H, R = 4, 44, 1.0
from bpy_extras.object_utils import world_to_camera_view as proj
P = {}
def proto(f, key, frm=None, to=None, sat=1, val=1, width=.13):
    k = (f, key)
    if k not in P:
        ob, _ = load(find(f)); me = [o for o in ob if o.type == 'MESH']
        if frm is not None or sat != 1 or val != 1: recolor(me, sat=sat, val=val, frm=frm, to=to, width=width)
        bpy.context.view_layer.update(); P[k] = [(o.data, o.matrix_world.copy()) for o in me]
        for o in ob: bpy.data.objects.remove(o)
    return P[k]
def put(f, x, y, z=0, k=1, rz=0, reg=None):
    g = G[reg] if reg is not None else None
    if g and 'tree' in f: g = dict(frm=.42, to=(.08, .15, .42, .5, .8, .24)[reg], sat=(1.1, 1, .5, .3, .4, .8)[reg], val=(1.5, 1.4, .55, 1.3, .5, 1.1)[reg], width=.16)
    for d, m in proto(f, reg if g else -1, **(g or {})):
        o = bpy.data.objects.new(f, d); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4) @ m; s.collection.objects.link(o)
# Farbton des Grüns je Gegend: Herbstdamm, Sägemühle, Friedhof, Bergwerk, Verlies, Burg
G = {0: dict(frm=.25, to=.09, sat=1.15, val=1), 1: dict(frm=.25, to=.17, sat=1.05, val=1), 2: dict(frm=.25, to=.36, sat=.45, val=.55), 3: dict(frm=.25, to=.57, sat=.25, val=1.4), 4: dict(frm=.25, to=.78, sat=.3, val=.45), 5: dict(frm=.25, to=.22, sat=.9, val=.95)}
X = [1.75 * math.sin(i * .78 + .3) * (.75 if i % 10 == 9 else 1) for i in range(N)]; Y = [1.4 + i * DY + (i // 10) * 1.1 for i in range(N)]
def reg(y):
    y += random.uniform(-.5, .5); return next((g for g in range(5) if y < (Y[g * 10 + 9] + Y[g * 10 + 10]) / 2), 5)
way = []
for i in range(N - 1):
    for t in range(5):
        t /= 5; e = t * t * (3 - 2 * t); way.append((X[i] + (X[i + 1] - X[i]) * e, Y[i] + (Y[i + 1] - Y[i]) * t))
near = lambda x, y: min(math.hypot(x - a, y - b) for a, b in way + list(zip(X, Y)))
for r in range(-3, H + 3):
    for c in range(-W, W + 1):
        x, y = c * 2 + (r % 2), r * 1.732; g = reg(y); water = g in (0, 1) and abs(x) > 3.2 and random.random() < .6
        if water: put('hex_water.gltf', x, y, -.25); continue
        up = 0 if near(x, y) < 1.6 else random.choice((0, .12, .3)); put('hex_grass.gltf', x, y, up, reg=g)
        d = near(x, y)
        if d < 1.15: continue
        q = random.random(); a = random.choice(range(6)) * math.pi / 3; big = abs(x) > 2.4
        if g == 3: f = random.choice(('mountain_A.gltf', 'mountain_B.gltf', 'mountain_C.gltf', 'hills_A.gltf', 'rock_single_C.gltf'))
        elif g == 2: f = random.choice(('trees_B_large.gltf', 'trees_B_medium.gltf', 'trees_B_large.gltf', 'hills_B.gltf'))
        elif g == 4: f = random.choice(('mountain_B.gltf', 'rock_single_C.gltf', 'trees_B_medium.gltf', 'building_destroyed.gltf', 'hills_B.gltf'))
        elif g == 5: f = random.choice(('building_grain.gltf', 'trees_A_small.gltf', 'trees_A_medium.gltf', 'building_home_A_red.gltf', 'building_home_B_red.gltf'))
        else: f = random.choice(('trees_A_large.gltf', 'trees_B_large.gltf', 'trees_A_medium.gltf', 'hills_A_trees.gltf'))
        if q < (.9 if big else .5): put(f, x, y, up, .95, a, reg=g)
# Wahrzeichen: unterwegs zwei je Gegend, am zehnten Ort das große
mark = [('building_bridge_A.gltf', 'building_tavern_red.gltf', 'building_tower_B_red.gltf'), ('building_lumbermill_yellow.gltf', 'building_windmill_yellow.gltf', 'building_barracks_yellow.gltf'), ('building_church_green.gltf', 'building_destroyed.gltf', 'building_church_green.gltf'), ('building_mine_blue.gltf', 'building_tower_catapult_blue.gltf', 'building_mine_blue.gltf'), ('building_tower_A_red.gltf', 'building_blacksmith_red.gltf', 'building_castle_green.gltf'), ('tent.gltf', 'building_barracks_red.gltf', 'building_castle_red.gltf')]
for g, fs in enumerate(mark):
    for j, at in enumerate((2, 6, 9)):
        i = g * 10 + at; sd = -1 if X[i] > 0 else 1; put(fs[j], X[i] + (sd * 2 if at < 9 or g < 5 else 0), Y[i] + (.3 if at < 9 else 1.5 if g == 5 else .55), .05, (1.25 if at < 9 else 2 if g == 5 else 1.7), sd * -.4 if at < 9 else 0)
# Weg: helle Trittplatten, unter jedem Ort ein Rund
st = mat('weg', 0xf3dba6, .85, col2=0xd8b578, noise=.2, noise_scale=3); ring = mat('rund', 0x6a3a22, .8); gold = mat('rundgold', 0xd8302c, .6)
for x, y in way:
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.13, depth=.12, location=(x, y, .06), rotation=(0, 0, random.random())); bpy.context.object.data.materials.append(st)
for i, (x, y) in enumerate(zip(X, Y)):
    q = .74 if i % 10 == 9 else .5
    for rr, dd, m in ((q, .14, gold if i % 10 == 9 else ring), (q * .8, .2, st)): bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=rr, depth=dd, location=(x, y, dd / 2)); bpy.context.object.data.materials.append(m)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
pit = math.radians(38); mid = (Y[0] + Y[-1]) / 2 + 1.5; co.rotation_euler = (pit, 0, 0); co.location = (0, mid - math.sin(pit) * 60, math.cos(pit) * 60)
pw = 6.6; ph = (Y[-1] - Y[0]) * math.cos(pit) + 9; px = 240 if test else 640; s.render.resolution_x = px; s.render.resolution_y = round(px * ph / pw); cam.ortho_scale = max(pw, ph); s.render.film_transparent = False; cam.clip_end = 300
bpy.context.view_layer.update()
json.dump([[round(v * 100, 2) for v in (lambda q: (q.x, 1 - q.y))(proj(s, co, Vector((x, y, .2))))] for x, y in zip(X, Y)], open(OUT + 'karte.json', 'w'))
s.render.filepath = OUT + 'karte.png'; bpy.ops.render.render(write_still=True)

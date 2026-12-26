# Weltkarte fürs Menü: zehn Orte entlang eines Weges, von unten nach oben. Schreibt karte.png und karte.json (Lage der Orte in Prozent)
import sys, json; from lib import *
random.seed(4); test = 'test' in sys.argv
s = reset(10 if test else 18, .1); W, H, R = 5, 21, 1.0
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
    if g and 'tree' in f: g = dict(frm=.42, to=(.08, .13, .4, .5, .5, .8, .24, .5, .05, .97)[reg], sat=(1.1, 1, .5, .3, .4, .5, .8, .6, .9, .8)[reg], val=(1.5, 1.5, .6, 1.3, 1.2, .5, 1, .6, .9, .6)[reg], width=.16)
    for d, m in proto(f, reg if g else -1, **(g or {})):
        o = bpy.data.objects.new(f, d); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4) @ m; s.collection.objects.link(o)
# Farbton des Grüns je Gegend
G = {0: dict(frm=.25, to=.09, sat=1.15, val=1), 1: dict(frm=.25, to=.15, sat=1.1, val=1), 2: dict(frm=.25, to=.33, sat=.5, val=.62), 3: dict(frm=.25, to=.55, sat=.22, val=1.35), 4: dict(frm=.25, to=.58, sat=.35, val=1.2), 5: dict(frm=.25, to=.75, sat=.32, val=.5), 6: dict(frm=.25, to=.22, sat=.75, val=.72), 7: dict(frm=.25, to=.6, sat=.5, val=.55), 8: dict(frm=.25, to=.07, sat=.85, val=.85), 9: dict(frm=.25, to=.98, sat=.8, val=.5)}
X = [-.2, 1.7, -1.4, 1.2, -1.7, 1.3, -.9, 1.7, -1.3, .2]; Y = [1.4 + i * 3.35 for i in range(10)]
reg = lambda y: max(0, min(9, round((y - 1.4) / 3.35 + random.uniform(-.13, .13))))
way = []
for i in range(9):
    for t in range(14):
        t /= 14; e = t * t * (3 - 2 * t); way.append((X[i] + (X[i + 1] - X[i]) * e, Y[i] + (Y[i + 1] - Y[i]) * t))
near = lambda x, y: min(math.hypot(x - a, y - b) for a, b in way + list(zip(X, Y)))
for r in range(-3, H + 3):
    for c in range(-W, W + 1):
        x, y = c * 2 + (r % 2), r * 1.732; g = reg(y); water = g in (0, 1) and abs(x) > 3.2 and random.random() < .6 or g == 7 and x < -3
        if water: put('hex_water.gltf', x, y, -.25); continue
        up = 0 if near(x, y) < 1.7 else random.choice((0, .12, .3)); put('hex_grass.gltf', x, y, up, reg=g)
        d = near(x, y)
        if d < 1.25: continue
        q = random.random(); a = random.choice(range(6)) * math.pi / 3; big = abs(x) > 2.4
        if g in (3, 4): f = random.choice(('mountain_A.gltf', 'mountain_B.gltf', 'mountain_C.gltf', 'hills_A.gltf', 'rock_single_C.gltf'))
        elif g in (2, 5): f = random.choice(('trees_B_large.gltf', 'trees_B_medium.gltf', 'trees_B_large.gltf', 'hills_B.gltf'))
        elif g == 9: f = random.choice(('trees_B_large.gltf', 'mountain_B.gltf', 'trees_B_large.gltf'))
        elif g == 6: f = random.choice(('building_grain.gltf', 'trees_A_small.gltf', 'trees_A_medium.gltf', 'building_destroyed.gltf'))
        else: f = random.choice(('trees_A_large.gltf', 'trees_B_large.gltf', 'trees_A_medium.gltf', 'hills_A_trees.gltf'))
        if q < (.9 if big else .5): put(f, x, y, up, .95, a, reg=g)
# Wahrzeichen neben jedem Ort
mark = [('building_bridge_A.gltf', 1.6, .7, 0), ('building_lumbermill_yellow.gltf', -1.7, .7, .5), ('building_church_green.gltf', 1.7, .6, -.4), ('building_tower_catapult_red.gltf', -1.8, .8, .6), ('building_mine_blue.gltf', 1.8, .5, -.5), ('building_tower_A_red.gltf', -1.7, .7, 0), ('tent.gltf', 1.9, .5, .4), ('building_tavern_yellow.gltf', -1.8, .6, .5), ('building_barracks_red.gltf', 1.8, .7, -.4), ('building_castle_red.gltf', 0, 2.3, 0)]
for i, (f, dx, dy, rz) in enumerate(mark): put(f, X[i] + dx, Y[i] + dy, .05, 2.1 if i == 9 else 3 if i == 6 else 1.3, rz)
put('building_watermill_yellow.gltf', X[1] - 2.9, Y[1] - .4, 0, 1.2); put('building_home_A_yellow.gltf', X[7] - 2.6, Y[7] - .8, 0, 1.2, .6); put('building_tower_B_red.gltf', X[8] + 2.9, Y[8] + 1.1, 0, 1.3); put('building_tower_B_red.gltf', X[8] - 1.7, Y[8] + 1.2, 0, 1.3)
# Weg: helle Trittplatten, unter jedem Ort ein Rund
st = mat('weg', 0xf3dba6, .85, col2=0xd8b578, noise=.2, noise_scale=3); ring = mat('rund', 0x6a3a22, .8)
for x, y in way:
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.2, depth=.12, location=(x, y, .06), rotation=(0, 0, random.random())); bpy.context.object.data.materials.append(st)
for x, y in zip(X, Y):
    for rr, dd, m in ((.78, .14, ring), (.64, .2, st)): bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=rr, depth=dd, location=(x, y, dd / 2)); bpy.context.object.data.materials.append(m)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
pit = math.radians(38); mid = (Y[0] + Y[-1]) / 2 + 1.5; co.rotation_euler = (pit, 0, 0); co.location = (0, mid - math.sin(pit) * 60, math.cos(pit) * 60)
pw = 7.6; ph = (Y[-1] - Y[0]) * math.cos(pit) + 9; px = 380 if test else 780; s.render.resolution_x = px; s.render.resolution_y = round(px * ph / pw); cam.ortho_scale = max(pw, ph); s.render.film_transparent = False; cam.clip_end = 300
bpy.context.view_layer.update()
json.dump([[round(v * 100, 2) for v in (lambda q: (q.x, 1 - q.y))(proj(s, co, Vector((x, y, .2))))] for x, y in zip(X, Y)], open(OUT + 'karte.json', 'w'))
s.render.filepath = OUT + 'karte.png'; bpy.ops.render.render(write_still=True)

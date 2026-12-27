# Wolken, die auf der Karte noch unentdeckte Gebiete verdecken: python wolken.py → OUT/wolke-0..2.png
from lib import *
s = reset(24); F = bounce_floor(0x6070a8); os.makedirs(OUT, exist_ok=True); m = mat('wolke', 0x9aa9da, .95, col2=0xe6ebff, noise=.25, noise_scale=.7)
def ball(x, y, z, r): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=40, ring_count=24); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
for k in range(3):
    random.seed(k * 5 + 2); T = []; n = (7, 6, 8)[k]; L = (3.4, 2.7, 4.1)[k]
    for i in range(n): u = i / (n - 1) * 2 - 1; r = (.95 - .5 * abs(u) ** 1.6) * random.uniform(.85, 1.15); T.append(ball(u * L / 2 * .86, random.uniform(-.25, .25), r * .75, r))
    for i in range(n): u = random.uniform(-.75, .75); r = random.uniform(.38, .62); T.append(ball(u * L / 2, random.uniform(-.75, -.35), r * .7, r))
    for i in range(3): u = random.uniform(-.4, .4); r = random.uniform(.5, .75); T.append(ball(u * L / 2, random.uniform(0, .3), 1.25, r))
    b = T[0]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in T]; bpy.context.view_layer.objects.active = b; bpy.ops.object.join()
    d = b.modifiers.new('v', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = .05; d.use_smooth_shade = True; q = b.modifiers.new('g', 'SMOOTH'); q.factor = .8; q.iterations = 14
    camera(52, 5.6, 480, 360, (0, -.1, .75)); render(f'{OUT}wolke-{k}.png'); bpy.data.objects.remove(b)

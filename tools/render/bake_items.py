# Einzelbilder: Fässer, Belohnungen, Pfeil, Trümmer, Torpfosten
import sys; sys.path.insert(0, '.')
from lib import *
s = reset(24); F = bounce_floor(); os.makedirs(OUT + 'fig', exist_ok=True)
def clear():
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE', 'EMPTY') and o != F: bpy.data.objects.remove(o)
def shot(n, pitch, size, px, z=0): camera(pitch, size, px, px, (0, 0, z)); render(f'{OUT}fig/item-{n}-00.png')
def smooth(o, bev=.05): md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = 2; md.limit_method = 'ANGLE'
def keg(body, hoop, top):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.72, depth=1.55, location=(0, 0, .8)); o = bpy.context.object; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=6); bpy.ops.object.mode_set(mode='OBJECT')
    for v in o.data.vertices: k = 1 + .16 * (1 - ((v.co.z) / .78) ** 2); v.co.x *= k; v.co.y *= k
    o.data.materials.append(body); bpy.ops.object.shade_smooth_by_angle(angle=.7)
    for i in range(20): a = i / 20 * 6.283; bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(a) * .83, math.sin(a) * .83, .8), rotation=(0, 0, a)); q = bpy.context.object; q.scale = (.03, .02, 1.2); q.data.materials.append(mat('fuge', 0x2a1712, .9))
    for z, r in [(.28, .81), (.62, .865), (1.0, .865), (1.34, .81)]: bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.055, major_segments=40, location=(0, 0, z)); q = bpy.context.object; q.scale = (1, 1, 1.7); q.data.materials.append(hoop); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.66, depth=.06, location=(0, 0, 1.55)); bpy.context.object.data.materials.append(top)
iron = mat('eisen', 0x565064, .35, metal=.7, col2=0x8d879c, noise=.1); keg(mat('holz', 0x8a4f26, .6, col2=0xc47c3c, noise=.25, noise_scale=3), iron, mat('deckel', 0xd99a55, .7, col2=0xb87a3c, noise=.2)); shot('barrel', 44, 3.2, 288); clear()
keg(mat('rot', 0xa3120f, .4, col2=0xe0342a, noise=.15, noise_scale=3), mat('schwarz', 0x241d2b, .35, metal=.6), mat('deckel2', 0x5d1512, .7)); tube([(0, 0, 1.55), (.1, 0, 1.85), (.3, -.05, 2.0)], [.05, .05, .045], mat('lunte', 0xe8dcb8, .9))
sk = mat('schaedel', 0xffe9b8, .5); bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, location=(0, -.8, .92)); q = bpy.context.object; q.scale = (1, .3, .9); q.data.materials.append(sk); bpy.ops.object.shade_smooth()
for x in (-.12, .12): bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=(x, -.89, .93)); bpy.context.object.data.materials.append(mat('auge', 0x1c0c10, .9))
shot('bomb', 44, 3.2, 288); clear()
# Feuerbogen als Belohnung
w = mat('gold', 0xffb52e, .25, metal=.75); tube([(0, 0, 1.15), (-.16, 0, .95), (.3, 0, .5), (.42, 0, 0), (.3, 0, -.5), (-.16, 0, -.95), (0, 0, -1.15)], [.03, .05, .08, .11, .08, .05, .03], w); tube([(0, 0, 1.15), (-.35, 0, 0), (0, 0, -1.15)], [.018] * 3, mat('sehne', 0xffffff, .5, 1))
tube([(-.4, 0, 0), (1.05, 0, 0)], [.04, .04], mat('schaft', 0x8a5228, .6)); bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.16, depth=.42, location=(1.2, 0, 0), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(mat('glut', 0xff7a1a, .4, 4)); shot('bow', 12, 3, 256); clear()
# Torpfosten mit Steinsockel und Goldspitze
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .25)); q = bpy.context.object; q.scale = (.62, .62, .5); smooth(q, .08); q.data.materials.append(mat('stein', 0x857780, .8, col2=0xbfaea6, noise=.4, noise_scale=4))
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.17, depth=2.3, location=(0, 0, 1.4)); bpy.context.object.data.materials.append(mat('holz2', 0x6b3f22, .6, col2=0x9a6236, noise=.3, noise_scale=4))
for z in (.75, 1.5, 2.35): bpy.ops.mesh.primitive_torus_add(major_radius=.19, minor_radius=.055, location=(0, 0, z)); bpy.context.object.data.materials.append(w)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.24, location=(0, 0, 2.7)); bpy.context.object.data.materials.append(w); bpy.ops.object.shade_smooth(); shot('post', 44, 4.4, 256); clear()
# Trümmer
wood = mat('tr', 0x8a4f26, .7, col2=0xd08a48, noise=.3, noise_scale=5)
for i, (m, sc) in enumerate([(wood, (.9, .22, .12)), (wood, (.55, .3, .1)), (iron, (.7, .12, .1)), (mat('st', 0x7d6f78, .8, col2=0xb8a79e, noise=.5, noise_scale=4), (.55, .45, .4)), (mat('ri', 0x4a2d28, .8, col2=0x7a5440, noise=.6, noise_scale=4), (.6, .4, .35)), (mat('mo', 0x5f7a26, .9, col2=0x9aa83c, noise=.6, noise_scale=5), (.55, .45, .35))]):
    bpy.ops.mesh.primitive_cube_add(size=1, rotation=(.3, .2, .5)); q = bpy.context.object; q.scale = sc; bpy.ops.object.transform_apply(scale=True, rotation=False); random.seed(i)
    for v in q.data.vertices: v.co += Vector([random.uniform(-.06, .06) for _ in range(3)])
    smooth(q, .04); q.data.materials.append(m); shot(f'chip{i}', 45, 1.3, 96); clear()

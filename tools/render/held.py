# Der Hauptmann von vorne für Startbild, Truppenseite und Karte: held.py [pose bild größe] → OUT/held/NAME.png
import sys; sys.path.insert(0, '.')
from figures import *
A = sys.argv[1:] or ['Idle', '5', '1000', 'held']; s = reset(int(os.environ.get('SAMPLES', '40')), .3); bounce_floor()
o, a = load(find('Mage.glb')); arm = rig(o); hide(o, ['1H_Wand', 'Spellbook', 'Spellbook_open', '2H_Staff', 'Mage_Hat']); print('Teile', [x.name for x in o]); print('Posen', sorted(a)) if A[-1] == 'liste' else 0
o2 = [x for x in o if x.name.startswith('Mage')]
kopf = [x for x in o if 'Head' in x.name]
recolor(o2, frm=.66, to=.125, width=.12, sat=2.0, val=1.7); recolor(o2, frm=.93, to=.515, width=.09, sat=1.15, val=1.2)
for x in o:
    if x.type == 'MESH': m = x.modifiers.new('g', 'SUBSURF'); m.levels = m.render_levels = 1; [setattr(p, 'use_smooth', True) for p in x.data.polygons]
e = bpy.data.objects.new('e', None); s.collection.objects.link(e); root = arm
while root.parent: root = root.parent
root.parent = e; e.rotation_euler.z = math.radians(-20)

# Haare: dunkle, farblose Stellen der Kopftextur werden rot
for x in kopf:
    for sl in x.material_slots:
        m = sl.material = sl.material.copy(); n = m.node_tree; b = [q for q in n.nodes if q.type == 'BSDF_PRINCIPLED'][0]; src = b.inputs['Base Color'].links[0].from_socket
        hsv = n.nodes.new('ShaderNodeSeparateColor'); hsv.mode = 'HSV'; n.links.new(src, hsv.inputs['Color']); c1 = n.nodes.new('ShaderNodeMath'); c1.operation = 'LESS_THAN'; c1.inputs[1].default_value = float(os.environ.get('VMAX', '.12')); n.links.new(hsv.outputs[2], c1.inputs[0]); c2 = n.nodes.new('ShaderNodeMath'); c2.operation = 'LESS_THAN'; c2.inputs[1].default_value = .42; n.links.new(hsv.outputs[1], c2.inputs[0])
        mu = n.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; n.links.new(c1.outputs[0], mu.inputs[0]); n.links.new(c2.outputs[0], mu.inputs[1]); mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; n.links.new(mu.outputs[0], mx.inputs[0]); n.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (.46, .045, .010, 1); n.links.new(mx.outputs[2], b.inputs['Base Color'])
hr = mat('haar', 0xb8381a, .42, col2=0xe8622a, noise=.12, noise_scale=3); gold = mat('gold', 0xd98a12, .24, metal=.9, col2=0xffc84a, noise=.04); rub = mat('rubin', 0xd0142c, .1, .5); saph = mat('saphir', 0x18a0c8, .1, .5); pelz = mat('pelz', 0xf4e8d4, .95, col2=0xd8c4a4, noise=.6, noise_scale=9); holz = mat('holz', 0x6b4128, .6, col2=0x8a5a34, noise=.3); stahl = mat('stahl', 0xb8c4d4, .22, metal=.9); led = mat('leder', 0x5a2c1c, .6)
pose(arm, a[A[0]], float(A[1])); ruhe = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}
pose(arm, a['Cheer'], 12); hoch = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}; arm.animation_data.action = None
for b in arm.pose.bones: b.matrix_basis = hoch[b.name] if b.name in ('upperarm.r', 'lowerarm.r', 'wrist.r', 'hand.r', 'handslot.r') else ruhe[b.name]
bpy.context.view_layer.update()
def ball(m, p, r, sc=(1, 1, 1), bone='head', ico=False): q = mesh_obj('ico_sphere', m, subdivisions=2, radius=r) if ico else mesh_obj('uv_sphere', m, segments=20, ring_count=12, radius=r); attach(q, arm, bone, p); q.scale = sc; return q
def loc(q, bone='head', p=(0, 0, 0)): attach(q, arm, bone, p); return q
# Krone sitzt auf dem Haar, Steine vorn. Kopf: y = hoch, z = nach vorn
H = float(os.environ.get('KH', '.72')); R = .5
loc(mesh_obj('torus', gold, major_radius=R, minor_radius=.05, major_segments=48, minor_segments=12), p=(0, H, 0)).rotation_euler = (math.pi / 2, 0, 0); loc(mesh_obj('torus', gold, major_radius=R + .01, minor_radius=.032, major_segments=48, minor_segments=10), p=(0, H + .13, 0)).rotation_euler = (math.pi / 2, 0, 0)
band = mesh_obj('cylinder', gold, vertices=48, radius=R, depth=.14); loc(band, p=(0, H + .065, 0)).rotation_euler = (math.pi / 2, 0, 0)
for i in range(8):
    w = i / 8 * 2 * math.pi; x, z = math.sin(w) * R, math.cos(w) * R; g = 1.35 if i == 0 else 1; c = mesh_obj('cone', gold, vertices=20, radius1=.10 * g, radius2=.012, depth=.3 * g); loc(c, p=(x * 1.02, H + .13 + .13 * g, z * 1.02)).rotation_euler = (-math.pi / 2, 0, 0); ball(gold, (x * 1.02, H + .15 + .29 * g, z * 1.02), .045 * g)
    ball(rub if i % 2 == 0 else saph, (x * 1.07, H + .07, z * 1.07), .062 * g, (1, 1, 1), ico=False)
# volle Haare: Strähnen seitlich, Zopf über die Schulter
for sd in (-1, 1): loc(tube([(sd * .50, .52, .16), (sd * .60, .26, .20), (sd * .58, -.02, .22), (sd * .48, -.20, .26)], [.10, .13, .10, .015], hr))
z = [(.32, .45, -.42), (.60, .16, -.26), (.60, -.14, .14), (.46, -.42, .36), (.38, -.70, .42)]
for i in range(9):
    t = i / 8 * (len(z) - 1); k = min(int(t), len(z) - 2); f = t - k; p = [z[k][j] * (1 - f) + z[k + 1][j] * f for j in range(3)]; ball(hr, p, .175 - .008 * i, (1, .82, 1))
ball(gold, (.39, -.60, .42), .10, (1, .5, 1)); loc(tube([(.38, -.66, .42), (.36, -.82, .42), (.32, -.95, .46)], [.09, .10, .01], hr))
# Pelzkragen, Schultern, Umhangspange
for i in range(18): w = i / 18 * 2 * math.pi; ball(pelz, (math.sin(w) * .44, .20 - .05 * math.cos(w), math.cos(w) * .36), .125, (1, .85, 1), 'chest', ico=True)
for sd in (-1, 1):
    ball(gold, (sd * .50, .12, .02), .22, (1.0, .8, 1.1), 'chest'); ball(rub, (sd * .58, .17, .16), .06, bone='chest')
ball(gold, (0, .06, .43), .10, (1, 1, .5), 'chest'); ball(rub, (0, .06, .475), .065, (1, 1, .6), 'chest'); bpy.context.view_layer.update()
# Stab steht senkrecht in der rechten Faust, Schwert ruht in der linken
def hand(n): return arm.matrix_world @ arm.pose.bones[n].matrix @ Vector((0, 0, 0))
h = hand('handslot.r'); u = Vector((-.09, -.05, 1)).normalized(); fuss = -(h.z - .05) / u.z; P = lambda d, dx=0, dy=0: h + u * d + Vector((dx, dy, 0)); tube([P(fuss), P(0), P(.95)], [.05, .052, .05], holz); tube([P(-.1), P(.1)], [.066, .066], led)
tube([P(.9), P(1.22, .01), P(1.34, -.18, -.05), P(1.22, -.36, -.1), P(1.1, -.37, -.1)], [.055, .05, .045, .04, .02], gold); L = P(.86, -.37, -.1)
def wq(prim, m, p, **kw): q = mesh_obj(prim, m, location=p, **kw); return q
wq('cone', gold, L + Vector((0, 0, .22)), vertices=8, radius1=.21, radius2=.03, depth=.17); wq('cylinder', gold, L - Vector((0, 0, .22)), vertices=8, radius=.2, depth=.07); wq('cylinder', mat('licht', 0xffa52e, .5, 5), L, vertices=8, radius=.14, depth=.38); wq('uv_sphere', gold, P(fuss), radius=.075)
for i in range(4): w = i / 4 * 6.283 + .4; tube([L + Vector((math.cos(w) * .165, math.sin(w) * .165, -.2)), L + Vector((math.cos(w) * .165, math.sin(w) * .165, .16))], [.018, .018], gold)
lp = bpy.data.lights.new('lampe', 'POINT'); lp.energy = 45; lp.color = (1, .5, .15); lp.shadow_soft_size = .15; q = bpy.data.objects.new('lampe', lp); q.location = L + Vector((.05, -.32, -.05)); s.collection.objects.link(q)
h = hand('handslot.l'); u = Vector((.30, -.34, -1)).normalized(); quer = u.cross(Vector((0, -1, 0))).normalized(); tube([h - u * .22, h + u * .1], [.045, .045], led); wq('uv_sphere', gold, h - u * .27, radius=.075); tube([h + u * .12 - quer * .22, h + u * .12, h + u * .12 + quer * .22], [.045, .05, .045], gold)
bpy.ops.mesh.primitive_cube_add(size=1, location=h + u * .47); k = bpy.context.object; k.scale = (.15, .035, .68); k.rotation_euler = u.to_track_quat('-Z', 'Y').to_euler(); k.data.materials.append(stahl); tp = wq('cone', stahl, h + u * .90, vertices=4, radius1=.075, radius2=0, depth=.2); tp.scale = (1, .24, 1); tp.rotation_mode = 'QUATERNION'; tp.rotation_quaternion = u.to_track_quat('Z', 'Y'); bv = k.modifiers.new('b', 'BEVEL'); bv.width = .03; bv.segments = 2
for x in bpy.data.objects:
    if x.type == 'MESH' and x.name.startswith(('Torus', 'Sphere', 'Cone', 'Cylinder', 'Icosphere')): [setattr(p, 'use_smooth', True) for p in x.data.polygons]
sun((5, 6, 4), 5, (.55, .8, 1), 10) # kaltes Licht von hinten löst ihn vom Hintergrund
camera(8, 3.35, int(A[2]), int(A[2]), (-.18, 0, 1.38)); os.makedirs(OUT + 'held', exist_ok=True); render(f'{OUT}held/{A[3]}.png')

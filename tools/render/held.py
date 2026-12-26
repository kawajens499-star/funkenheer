# Herbert von vorne für Startbild, Truppenseite und Karte: held.py [pose bild größe] → OUT/held/NAME.png
import sys; sys.path.insert(0, '.')
from figures import *
A = sys.argv[1:] or ['Idle', '5', '1000', 'held']; s = reset(int(os.environ.get('SAMPLES', '40')), .3); bounce_floor()
arm, a, o, teil = herbert(); gold, holz, led = teil['gold'], teil['holz'], teil['leder']; print('Posen', sorted(a)) if A[-1] == 'liste' else 0
for x in o:
    if x.type == 'MESH': m = x.modifiers.new('g', 'SUBSURF'); m.levels = m.render_levels = 1; [setattr(p, 'use_smooth', True) for p in x.data.polygons]
e = bpy.data.objects.new('e', None); s.collection.objects.link(e); root = arm
while root.parent: root = root.parent
root.parent = e; e.rotation_euler.z = math.radians(-20)
pose(arm, a[A[0]], float(A[1])); ruhe = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}
pose(arm, a['Cheer'], 12); hoch = {b.name: b.matrix_basis.copy() for b in arm.pose.bones}; arm.animation_data.action = None
for b in arm.pose.bones: b.matrix_basis = hoch[b.name] if A[3] != 'symbol' and b.name in ('upperarm.r', 'lowerarm.r', 'wrist.r', 'hand.r', 'handslot.r') else ruhe[b.name]
bpy.context.view_layer.update()
# Stab steht senkrecht in der rechten Faust, Schwert ruht in der linken
def hand(n): return arm.matrix_world @ arm.pose.bones[n].matrix @ Vector((0, 0, 0))
h = hand('handslot.r'); u = Vector((-.09, -.05, 1)).normalized(); fuss = -(h.z - .05) / u.z; P = lambda d, dx=0, dy=0: h + u * d + Vector((dx, dy, 0)); tube([P(fuss), P(0), P(.95)], [.05, .052, .05], holz); tube([P(-.1), P(.1)], [.066, .066], led)
tube([P(.9), P(1.22, .01), P(1.34, -.18, -.05), P(1.22, -.36, -.1), P(1.1, -.37, -.1)], [.055, .05, .045, .04, .02], gold); L = P(.86, -.37, -.1)
def wq(prim, m, p, **kw): q = mesh_obj(prim, m, location=p, **kw); return q
wq('cone', gold, L + Vector((0, 0, .22)), vertices=8, radius1=.21, radius2=.03, depth=.17); wq('cylinder', gold, L - Vector((0, 0, .22)), vertices=8, radius=.2, depth=.07); wq('cylinder', mat('licht', 0xffa52e, .5, 5), L, vertices=8, radius=.14, depth=.38); wq('uv_sphere', gold, P(fuss), radius=.075)
for i in range(4): w = i / 4 * 6.283 + .4; tube([L + Vector((math.cos(w) * .165, math.sin(w) * .165, -.2)), L + Vector((math.cos(w) * .165, math.sin(w) * .165, .16))], [.018, .018], gold)
lp = bpy.data.lights.new('lampe', 'POINT'); lp.energy = 45; lp.color = (1, .5, .15); lp.shadow_soft_size = .15; q = bpy.data.objects.new('lampe', lp); q.location = L + Vector((.05, -.32, -.05)); s.collection.objects.link(q)
h = hand('handslot.l'); u = Vector((.42, -.42, .72)).normalized(); q = keule(); q.location = h; q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = u.to_track_quat('Z', 'Y') # die Keule liegt locker in der linken Hand
for x in bpy.data.objects:
    if x.type == 'MESH' and x.name.startswith(('Torus', 'Sphere', 'Cone', 'Cylinder', 'Icosphere')): [setattr(p, 'use_smooth', True) for p in x.data.polygons]
sun((5, 6, 4), 5, (.55, .8, 1), 10) # kaltes Licht von hinten löst ihn vom Hintergrund
if A[3] == 'symbol': # App-Symbol: nur das Gesicht
    for x in list(bpy.data.objects):
        if x.name.startswith('tube') and x.parent is None: bpy.data.objects.remove(x)
    for x in list(bpy.data.objects):
        if x.type == 'MESH' and x.parent is None and x.name.startswith(('Cone', 'Cylinder', 'Sphere')): bpy.data.objects.remove(x)
    e.rotation_euler.z = math.radians(-14); camera(6, 1.72, 1024, 1024, (.0, 0, 1.70)); render(f'{OUT}held/symbol.png'); sys.exit()
camera(8, 3.35, int(A[2]), int(A[2]), (-.18, 0, 1.38)); os.makedirs(OUT + 'held', exist_ok=True); render(f'{OUT}held/{A[3]}.png')

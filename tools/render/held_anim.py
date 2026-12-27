# Herbert bewegt sich auf dem Startbild: held_anim.py NAME|alle [probe]  → OUT/held/NAME-00.png …   Namen: ruhe blinzeln zwinkern beissen topf bauch
import sys, os, math; sys.path.insert(0, '.')
WAS, PROBE = sys.argv[1], 'probe' in sys.argv; TEIL = [int(v) for v in sys.argv[3].split('/')] if len(sys.argv) > 3 else [0, 1]
sys.argv = ['held.py', 'Idle', '5', '1000', 'held']; exec(open('held.py').read().split('camera(8, 3.35')[0]) # derselbe Aufbau wie das Standbild
from mathutils import Euler, Matrix, Vector
KEULE = q; GRIFF = q.location.copy(); RICHT = Vector((.42, -.42, .72)).normalized(); PB = arm.pose.bones; MW = arm.matrix_world
lider = sorted([x for x in bpy.data.objects if x.type == 'MESH' and x.parent == arm and abs(x.scale.x - 1.1) < .01 and abs(x.scale.y - .58) < .01], key=lambda x: x.matrix_world.translation.x); topf = [x for x in bpy.data.objects if x.type == 'MESH' and len(x.children) >= 4 and x.parent == arm][0]
bart = [x for x in bpy.data.objects if x.name.startswith('tube') and x.parent == arm and x.parent_bone == 'head']; print('Lider', len(lider), 'Bart', len(bart), 'Topf', topf.name)
def leer(p): x = bpy.data.objects.new('ziel', None); s.collection.objects.link(x); x.location = p; return x
basis = {n: PB[n].matrix_basis.copy() for n in ('head', 'chest', 'spine') if n in PB}; ziel = {}
for sd in 'lr':
    ziel[sd] = leer(MW @ PB['lowerarm.' + sd].tail); c = PB['lowerarm.' + sd].constraints.new('IK'); c.target = ziel[sd]; c.chain_count = 2; c.iterations = 200
bpy.context.view_layer.update(); W0 = ziel['l'].location.copy(); HG = GRIFF - W0; GR = {x: (x.location.copy(), x.scale.copy(), x.rotation_euler.copy()) for x in lider + bart + [topf]}
mund = lambda: MW @ PB['head'].matrix @ Vector((0, .10, .86)); bauch = lambda: MW @ PB['chest'].matrix @ Vector((.10, -.26, .74)); scheitel = lambda: MW @ PB['head'].matrix @ Vector((.34, 1.10, .30))
def weich(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def huelle(t, a, b, c, d): return weich((t - a) / (b - a)) * (1 - weich((t - c) / (d - c))) # an, halten, aus
def dreh(n, x=0, y=0, z=0): PB[n].matrix_basis = basis[n] @ Euler((math.radians(x), math.radians(y), math.radians(z))).to_matrix().to_4x4()
def bild(zu=(0, 0), kopf=(0, 0, 0), brust=(0, 0, 0), hand=None, k=0, richt=None, topfhoch=0, topfkipp=0, bartx=0):
    """zu: Lider links/rechts 0 offen bis 1 zu, unter 0 aufgerissen. hand/richt: Ziel der Keulenhand, k = wie weit dorthin"""
    dreh('head', *kopf); dreh('chest', *brust); bpy.context.view_layer.update()
    for x, z in zip(lider, zu): L, Sc, _ = GR[x]; x.location = L + LUP * (-.105 * z if z > 0 else -.085 * z); x.scale = (Sc.x, Sc.y * (1 + .75 * max(0, z) + .7 * max(-1.3, min(0, z))), Sc.z * (1 + .22 * max(0, z) + .25 * min(0, z)))
    for x in bart: L, Sc, _ = GR[x]; x.location = L + LUP * bartx * .05; x.scale = (Sc.x, Sc.y * (1 + bartx * .12), Sc.z)
    L, Sc, Ro = GR[topf]; topf.location = L + LUP * topfhoch; topf.rotation_euler = (Ro.x, Ro.y + math.radians(topfkipp), Ro.z)
    P = GRIFF; R = RICHT
    if hand is not None: P = GRIFF.lerp(hand, k); R = RICHT.lerp(richt.normalized(), k).normalized()
    ziel['l'].location = P - HG * (1 - .4 * k); KEULE.location = P; KEULE.rotation_quaternion = R.to_track_quat('Z', 'Y'); bpy.context.view_layer.update()
    h = MW @ PB['handslot.l'].head; KEULE.location = h if hand is not None and k > 0 else GRIFF; bpy.context.view_layer.update()
LUP = Vector((0, 1, 0)) # Knochenachse y = hoch
def beissen(t): # zum Mund, abbeißen, genüsslich kauen
    k = huelle(t, .04, .26, .50, .72); biss = huelle(t, .25, .32, .34, .42); kau = weich((t - .36) / .05) * (1 - weich((t - .88) / .08)); w = math.sin((t - .36) * 2 * math.pi * 6)
    dreh('head', 6 * k + 9 * biss); bpy.context.view_layer.update(); M = mund(); r = Vector((-.66, .34, .50)).normalized(); bild(zu=(.0 + .9 * biss + .85 * kau * (t > .45), .0 + .9 * biss + .85 * kau * (t > .45)), kopf=(6 * k + 9 * biss + 2.5 * w * kau, 0, 0), hand=M - r * (1.10 - .16 * biss), k=k, richt=r, bartx=(w * .8) * kau)
def topfklopf(t): # tastet nach oben, klopft auf den Topf, erschrickt
    k = huelle(t, .03, .22, .46, .62); kl = max(0, math.sin((t - .24) * 2 * math.pi / .11)) * (.24 < t < .46); sch = huelle(t, .46, .49, .68, .80); sp = math.sin(max(0, min(1, (t - .46) / .16)) * math.pi)
    bild(zu=(.25 * k * (1 - sch) - 1.3 * sch, .25 * k * (1 - sch) - 1.3 * sch), kopf=(-7 * k * (1 - sch) - 8 * sch, 0, 5 * k * (1 - sch) + 2 * math.sin(t * 70) * sch), brust=(-3 * sch, 0, 0), hand=scheitel() + Vector((.92 - .10 * kl, -.42, -.50 + .06 * kl)), k=k, richt=Vector((-.62 - .14 * kl, .10, .74 - .16 * kl)), topfhoch=.30 * sp + .02 * kl, topfkipp=9 * sp * math.sin(t * 40) + 2.5 * kl, bartx=.15 * sch)
def bauchreiben(t): # zufrieden, Augen zu, Kreise auf dem Bauch
    k = huelle(t, .04, .20, .80, .97); w = (t - .12) * 2 * math.pi * 3.4; B = bauch(); bild(zu=(.95 * k, .95 * k), kopf=(4 * k, 0, 5 * math.sin(w * .5) * k), brust=(1.5 * math.sin(w) * k, 0, 1.2 * math.cos(w * .5) * k), hand=B + Vector((math.cos(w) * .13, -.17, math.sin(w) * .11)), k=k, richt=Vector((.80, -.12, .34)), bartx=.9 * k)
def zwinkern(t): k = huelle(t, .10, .30, .62, .85); bild(zu=(0, 1.0 * k), kopf=(3 * k, 0, -9 * k), bartx=1.2 * k)
def blinzeln(t): k = huelle(t, 0, .4, .5, 1); bild(zu=(k, k))
A = {'ruhe': (1, lambda t: bild()), 'blinzeln': (3, blinzeln), 'zwinkern': (12, zwinkern), 'beissen': (30, beissen), 'topf': (28, topfklopf), 'bauch': (26, bauchreiben)}
os.makedirs(OUT + 'held', exist_ok=True); camera(8, 3.35, 300 if PROBE else 1000, 300 if PROBE else 1000, (-.18, 0, 1.38))
if PROBE: s.cycles.samples = 6
for n in (A if WAS == 'alle' else WAS.split(',')):
    N, f = A[n]
    for i in (range(N) if not PROBE or N < 5 else [round((j + .5) * N / 10) for j in range(10)]):
        if i % TEIL[1] != TEIL[0] or os.path.exists(f'{OUT}held/{n}-{i:02d}.png'): continue
        f((i + 1) / (N + 1) if N > 1 else 0); render(f'{OUT}held/{n}-{i:02d}.png')

# python bake_fig.py JOB [test]   -> Einzelbilder OUT/fig/<name>_<nr>.png (Fußpunkt in der Bildmitte)
import sys; sys.path.insert(0, '.')
from orte import *
JOBS = {'unit': (archer, 180, 78, 4.6), 'captain': (captain, 180, 99, 6), 'g0': (lambda: grunt(0), 0, 52, 5.2), 'g1': (lambda: grunt(1), 0, 52, 5.2), 'g2': (lambda: grunt(2), 0, 52, 5.2), 'brute': (brute, 0, 88, 6.4),
  'sword': (swordsman, 180, 78, 5.8), 'knight': (knight, 180, 78, 5.2), 'mage': (mage, 180, 78, 5.2), 'shield': (shieldman, 0, 52, 5.2), 'runner': (runner, 0, 52, 5.2), 'shaman': (shaman, 0, 52, 5.6), 'king': (king, 0, 110, 7), 'spear': (spearman, 0, 52, 7.4), 'giant': (giant, 180, 130, 4.8), 'meister': (meister, 0, 96, 6.4), 'graeber': (graeber, 0, 96, 6.2), 'kerker': (kerker, 0, 96, 6)}
# Gegner je Ort: ORT_ROLLE, z. B. friedhof_g0. x = besonderer Gegner
for ort_, bau_ in ORTE.items():
    for k_ in (('x',) if ort_ == 'damm' else ('g0', 'g1', 'g2', 'runner', 'shield', 'spear', 'brute', 'x') + (('o',) if ort_ == 'dorf' else ())): JOBS[f'{ort_}_{k_}'] = ((lambda b=bau_, k=k_: b(k)), 0, {'brute': 74, 'x': 66, 'o': 66}.get(k_, 52), {'brute': 6.8, 'x': 9.6 if ort_ in ('friedhof', 'burg') else 7, 'o': 7, 'spear': 7.4, 'shield': 5.4}.get(k_, 5.4))
def frames(job, a):
    ort, _, rolle = job.partition('_')
    if rolle: job = rolle
    R = lambda n, up=None, uf=0, act='Running_A': [(a[act], a[act].frame_range[1] * i / n, a[up] if up else None, uf) for i in range(n)]
    seq = lambda act, n, end=1.0, start=0: [(a[act], a[act].frame_range[1] * (start + (end - start) * i / (n - 1)), None, 0) for i in range(n)]
    if job == 'unit': return {'run@57': R(10, '2H_Ranged_Aiming', 5), 'runb@57': R(10, '2H_Ranged_Reload', 18), 'stand@57': R(6, None, 0, '2H_Ranged_Aiming'), 'cheer@57': R(10, None, 0, 'Cheer'), 'die@57': seq('Death_A', 7)}
    if job == 'captain': return {'run@57': R(10), 'stand@57': R(6, None, 0, 'Idle'), 'cheer@57': R(10, None, 0, 'Cheer'), 'die@57': seq('Death_A', 7)}
    if job in ('sword', 'knight', 'mage'):
        at = {'sword': '2H_Melee_Attack_Spin', 'knight': '1H_Melee_Attack_Slice_Horizontal', 'mage': 'Spellcast_Shoot'}[job]; id = {'sword': '2H_Melee_Idle', 'knight': 'Blocking', 'mage': 'Idle'}[job]
        up = {'sword': None, 'knight': 'Blocking', 'mage': None}[job]; return {'run@57': R(8, up, 3), 'hit@57': seq(at, 7, .8, .12), 'stand@57': R(4, None, 0, id), 'cheer@57': R(6, None, 0, 'Cheer'), 'die@57': seq('Death_A', 6)}
    if job == 'x':
        h = {'damm': 'Dualwield_Melee_Attack_Chop', 'dorf': 'Throw', 'friedhof': '1H_Melee_Attack_Chop', 'mine': '1H_Melee_Attack_Chop', 'verlies': '2H_Melee_Attack_Spin', 'burg': '1H_Melee_Attack_Slice_Diagonal'}[ort]; d = 'Death_C_Skeletons' if ort == 'friedhof' else 'Death_A'
        if ort == 'damm': w = a['Walking_A']; return {'run@50': [(w, w.frame_range[1] * (i / 6 % 1), None, 0) for i in range(12)], 'die@50': seq('Death_A', 7)}
        r = {'run@50': R(8, None, 0, 'Running_A' if ort != 'dorf' else 'Walking_A'), 'hit@50': seq(h, 7, .85, .08), 'die@50': seq(d, 7)}
        if ort == 'friedhof': r['auf@50'] = seq('Death_C_Skeletons_Resurrect', 8)
        return r
    if job == 'o': return {'run@50': R(8), 'hit@50': seq('Unarmed_Melee_Attack_Punch_A', 7, .85, .08), 'wurf@50': seq('Throw', 6, .8, .3), 'die@50': seq('Death_A', 7)}
    if job == 'shield': return {'run@50': R(8, 'Blocking', 3, 'Walking_A'), 'hit@50': seq('1H_Melee_Attack_Chop', 6, .8, .1), 'die@50': seq('Death_A', 6)}
    if job == 'runner': return {'run@50': R(8, None, 0, 'Running_B'), 'hit@50': seq('Dualwield_Melee_Attack_Chop', 6, .8, .1), 'die@50': seq('Death_A', 6)}
    if job == 'shaman': return {'run@50': R(6, None, 0, 'Walking_A'), 'hit@50': seq('Spellcast_Raise', 7, .9, 0), 'die@50': seq('Death_A', 6)}
    if job == 'spear': return {'run@50': R(8), 'hit@50': seq('1H_Melee_Attack_Stab', 6, .8, .1), 'die@50': seq('Death_A', 6)}
    if job == 'giant': return {'run@57': R(8, None, 0, 'Running_B'), 'hit@57': seq('Unarmed_Melee_Attack_Punch_A' if 'Unarmed_Melee_Attack_Punch_A' in a else '2H_Melee_Attack_Chop', 8, .85, .1), 'cheer@57': R(6, None, 0, 'Cheer')}
    if job in ('meister', 'graeber', 'kerker'):
        h = {'meister': '2H_Melee_Attack_Chop', 'graeber': 'Spellcast_Raise', 'kerker': '1H_Melee_Attack_Chop'}[job]
        return {'run@46': R(8, None, 0, 'Walking_A'), 'hit@46': seq(h, 8, .85, 0), 'spin@46': seq('2H_Melee_Attack_Spin', 6, .9, .1), 'cast@46': seq('Taunt', 4, .7, .1), 'die@46': seq('Death_A', 6)}
    if job == 'king': return {'run@46': R(8, None, 0, 'Walking_A'), 'hit@46': seq('2H_Melee_Attack_Chop', 9, .85, 0), 'spin@46': seq('2H_Melee_Attack_Spin', 6, .9, .1), 'cast@46': seq('Taunt', 5, .7, .1), 'die@46': seq('Death_A', 7)}
    chop = a['1H_Melee_Attack_Chop'] if job != 'brute' else a['2H_Melee_Attack_Chop']; e = chop.frame_range[1]; r = a['Running_A']
    hit = [(r, r.frame_range[1] * i / 8, chop, e * (.12 + .62 * i / 8)) for i in range(8)]
    return {'run@32': R(10), 'run@50': R(10), 'hit@50': hit, 'die@50': seq('Death_A', 7)}
job = sys.argv[1]; test = len(sys.argv) > 2 and sys.argv[2] == 'test'; port = len(sys.argv) > 2 and sys.argv[2] == 'port'; s = reset(14); bounce_floor(); fn, yaw, ppu, span = JOBS[job]; arm, a, o = fn()
root = arm
while root.parent: root = root.parent
e = bpy.data.objects.new('e', None); s.collection.objects.link(e); root.parent = e; e.rotation_euler.z = math.radians(yaw)
for x in bpy.data.objects:
    if x.type in ('MESH', 'CURVE') and x.name.startswith(('tube', 'Torus', 'Sphere', 'Cone', 'Cylinder')) and x.type == 'MESH':
        for p in x.data.polygons: p.use_smooth = True
if port:  # Bild von vorne für die Truppenkarten
    e.rotation_euler.z = math.radians(-22); act, f = {'unit': ('2H_Ranged_Aiming', 5), 'sword': ('2H_Melee_Idle', 4), 'knight': ('Blocking', 3), 'mage': ('Idle', 5)}.get(job, ('Idle', 5)); camera(14, 4.2 if job == 'captain' else 7 if '_' in job else 4.1, *((900, 900) if "_" not in job else ((int(os.environ.get("PORT", 300)),) * 2)), (0, 0, 1.65 if job == 'captain' else 1.3)); pose(arm, a[act], f); job == 'damm_x' and trommeln(arm, 'run', 0, 12); render(f'{OUT}fig/port-{job}-00.png'); sys.exit()
px = round(ppu * span / 8) * 8; os.makedirs(OUT + 'fig', exist_ok=True)
for name, fr in frames(job, a).items():
    n, pitch = name.split('@'); camera(int(pitch), span, px, px)
    for i, (act, f, up, uf) in enumerate(fr):
        if test and i % 5: continue
        pose(arm, act, f, up, uf)
        if job == 'damm_x': trommeln(arm, n, i, len(fr))
        if job.endswith('spear'): st = math.sin(i / 5 * math.pi); q = bpy.data.objects['speerschaft']; q.rotation_euler = (math.radians({'run': -172, 'hit': -14, 'die': -100}[n]), 0, 0); q.location.z = .35 + (.9 * st if n == 'hit' else 0); q.location.y = -.1 + (.25 if n == 'hit' else 0); bpy.context.view_layer.update()
        render(f'{OUT}fig/{job}-{n}{"far" if pitch == "32" else ""}-{i:02d}.png')

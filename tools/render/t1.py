import sys; sys.path.insert(0, '.')
from figures import *
s = reset(24); bounce_floor(); X = 0
def place(arm, x):
    e = bpy.data.objects.new('e', None); s.collection.objects.link(e); r = arm
    while r.parent: r = r.parent
    r.parent = e; e.location.x = x; return e
arm, a, o = archer(); pose(arm, a['Running_A'], 4, a['2H_Ranged_Aiming'], 10); print([k for k in a if 'Rang' in k]); place(arm, -6).rotation_euler.z = math.pi
arm, a, o = archer(); pose(arm, a['Running_A'], 4, a['2H_Ranged_Aiming'], 10); place(arm, -3.5)
for i, f in enumerate(['Mage.glb', 'Rogue.glb']):
    o, a = load(find(f)); pose(rig(o), a['Running_A'], 4); place(rig(o), -1 + i * 2.2).rotation_euler.z = math.pi; print([x.name for x in o])
for i in range(3): arm, a, o = grunt(i); pose(arm, a['Running_A'], 4); place(arm, 3.6 + i * 2.4)
camera(45, 17, 1700, 500, (1.2, 0, 1)); render(OUT + 't1.png')

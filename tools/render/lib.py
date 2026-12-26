# Gemeinsames für alle Blender-Renderings: Modelle laden, Licht, Farben
import bpy, glob, math, os, random
from mathutils import Vector, Matrix
K = os.environ.get('KAYKIT', '/tmp/claude-0/s/622753507654/scratchpad/kk') + '/'
OUT = os.environ.get('OUT', '/tmp/claude-0/s/622753507654/scratchpad/bl/out') + '/'
os.makedirs(OUT, exist_ok=True)
def find(n):
    r = [p for p in glob.glob(K + '**/' + n, recursive=True) if '/addons/' in p or True]; assert r, n; return sorted(r, key=len)[0]
def reset(samples=20, exposure=0.35):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.film_transparent = True; s.cycles.max_bounces = 5
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS', '4')); s.render.use_persistent_data = True
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.62, .70, 1, 1); b.inputs[1].default_value = 1.25
    sun((-6, -4.5, 8.5), 7.5, (1, .84, .60), 6); return s
def sun(frm, e, c, ang):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = c; l.angle = math.radians(ang); o = bpy.data.objects.new('sun', l)
    o.rotation_euler = (-Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def mat(name, col, rough=.7, emit=0, metal=0, noise=0, noise_scale=6, col2=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; p = n.nodes['Principled BSDF']
    h = lambda c: tuple(((c >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)) + (1,)
    p.inputs['Base Color'].default_value = h(col); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = h(col); p.inputs['Emission Strength'].default_value = emit
    if noise or col2 is not None:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise_scale; t.inputs['Detail'].default_value = 6
        g = n.nodes.new('ShaderNodeNewGeometry'); n.links.new(g.outputs['Position'], t.inputs['Vector'])
        r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .62
        r.color_ramp.elements[0].color = h(col); r.color_ramp.elements[1].color = h(col2 if col2 is not None else col)
        n.links.new(t.outputs['Fac'], r.inputs['Fac']); n.links.new(r.outputs['Color'], p.inputs['Base Color'])
        if noise: b = n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = noise; n.links.new(t.outputs['Fac'], b.inputs['Height']); n.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m
def load(path):
    old = set(bpy.data.objects); oa = set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in old]
    for o in list(new):
        if o.name.startswith('Icosphere'): new.remove(o); bpy.data.objects.remove(o)
    return new, {a.name.split('.')[0]: a for a in bpy.data.actions if a not in oa}
def recolor(objs, hue=None, sat=1, val=1, frm=None, to=None, width=.09):
    """Farbbereich der Textur (Farbton frm) nach to verschieben; Rest bleibt."""
    for m in {s.material for o in objs if o.type == 'MESH' for s in o.material_slots if s.material}:
        n = m.node_tree; p = [x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'][0]; L = p.inputs['Base Color'].links
        if not L: continue
        src = L[0].from_socket; hs = n.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = .5 + (to - frm if frm is not None else 0); hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = val
        n.links.new(src, hs.inputs['Color'])
        if frm is None: n.links.new(hs.outputs['Color'], p.inputs['Base Color']); continue
        sp = n.nodes.new('ShaderNodeSeparateColor'); sp.mode = 'HSV'; n.links.new(src, sp.inputs['Color'])
        d = n.nodes.new('ShaderNodeMath'); d.operation = 'COMPARE'; d.inputs[1].default_value = frm; d.inputs[2].default_value = width; n.links.new(sp.outputs[0], d.inputs[0])
        g = n.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .35; n.links.new(sp.outputs[1], g.inputs[0])
        q = n.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; n.links.new(d.outputs[0], q.inputs[0]); n.links.new(g.outputs[0], q.inputs[1])
        mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; n.links.new(q.outputs[0], mx.inputs[0]); n.links.new(src, mx.inputs[6]); n.links.new(hs.outputs['Color'], mx.inputs[7]); n.links.new(mx.outputs[2], p.inputs['Base Color'])
def mesh_obj(prim, m, parent=None, bone=None, **kw):
    getattr(bpy.ops.mesh, 'primitive_' + prim + '_add')(**kw); o = bpy.context.object; o.data.materials.append(m)
    return o
def tube(pts, radii, m, name='tube'):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 3; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3; c.resolution_u = 8
    for p, q, r in zip(s.points, pts, radii): p.co = (*q, 1); p.radius = r
    o = bpy.data.objects.new(name, c); o.data.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
def attach(o, arm, bone, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bone; b = arm.data.bones[bone]
    o.matrix_parent_inverse = Matrix.Translation((0, -b.length, 0)); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = (scale,) * 3
LEGS = ('root', 'hips', 'upperleg', 'lowerleg', 'foot', 'toes', 'knee', 'control', 'heel', 'IK-')
def set_action(arm, a, frame):
    arm.animation_data_create()
    for t in arm.animation_data.nla_tracks: t.mute = True
    arm.animation_data.action = a; arm.animation_data.action_slot = a.slots[0]; bpy.context.scene.frame_set(int(frame), subframe=frame - int(frame)); bpy.context.view_layer.update()
def pose(arm, a, f, upper=None, uf=0):
    """Pose setzen. upper = zweite Aktion nur für den Oberkörper."""
    set_action(arm, a, f)
    if not upper: return
    low = {b.name: b.matrix_basis.copy() for b in arm.pose.bones if b.name.startswith(LEGS)}
    set_action(arm, upper, uf); arm.animation_data.action = None
    for b in arm.pose.bones:
        if b.name in low: b.matrix_basis = low[b.name]
    bpy.context.view_layer.update()
def camera(pitch, size, w, h, target=(0, 0, 0), yaw=0):
    s = bpy.context.scene; c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in s.collection.objects: s.collection.objects.link(c)
    a, y = math.radians(pitch), math.radians(yaw); d = Vector((math.sin(y) * math.cos(a), -math.cos(y) * math.cos(a), math.sin(a))); t = Vector(target)
    c.location = t + d * 40; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); c.data.type = 'ORTHO'; c.data.ortho_scale = size * max(w, h) / w if w < h else size; c.data.clip_end = 200
    s.camera = c; s.render.resolution_x = w; s.render.resolution_y = h; return c
def bounce_floor(col=0xb0a090):
    bpy.ops.mesh.primitive_plane_add(size=40); o = bpy.context.object; o.data.materials.append(mat('floor', col, .9)); o.visible_camera = False; return o
def render(path): s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)

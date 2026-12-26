# Volumen-Feuerball und Rauch als Bildfolge. python bake_fire.py fire|smoke TEIL VON
import sys; sys.path.insert(0, '.')
from lib import *
kind, part, of = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); N = 20; s = reset(36, 0); s.cycles.volume_bounces = 1; s.cycles.volume_step_rate = 1.6
s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
bpy.ops.mesh.primitive_uv_sphere_add(radius=2.6); o = bpy.context.object
m = bpy.data.materials.new('v'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); L = n.links.new; A = n.nodes.new
out = A('ShaderNodeOutputMaterial'); vol = A('ShaderNodeVolumePrincipled'); L(vol.outputs[0], out.inputs['Volume']); co = A('ShaderNodeTexCoord')
def M(op, a, b=None, c=None):
    x = A('ShaderNodeMath'); x.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): x.inputs[i].default_value = v
        else: L(v, x.inputs[i])
    return x.outputs[0]
nz = A('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Detail'].default_value = 5; nz.inputs['Roughness'].default_value = .58; mp = A('ShaderNodeMapping'); L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], nz.inputs['Vector'])
ln = A('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L(co.outputs['Object'], ln.inputs[0])
R = A('ShaderNodeValue'); H = A('ShaderNodeValue'); D = A('ShaderNodeValue')
f = M('SUBTRACT', M('ADD', M('SUBTRACT', R.outputs[0], ln.outputs['Value']), M('MULTIPLY', M('SUBTRACT', nz.outputs['Fac'], .5), 4.6)), 0)
dens = M('MULTIPLY', M('MINIMUM', M('MAXIMUM', M('MULTIPLY', f, 5), 0), 1), D.outputs[0]); L(dens, vol.inputs['Density'])
if kind == 'fire':
    heat = M('MULTIPLY', M('MINIMUM', M('MAXIMUM', M('ADD', M('MULTIPLY', f, .55), M('SUBTRACT', H.outputs[0], .55)), 0), 1), 1)
    cr = A('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .05; e[0].color = (0, 0, 0, 1); e[1].position = 1; e[1].color = (1, .82, .42, 1)
    for p, c in [(.22, (.5, .02, .0, 1)), (.45, (1, .14, .01, 1)), (.72, (1, .42, .04, 1))]: x = e.new(p); x.color = c
    L(heat, cr.inputs[0]); L(cr.outputs[0], vol.inputs['Emission Color']); L(M('MULTIPLY', M('MULTIPLY', dens, heat), 1.5), vol.inputs['Emission Strength']); vol.inputs['Color'].default_value = (.16, .10, .09, 1)
else: vol.inputs['Color'].default_value = (.86, .80, .76, 1)
o.data.materials.append(m); camera(48, 5.6, 224, 224); os.makedirs(OUT + 'fire', exist_ok=True)
for i in range(part, N, of):
    t = i / (N - 1); e = 1 - (1 - t) ** 3
    R.outputs[0].default_value = (.45 + 1.15 * e) - max(0, t - .5) * 2.4; H.outputs[0].default_value = 1.25 - 1.5 * t; D.outputs[0].default_value = (7 if kind == 'fire' else 3.2) * (1 - max(0, t - .45) * 1.6)
    nz.inputs['W'].default_value = t * 1.3 + (4 if kind == 'smoke' else 0); k = 1.25 - .45 * e; nz.inputs['Scale'].default_value = k; mp.inputs['Location'].default_value = (0, 0, -t * .9)
    render(f'{OUT}fire/{kind}-{i:02d}.png')

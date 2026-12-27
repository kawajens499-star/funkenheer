# Welt "Der alte Damm": 36 m langes Stück, das sich nahtlos wiederholt.
# python env.py road|ground|props|preview|castle|door [damm|dorf|friedhof]   (y = Laufrichtung, x = quer, z = hoch)
import sys; sys.path.insert(0, '.')
from lib import *
import bmesh, colorsys
JOB = sys.argv[1]; PLACE = sys.argv[2] if len(sys.argv) > 2 else 'damm'; SUF = '' if PLACE == 'damm' else '-' + PLACE; DORF = PLACE == 'dorf'; GRAB = PLACE == 'friedhof'; EIS = PLACE == 'mine'; KERK = PLACE == 'verlies'; BURG = PLACE == 'burg'; P = 36.0; s = reset(24 if JOB != 'preview' else 16, -.05); s.world.node_tree.nodes['Background'].inputs[1].default_value = .8; rnd = random.Random(5); W = lambda a, b: rnd.uniform(a, b)
COL = s.collection
def periodic(m, scale=1.0):
    """Koordinaten, die sich in y alle P Meter nahtlos wiederholen"""
    n = m.node_tree; A = n.nodes.new; L = n.links.new; g = A('ShaderNodeNewGeometry'); sp = A('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], sp.inputs[0]); cb = A('ShaderNodeCombineXYZ'); R = P / 2 / math.pi
    def M(op, a, b): x = A('ShaderNodeMath'); x.operation = op; L(a, x.inputs[0]); x.inputs[1].default_value = b; return x.outputs[0]
    an = M('MULTIPLY', sp.outputs[1], 1 / R); c = M('MULTIPLY', M('COSINE', an, 0), R * scale); d = M('MULTIPLY', M('SINE', an, 0), R * scale); xs = A('ShaderNodeMath'); xs.operation = 'ADD'; L(sp.outputs[0], xs.inputs[0]); L(sp.outputs[2], xs.inputs[1])
    L(M('MULTIPLY', xs.outputs[0], scale), cb.inputs[0]); L(c, cb.inputs[1]); L(d, cb.inputs[2]); return cb.outputs[0]
def nmat(name, cols, scale, bump=.3, rough=.85, vary=0, detail=8, dist=.02, second=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; A = n.nodes.new; L = n.links.new; p = n.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = rough
    v = periodic(m); t = A('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = .62; L(v, t.inputs['Vector'])
    r = A('ShaderNodeValToRGB'); e = r.color_ramp.elements; k = len(cols)
    for i in range(k - 2): e.new(.5)
    for i, c in enumerate(cols): e[i].position = .3 + .4 * i / (k - 1); e[i].color = tuple(((c >> q & 255) / 255) ** 2.2 for q in (16, 8, 0)) + (1,)
    L(t.outputs['Fac'], r.inputs[0]); out = r.outputs[0]
    if vary:
        oi = A('ShaderNodeObjectInfo'); h = A('ShaderNodeHueSaturation'); mr = A('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - vary; mr.inputs[4].default_value = 1 + vary * .6; L(oi.outputs['Random'], mr.inputs[0]); L(mr.outputs[0], h.inputs['Value']); L(out, h.inputs['Color']); out = h.outputs[0]
    if second: # Moos/Laub nur auf Flächen, die nach oben zeigen
        g = A('ShaderNodeNewGeometry'); sp = A('ShaderNodeSeparateXYZ'); L(g.outputs['Normal'], sp.inputs[0]); t2 = A('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = .8; t2.inputs['Detail'].default_value = 8; L(v, t2.inputs['Vector'])
        a = A('ShaderNodeMath'); a.operation = 'MULTIPLY'; L(sp.outputs[2], a.inputs[0]); L(t2.outputs['Fac'], a.inputs[1]); q = A('ShaderNodeMapRange'); q.inputs[1].default_value = second[1]; q.inputs[2].default_value = second[1] + .07; L(a.outputs[0], q.inputs[0])
        mx = A('ShaderNodeMix'); mx.data_type = 'RGBA'; L(q.outputs[0], mx.inputs[0]); L(out, mx.inputs[6]); c = second[0]; mx.inputs[7].default_value = tuple(((c >> z & 255) / 255) ** 2.2 for z in (16, 8, 0)) + (1,); out = mx.outputs[2]
    L(out, p.inputs['Base Color'])
    if bump: b = A('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = dist * 4; L(t.outputs['Fac'], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal'])
    return m
def link(name, me, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)):
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; o.scale = sc; COL.objects.link(o)
    if m and not me.materials: me.materials.append(m)
    return o
def bevel_box(sx, sy, sz, bev, seg=2, jit=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    for v in bm.verts: v.co += Vector((W(-jit, jit), W(-jit, jit), W(-jit, jit)))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, profile=.6, affect='EDGES'); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return me
ROAD, WALLS, PROPS, GROUND, SCAT = [], [], [], [], []
stone = nmat('stein', [0x66585f, 0x93807c, 0xb59f8b], 1.6, .5, .8, .24, dist=.03, second=(0x8a8f45, .60)); wallm = nmat('mauer', [0x74666c, 0xa08d87, 0xc2ad99], 1.3, .6, .85, .16, second=(0x7f8f3c, .52), dist=.04)
earth = nmat('erde', [0x4d3b36, 0x6b5546, 0x75703c], 1.2, .8, .95)
if GRAB: stone = nmat('stein', [0x3f4152, 0x5d6072, 0x7d8290], 1.5, .7, .85, .3, dist=.04, second=(0x4f6a4a, .5)); wallm = nmat('mauer', [0x4a4a5c, 0x6c6d80, 0x8f92a0], 1.3, .7, .9, .2, second=(0x51694a, .48), dist=.05); earth = nmat('erde', [0x23222c, 0x34323c, 0x46503c], 1.2, .8, .95)
if EIS: stone = nmat('stein', [0x44536c, 0x5a6b85, 0x71839c], 1.5, .5, .8, .16, dist=.03, second=(0xaec6d8, .66)); wallm = nmat('mauer', [0x3a465e, 0x596a86, 0x7f92ab], 1.1, .7, .85, .18, second=(0xe6f3fa, .46), dist=.05); earth = nmat('erde', [0x2b3448, 0x3e4a62, 0xb9cddc], 1.1, .7, .9)
if KERK: stone = nmat('stein', [0x4a4150, 0x6b5f6c, 0x8d7f86], 1.6, .55, .75, .26, dist=.03, second=(0x3c5a55, .64)); wallm = nmat('mauer', [0x4d4355, 0x72657a, 0x978a98], 1.3, .6, .85, .2, second=(0x3f5a52, .58), dist=.04); earth = nmat('erde', [0x1c1822, 0x2c2632, 0x3a3440], 1.2, .8, .95)
if BURG: stone = nmat('stein', [0x77706f, 0x9c928c, 0xc0b4a4], 1.5, .45, .75, .2, dist=.03, second=(0x8d8a62, .7)); wallm = nmat('mauer', [0x6f6d7d, 0x918f9d, 0xb6b4bb], 1.3, .55, .85, .16, dist=.04); earth = nmat('erde', [0x54483f, 0x75665a, 0x8d7d6b], 1.2, .8, .95)
if DORF: earth = nmat('erde', [0x7a5a3a, 0x9c774e, 0xb8935f], .9, 1.0, .95, dist=.06, second=(0xa5854f, .62))
leafc = [mat('l%d' % i, c, .7) for i, c in enumerate([0xe8862a, 0xf0ad35, 0xc9502a, 0xd8c04a])]
def leaf_mesh():
    bm = bmesh.new(); vs = [bm.verts.new(c) for c in [(-.11, 0, .02), (0, .07, 0), (.12, 0, .03), (0, -.07, 0)]]; bm.faces.new(vs); me = bpy.data.meshes.new('leaf'); bm.to_mesh(me); bm.free(); return me
LM = []
for m in leafc: q = leaf_mesh(); q.materials.append(m); LM.append(q)
def wrap(fn, y, *a):
    for dy in (-P, 0, P):
        if -P / 2 - 3 < y + dy < P / 2 + 3: fn(y + dy, *a)
def leaves(n, x0, x1, z, pw=1):
    for _ in range(n):
        u = W(0, 1) ** pw; x = x0 + (x1 - x0) * u; y = W(-P / 2, P / 2); me = rnd.choice(LM); r = (W(-.4, .4), W(-.4, .4), W(0, 6.3)); k = W(.7, 1.3); zz = z(x, y) if callable(z) else z
        wrap(lambda yy: SCAT.append(link('leaf', me, None, (x, yy, zz + .03), r, (k,) * 3)), y)
# ── Straße ──
if JOB in ('road', 'preview'):
    if not DORF: ROAD.append(link('unten', bevel_box(12, P + 8, .2, .01), earth, (0, 0, -.18)))
    else: # Feldweg mit zwei Karrenspuren, Kieseln und Stroh
        nx, ny = 114, 440; v = []; f = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                x = -5.7 + 11.4 * i / nx; y = -P / 2 - 4 + (P + 8) * j / ny; a = y * 2 * math.pi / P; w = .25 * math.sin(a) + .12 * math.sin(a * 3)
                z = -.07 * sum(math.exp(-((x - q - w) / .28) ** 2) for q in (-2.6, -1.1, 1.3, 2.8)) + .05 * min(1, max(0, abs(x) - 4.6)) + .012 * math.sin(a * 9 + x * 3) * math.cos(x * 5 - a * 6); v.append((x, y, z))
        for j in range(ny):
            for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
        me = bpy.data.meshes.new('weg'); me.from_pydata(v, [], f); me.update(); [setattr(p, 'use_smooth', True) for p in me.polygons]; ROAD.append(link('weg', me, earth))
        peb = nmat('kiesel', [0x8c7a66, 0xb09b80, 0xd0bd9c], 2, .4, .8, .3)
        for _ in range(260): x = rnd.choice((-1, 1)) * W(4.9, 5.6) if rnd.random() < .7 else W(-4.4, 4.4); y = W(-P / 2, P / 2); k = W(.04, .13) * (1.5 if abs(x) > 4.4 else 1); me = bevel_box(k * 2, k * 1.6, k, k * .3, 1, k * .2); wrap(lambda yy: ROAD.append(link('k', me, peb, (x, yy, .01), (0, 0, W(0, 6)))), y)
        straw = mat('stroh', 0xe2c165, .8, col2=0xc79a45, noise_scale=2)
        for _ in range(520): x = rnd.choice((-1, 1)) * (5.6 - abs(rnd.gauss(0, 1.3))); y = W(-P / 2, P / 2); me = bevel_box(W(.15, .4), .025, .02, .005, 1); wrap(lambda yy: SCAT.append(link('s', me, straw, (x, yy, .03), (0, 0, W(0, 6)))), y)
    if DORF: # Bohlenweg der Sägemühle: Bretter quer mit Nägeln, ausgetretene und gebrochene Stellen, Sägemehl, Hobelspäne, Baumscheiben im Boden
        def brett(name, cols, sek):
            m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; A = n.nodes.new; L = n.links.new; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .82
            tc = A('ShaderNodeTexCoord'); oi = A('ShaderNodeObjectInfo'); mp = A('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 7, 3); L(tc.outputs['Object'], mp.inputs['Vector']); add = A('ShaderNodeVectorMath'); add.operation = 'ADD'; ml = A('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = 73; L(oi.outputs['Random'], ml.inputs[0]); L(mp.outputs[0], add.inputs[0]); L(ml.outputs[0], add.inputs[1])
            t = A('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.5; t.inputs['Detail'].default_value = 7; t.inputs['Distortion'].default_value = .7; L(add.outputs[0], t.inputs['Vector']); r = A('ShaderNodeValToRGB'); e = r.color_ramp.elements; e.new(.5)
            for i, c in enumerate(cols): e[i].position = (.3, .5, .68)[i]; e[i].color = tuple(((c >> q & 255) / 255) ** 2.2 for q in (16, 8, 0)) + (1,)
            L(t.outputs['Fac'], r.inputs[0]); h = A('ShaderNodeHueSaturation'); mr = A('ShaderNodeMapRange'); mr.inputs[3].default_value = .72; mr.inputs[4].default_value = 1.22; L(oi.outputs['Random'], mr.inputs[0]); L(mr.outputs[0], h.inputs['Value']); L(r.outputs[0], h.inputs['Color'])
            v = periodic(m); t2 = A('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = .55; t2.inputs['Detail'].default_value = 9; t2.inputs['Roughness'].default_value = .68; L(v, t2.inputs['Vector']); q = A('ShaderNodeMapRange'); q.inputs[1].default_value = .565; q.inputs[2].default_value = .66; q.inputs[4].default_value = .8; L(t2.outputs['Fac'], q.inputs[0]) # Sägemehl liegt in Wehen darauf
            mx = A('ShaderNodeMix'); mx.data_type = 'RGBA'; L(q.outputs[0], mx.inputs[0]); L(h.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = tuple(((sek >> z & 255) / 255) ** 2.2 for z in (16, 8, 0)) + (1,); L(mx.outputs[2], b.inputs['Base Color'])
            bp = A('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .05; L(t.outputs['Fac'], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal']); return m
        BR = brett('bohle', [0x5e3d24, 0x8f6238, 0xb98a52], 0xd9b271); ALT = brett('bohle2', [0x4b3a30, 0x7a6350, 0xa08a70], 0xd2ad72); nagel = mat('nagel', 0x3a3036, .4, metal=.7); LR = P / 2
        def dazu(me, m, x, y, z, rot=(0, 0, 0), L=ROAD): wrap(lambda yy: L.append(link('b', me, m, (x, yy, z), rot)), y)
        reihen = 54; d = P / reihen; loch = {9, 23, 38, 47}
        for i in range(reihen):
            y = -LR + (i + .5) * d; x = -4.7 + W(-.22, .1); ende = 4.7 + W(-.1, .22)
            if i in loch: # ausgebrochene Stelle: nur Stummel am Rand, dazwischen Erde
                for sx in (-1, 1): w = W(2.4, 3.9); me = bevel_box(w, d - .07, .16, .035, 2, .05); dazu(me, ALT, sx * (4.7 - w / 2), y, .015, (W(-.03, .03), W(-.03, .03), W(-.05, .05)))
                continue
            while x < ende - .05:
                w = min(ende - x, W(2.4, 5.2)); w = ende - x if ende - x - w < 1.1 else w; me = bevel_box(w - .05, d - W(.05, .1), .16, .032, 2, .018); z = W(.0, .035); r = (W(-.035, .035), W(-.01, .01), W(-.012, .012)); dazu(me, rnd.choice((BR, BR, BR, ALT)), x + w / 2, y, z, r)
                for nx in (x + .2, x + w - .2):
                    for ny in (-.15, .15): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=.042); q = bpy.data.meshes.new('n'); bm.to_mesh(q); bm.free(); dazu(q, nagel, nx + W(-.03, .03), y + ny, z + .08)
                x += w
        for sx in (-1, 1): # halbe Stämme fassen den Weg ein
            y = -LR
            while y < LR - .1:
                l = min(LR - y, W(3.4, 5.4)); l = LR - y if LR - y - l < 1.6 else l; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=18, radius1=.2, radius2=.18, depth=l - .1); bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=bm.verts); q = bpy.data.meshes.new('st'); bm.to_mesh(q); bm.free(); [setattr(p, 'use_smooth', True) for p in q.polygons]
                dazu(q, ALT, sx * 4.98, y + l / 2, .06, (0, 0, math.pi / 2 + W(-.012, .012))); y += l
        ring = [mat('ring_a', 0xe2b878, .8), mat('ring_b', 0xb98548, .8)]; rinde = mat('rinde', 0x4a3020, .95, col2=0x6e4a2e, noise=.4)
        for i in range(34): # Baumscheiben: in den Löchern und am Rand
            if i < 8: li = sorted(loch)[i // 2]; y = -LR + (li + .5) * d + W(-.05, .05); x = W(-.5, .1) if i % 2 else W(.3, .8); R = W(.17, .25)
            else: y = W(-LR, LR); x = rnd.choice((-1, 1)) * W(5.2, 5.5); R = W(.12, .24)
            tilt = (W(-.06, .06), W(-.06, .06), W(0, 6))
            for k, (rr, m, zz) in enumerate([(1, rinde, 0), (.88, ring[0], .012), (.66, ring[1], .018), (.6, ring[0], .022), (.38, ring[1], .027), (.32, ring[0], .031), (.1, ring[1], .036)]): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=R * rr, radius2=R * rr * .97, depth=.1); q = bpy.data.meshes.new('sch'); bm.to_mesh(q); bm.free(); dazu(q, m, x, y, .0 + zz, tilt)
        span = mat('span', 0xf0cf8e, .8, col2=0xd9a659, noise_scale=2) # Hobelspäne: kleine gerollte Streifen
        for i in range(330):
            x = W(-5.5, 5.5) if i % 3 else rnd.choice((-1, 1)) * (4.6 - abs(rnd.gauss(0, .7))); y = W(-LR, LR); R = W(.035, .075); b = W(.03, .06); n = 9; v = []; f = []
            for k in range(n + 1): a = k / n * W(3.5, 5.5); q = R * (1 - k / n * .35); v += [(math.cos(a) * q, -b, math.sin(a) * q + R), (math.cos(a) * q, b, math.sin(a) * q + R)]
            for k in range(n): f.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
            q = bpy.data.meshes.new('sp'); q.from_pydata(v, [], f); dazu(q, span, x, y, .09 if abs(x) < 4.7 else .02, (W(-.3, .3), W(-.3, .3), W(0, 6.3)), SCAT)
        leaves(70, -5.4, -4.2, .07, 1.5); leaves(70, 5.4, 4.2, .07, 1.5)
    n = 36
    for i in range(0 if DORF else n):
        y = -P / 2 + (i + .5) * P / n; x = -5.75 - W(0, .9)
        while x < 5.7:
            w = W(.75, 1.65); cx = x + w / 2; me = bevel_box(w - .07, 1 - .07, .3, .075, 3, .03); z = W(-.035, .035); r = (W(-.022, .022), W(-.022, .022), W(-.02, .02))
            o = [link('st', me, stone, (cx, y + d, -.13 + z), r) for d in ((0,) if 2 < i < n - 3 else (-P, 0, P))]; ROAD += o; x += w
    if PLACE == 'damm': leaves(260, -5.4, -3.2, .05, 2.2); leaves(260, 5.4, 3.2, .05, 2.2); leaves(90, -5, 5, .05)
    if GRAB: leaves(60, -5.4, -3.6, .05, 2.2); leaves(60, 5.4, 3.6, .05, 2.2)
    tuft = mat('halm', 0x3d5148 if KERK else 0x4a6048 if GRAB else 0xbfe0ee if EIS else 0x86953c, .8, col2=0x6d8468 if GRAB else 0xf2fbff if EIS else 0xb0a645, noise_scale=2)
    for _ in range(260):
        sd = rnd.choice((-1, 1)); x = sd * (5.55 - abs(rnd.gauss(0, .5))); y = W(-P / 2, P / 2)
        t = bpy.data.meshes.new('t'); v = []; f = []
        for k in range(6): a = W(0, 6.3); q = W(.12, .3); dx, dy = math.cos(a), math.sin(a); i0 = len(v); v += [(dy * .02, -dx * .02, 0), (-dy * .02, dx * .02, 0), (dx * q * .6, dy * q * .6, q)]; f.append((i0, i0 + 1, i0 + 2))
        t.from_pydata(v, [], f); wrap(lambda yy: SCAT.append(link('tuft', t, tuft, (x, yy, 0))), y)
# ── Mauern links/rechts ──
def kit(f, loc, k, rz=0, to=None):
    o, _ = load(find(f)); r = [x for x in o if x.parent is None][0]; r.location = loc; r.scale = (k,) * 3; r.rotation_mode = 'XYZ'; r.rotation_euler = (0, 0, rz); bpy.context.view_layer.update(); (PROPS if to is None else to).extend(x for x in o if x.type == 'MESH')
def walls():
    if DORF: # Holzzaun mit Lücken
        zw = nmat('zaun', [0x6d4526, 0x96653a, 0xc08a52], 2.4, .5, .85, .25)
        for sd in (-1, 1):
            for i in range(18):
                y = -P / 2 + i * 2 + .5; WALLS.append(link('p', bevel_box(.24, .24, 1.25, .05, 1, .03), zw, (sd * 5.95, y, .5), (W(-.05, .05), W(-.05, .05), W(-.2, .2))))
                if (i + (4 if sd > 0 else 0)) % 9 == 8: continue
                for z in (.42, .86): WALLS.append(link('l', bevel_box(.1, 2.12, .2, .03, 1, .02), zw, (sd * 5.92, y + 1, z), (W(-.035, .035), 0, 0)))
        return
    if EIS: # Stollenrand: grobe Felsen und Stützbalken
        ho = nmat('balken', [0x53341f, 0x7c5230, 0xa3733f], 2.4, .5, .85, .25)
        for sd in (-1, 1):
            for i in range(24): y = -P / 2 + (i + .5) * 1.5; k = W(.75, 1.15); WALLS.append(link('w', bevel_box(k, k * 1.25, W(.7, 1.3), .16, 1, .16), wallm, (sd * W(6.0, 6.25), y, .25), (W(-.2, .2), W(-.2, .2), W(0, 3))))
            for y in (-13.5, -4.5, 4.5, 13.5): WALLS.append(link('p', bevel_box(.42, .42, 3.6, .06, 1, .03), ho, (sd * 6.35, y, 1.6), (0, sd * -.06, 0))); WALLS.append(link('q', bevel_box(.36, 1.5, .36, .05, 1, .02), ho, (sd * 6.3, y, 3.3)))
        return
    if KERK: # hohe Kerkermauer mit Pfeilern, davor eine Bordkante
        gi = mat('gitter', 0x3a3644, .4, metal=.7, col2=0x5c566a, noise=.2)
        for sd in (-1, 1):
            for i in range(24): WALLS.append(link('w', bevel_box(.7, 1.45, .5, .08, 1, .04), wallm, (sd * 6.0, -P / 2 + (i + .5) * 1.5, .15)))
            for row in range(5):
                for i in range(18):
                    y = -P / 2 + (i + .5) * 2
                    if row < 3 and (i + (4 if sd > 0 else 0)) % 9 in (2, 3): continue
                    WALLS.append(link('w', bevel_box(.9, 1.95, .94, .08, 1, .05), wallm, (sd * 9.2, y, .45 + row * .95), (0, W(-.02, .02), W(-.02, .02))))
            for k in range(2):
                y0 = -P / 2 + ((2 if sd < 0 else 7) + k * 9) * 2 + 2
                for b in range(9): bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.07, depth=3, location=(sd * 9, y0 - 1.8 + b * .45, 1.4)); bpy.context.object.data.materials.append(gi); WALLS.append(bpy.context.object)
                for z in (.5, 2.4): WALLS.append(link('g', bevel_box(.12, 4, .14, .02, 1), gi, (sd * 9, y0, z)))
            for y in (-13.5, -4.5, 4.5, 13.5): WALLS.append(link('pf', bevel_box(1.3, 1.3, 5.2, .14, 1, .04), wallm, (sd * 8.7, y, 2.3))); WALLS.append(link('pk', bevel_box(1.6, 1.6, .4, .1, 1, .03), wallm, (sd * 8.7, y, 4.9)))
        return
    if BURG: # niedrige Hofmauer mit Zinnen
        for sd in (-1, 1):
            for i in range(20): WALLS.append(link('w', bevel_box(.9, 1.76, .8, .08, 1, .04), wallm, (sd * 6.02, -P / 2 + (i + .5) * 1.8, .3)))
            for i in range(10): WALLS.append(link('z', bevel_box(.8, 1.1, .55, .08, 1, .03), wallm, (sd * 6.02, -P / 2 + (i + .5) * 3.6, .95)))
        return
    if GRAB: # niedrige, teils eingestürzte Mauer mit Pfeilern
        for sd in (-1, 1):
            for i in range(20):
                y = -P / 2 + (i + .5) * 1.8; gone = (i * 7 + (3 if sd > 0 else 0)) % 10
                WALLS.append(link('w', bevel_box(.85, 1.74, .6, .1, 1, .08), wallm, (sd * 6.02, y, .2), (0, W(-.03, .03), W(-.05, .05))))
                if gone > 2: WALLS.append(link('w', bevel_box(.7, 1.5, .5, .1, 1, .08), wallm, (sd * 6.02, y + .3, .72), (W(-.04, .04), W(-.04, .04), W(-.06, .06))))
            for y in (-9, 9): WALLS.append(link('pf', bevel_box(1.05, 1.05, 2.1, .12, 1, .05), wallm, (sd * 6.05, y, .8))); WALLS.append(link('pk', bevel_box(1.3, 1.3, .3, .1, 1, .03), wallm, (sd * 6.05, y, 1.95)))
        return
    for sd in (-1, 1):
        for row, (h, z, L0) in enumerate([(.62, .31, 1.8), (.5, .86, 3.6)]):
            for i in range(int(P / L0)):
                y = -P / 2 + (i + .5) * L0 + (row * .9)
                me = bevel_box(.95 - row * .12, (1.74 if row == 0 else 1.5), h, .09, 1, .05); wrap(lambda yy: WALLS.append(link('w', me, wallm, (sd * 6.02, yy, z), (0, W(-.02, .02), W(-.03, .03)))), y) if y > P / 2 - 3 or y < -P / 2 + 3 else WALLS.append(link('w', me, wallm, (sd * 6.02, y, z), (0, W(-.02, .02), W(-.03, .03))))
        for i in range(18): # Böschungsmauer
            for k in range(3): me = bevel_box(.7, 1.96, .95, .1, 1, .07); y = -P / 2 + (i + .5) * 2 + (k % 2); WALLS.append(link('w', me, wallm, (sd * (6.25 + k * .42), y - (P if y > P / 2 else 0), -.5 - k * .85), (0, sd * .12, 0)))
# ── Gelände ──
def h(x, y):
    a = y * 2 * math.pi / P; b = .45 * math.sin(a * 2 + x * .5) + .35 * math.cos(a * 3 - x * .33) + .3 * math.sin(a + x)
    if EIS: q = max(0, abs(x) - 9.5 - .8 * math.sin(a * 2 + (1 if x > 0 else 3))); return -.15 + b * .15 + min(9, q * 1.5 + max(0, math.sin(x * 1.3 + a * 5)) * q * .22)
    if KERK: return -.1 + b * .03
    if BURG: return -.12 + b * .04
    if DORF: return -.16 + b * .12 + max(0, abs(x) - 10) * .05
    if GRAB: return -.2 + b * .22 + max(0, abs(x) - 12) * .1
    if x < 0: return -2.5 + b * .5 - max(0, min(1, (-x - 8.6 + math.sin(a * 2) * .9 + math.sin(a * 5) * .35) / 2.2)) * 1.6 + max(0, (-x - 19 + math.sin(a * 3)) / 3) * 1.9
    return -2.5 + b * .7 + max(0, x - 13) * .13
def terrain(sd, step):
    nx = int(19 / step); ny = int(P / step); v = []; f = []
    for j in range(ny + 1):
        for i in range(nx + 1): x = sd * (6.2 + 19 * i / nx if PLACE == 'damm' else 5.6 + 19.6 * i / nx); y = -P / 2 + P * j / ny; v.append((x, y, h(x, y)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; q = (a, a + 1, a + nx + 2, a + nx + 1); f.append(q if sd > 0 else q[::-1])
    me = bpy.data.meshes.new('gel%d' % sd); me.from_pydata(v, [], f); me.update()
    for p in me.polygons: p.use_smooth = True
    return me
grass = nmat('wiese', [0x5f7a2e, 0x86983a, 0xb5a83f, 0xc99a3c], .55, .5, .95, dist=.05); shore = None
if DORF: grass = nmat('wiese', [0x6f8f35, 0x93a93f, 0xc9b54e, 0xe0c05a], .5, .5, .95, dist=.05)
if GRAB: grass = nmat('wiese', [0x2c3b33, 0x40543f, 0x58694a, 0x6c6a4c], .6, .7, .95, dist=.06)
if EIS: grass = nmat('wiese', [0x3c4a64, 0x5d7090, 0xa9c3d8, 0xeaf6fc], .5, .7, .9, dist=.08, second=(0xecf7fd, .5))
if KERK: grass = nmat('wiese', [0x2a2430, 0x3f3745, 0x564c5a, 0x4a5a55], .7, .6, .9, dist=.05)
if BURG: grass = nmat('wiese', [0x7d7266, 0x9a8d7a, 0xb8a98c, 0x8f9a58], .5, .5, .95, dist=.05)
shore = nmat('ufer', [0x8a7550, 0xb59a68, 0xd0b983], .9, .5, .95)
def water_mat():
    m = nmat('wasser', [0x0f6f86, 0x1d95a0, 0x46bdb4], .35, .35, .12, detail=3, dist=.05); return m
def tree(kind):
    """Baum aus Laubwolken, danach auf wenige Dreiecke reduziert"""
    bm = bmesh.new(); H = W(2.6, 3.4)
    for i in range(9 if kind < 3 else 6):
        a = W(0, 6.3); r = W(.2, 1.15); c = Vector((math.cos(a) * r, math.sin(a) * r, H + W(-.5, 1.3) + (1.1 - r) * .5)); k = W(.7, 1.15); g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=k, matrix=Matrix.Translation(c))
    me = bpy.data.meshes.new('laub'); bm.to_mesh(me); bm.free(); o = link('laub', me, None); md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = .2; t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .55; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .5; q = o.modifiers.new('q', 'DECIMATE'); q.ratio = .13
    dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); m2.materials.clear(); m2.materials.append(foliage[kind])
    for p in m2.polygons: p.use_smooth = True
    return m2, H
def fol(c): 
    m = nmat('laub', c, 3.2, 1.0, .8, .12, detail=10, dist=.11); return m
foliage = [fol([0x9c3b1c, 0xe07a26, 0xf6b13e]), fol([0xb06a1a, 0xf0a92e, 0xffd95e]), fol([0x7d2a22, 0xc94a2a, 0xef8038]), fol([0x4d6a28, 0x86983a, 0xc2b648])]
bark = nmat('rinde', [0x4a3228, 0x7a5540], 2, .8, .9)
def spin(o, k): pass
def props_dorf():
    H = [(11.2, -14.5, 'building_home_A_yellow', 5.2, -1.6), (-11.4, -10.5, 'building_home_B_green', 5.2, 1.6), (12.4, -4.2, 'building_lumbermill_yellow', 6, -1.6), (-12, -.2, 'building_market_yellow', 5.4, 1.6), (11.4, 6.2, 'building_home_B_yellow', 5, -1.5), (-11.6, 10, 'building_blacksmith_green', 5.4, 1.6), (12, 14.6, 'building_well_yellow', 5, 0), (19.5, -9, 'building_windmill_yellow', 6, -1.2), (-19.5, 5, 'building_home_A_green', 5, 1.2), (-19, -13, 'building_tavern_yellow', 5.4, 1.4), (20, 10, 'building_home_A_yellow', 5, -1.2)]
    for x, y, f, k, a in H: kit(f + '.gltf', (x, y, h(x, y) - .05), k, a)
    for x, y, f, k, a in [(8, -7.5, 'resource_lumber', 4.4, .2), (8.3, -1, 'resource_lumber', 4.4, 1.5), (8.2, 1.4, 'crate_A_big', 3.6, .3), (-7.9, 4, 'wheelbarrow', 4, 1), (-7.8, -4.6, 'barrel', 4, 0), (-8.7, -5.1, 'barrel', 4, 1), (-7.6, 14.6, 'sack', 4.5, .5), (-8.4, 15.2, 'sack', 4.5, 2), (7.8, 10.8, 'crate_long_A', 3.6, .7), (8, 16, 'bucket_water', 4.5, 0), (-7.7, -15.5, 'crate_B_big', 3.6, .2), (7.7, -11, 'weaponrack', 4, 1.6), (-8.2, 7, 'target', 4, 1.4)]: kit(f + '.gltf', (x, y, h(x, y)), k, a)
    logm = nmat('stamm', [0x5a3a22, 0x86592f, 0xa87a45], 2, .6, .9, .2); cut = mat('schnitt', 0xe8c184, .8)
    for bx, by in ((8.6, -9.8), (-8.7, 1.6), (8.8, 3.6), (-8.6, -13)):
        for z, n in ((.35, 3), (.92, 2), (1.5, 1)):
            for i in range(n): x = bx + (i - (n - 1) / 2) * .66; bpy.ops.mesh.primitive_cylinder_add(vertices=9, radius=.33, depth=2.6, location=(x, by, z + h(bx, by)), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(logm); o.data.materials.append(cut); [setattr(p, 'material_index', 1) for p in o.data.polygons if len(p.vertices) > 4]; PROPS.append(o)
    hay = mat('heu', 0xe0b84f, .9, col2=0xc4933a, noise=.6, noise_scale=5)
    for x, y in ((-8.4, -8), (8.5, 13), (-15, -5), (15.5, 2), (-15.5, 14)): bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=.85, depth=1.3, location=(x, y, .7 + h(x, y)), rotation=(0, math.pi / 2, W(0, 3))); bpy.context.object.data.materials.append(hay); PROPS.append(bpy.context.object)
    for i in range(12):
        sd = 1 if i % 2 else -1; x = sd * W(14.5, 23.5); y = -P / 2 + (i + .5) * P / 12; me, H2 = tree(rnd.choice([1, 3, 3])); k = W(.9, 1.3); PROPS.append(link('laub', me, None, (x, y, h(x, y)), (0, 0, W(0, 6)), (k,) * 3)); bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=.3, radius2=.14, depth=3.2, location=(x, y, h(x, y) + 1.5 * k)); o = bpy.context.object; o.data.materials.append(bark); PROPS.append(o)
    for sd, y in ((-1, -7), (1, 1), (-1, 11)): kit('post_lantern.gltf', (sd * 6.35, y, h(sd * 6.35, y)), 1.15, math.pi / 2 * (1 if sd < 0 else -1))
def props_friedhof():
    K = ['gravestone', 'gravemarker_A', 'gravemarker_B', 'grave_A', 'grave_B', 'grave_A_destroyed']
    for sd in (-1, 1):
        for j in range(9):
            for i in range(3):
                x = sd * (8.1 + i * 3.1 + W(-.4, .4)); y = -P / 2 + (j + .5) * 4 + W(-.5, .5)
                if (sd > 0 and abs(y - 8) < 4 and i > 0) or (sd < 0 and abs(y + 8) < 4 and i > 0) or rnd.random() < .12: continue
                f = K[(i * 2 + j + (1 if sd > 0 else 0)) % 6]; kit(f + '.gltf', (x, y, h(x, y) - .05), 1.35 if 'grave_' in f else 1.6, math.pi / 2 * -sd * 0 + W(-.2, .2))
    for x, y, f, k, a in [(14.2, 8, 'crypt', 2, -math.pi / 2), (-14, -8, 'crypt', 2, math.pi / 2), (8, 0, 'shrine_candles', 1.5, -1.5), (-7.9, 13, 'shrine', 1.5, 1.5), (8, -14, 'coffin_decorated', 1.4, .5), (-8.2, 4, 'coffin', 1.4, -.4), (-7.7, -14.6, 'skull_candle', 1.8, 1), (7.6, 14.5, 'pumpkin_orange_jackolantern', 1.6, -1.4), (-7.6, 8.8, 'pumpkin_yellow_jackolantern', 1.5, 1.4), (7.8, -5, 'ribcage', 1.6, .4), (8.4, -5.8, 'skull', 1.5, 2)]: kit(f + '.gltf', (x, y, h(x, y)), k, a)
    for i, (x, y) in enumerate([(9.2, -10), (-9.6, 0.5), (9.8, 4.2), (-9.2, 16), (18, -3), (-18.5, 3), (20, 14), (-20, -14), (17.5, -14), (-18, 12)]): kit(('tree_dead_large', 'tree_dead_medium')[i % 2] + '.gltf', (x, y, h(x, y) - .1), 1.5, W(0, 6))
    for i in range(10): sd = 1 if i % 2 else -1; x = sd * W(20, 24); y = -P / 2 + (i + .5) * 3.6; kit('tree_pine_orange_large.gltf' if i % 3 == 0 else 'tree_pine_yellow_large.gltf', (x, y, h(x, y) - .1), 1.7, W(0, 6))
    for sd, y in ((-1, -9), (1, -9), (-1, 9), (1, 9)): kit('lantern_standing.gltf', (sd * 6.05, y, 2.08), 1.5)
def props_mine():
    ice = [mat('eis%d' % i, c, .15, e) for i, (c, e) in enumerate([(0x52c8f2, 1.2), (0x8fe4ff, .9), (0x2f9fe0, 1.6)])]
    def kristall(x, y, k, n=5):
        for i in range(n): a = W(0, 6.3); r = W(0, .5) * k; bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=W(.2, .42) * k, radius2=.06 * k, depth=W(1.3, 3) * k, location=(x + math.cos(a) * r, y + math.sin(a) * r, h(x, y) + .7 * k), rotation=(math.sin(a) * -W(.1, .55), math.cos(a) * W(.1, .55), a)); o = bpy.context.object; o.data.materials.append(rnd.choice(ice)); PROPS.append(o)
    for x, y, k in [(8, -15, 1), (-8.2, -9, 1.3), (8.6, -6.5, .8), (-7.9, 1, .8), (8.2, 3.5, 1.4), (-8.6, 8.5, 1.1), (8, 11, .8), (-8, 15.5, 1), (12, -11, 1.8), (-12.5, -3, 1.9), (12.5, 8, 2), (-12, 13, 1.7), (16, 0, 2.2), (-16.5, -12, 2.2), (-17, 6, 2)]: kristall(x, y, k)
    rock = nmat('fels', [0x3a465e, 0x596a86, 0x8296b0], 1.0, .7, .85, .18, second=(0xeaf6fc, .45))
    for i in range(46):
        sd = 1 if i % 2 else -1; x = sd * W(7.6, 20); y = W(-P / 2 + 1, P / 2 - 1); r = W(.4, 1.5) * (1 if abs(x) < 10 else 1.5); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for v in bm.verts: v.co *= W(.78, 1.15); v.co.z *= .85
        bmesh.ops.dissolve_limit(bm, angle_limit=.35, verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('fels'); bm.to_mesh(me); bm.free(); PROPS.append(link('fels', me, rock, (x, y, h(x, y) + r * .15)))
    ho = nmat('schwelle', [0x4a2f1e, 0x73492b, 0x96683c], 2.4, .5, .85, .25); ei = mat('schiene', 0x6d7488, .35, metal=.7)
    for i in range(36): PROPS.append(link('s', bevel_box(1.7, .3, .12, .03, 1, .02), ho, (-7.9, -P / 2 + i + .5, .06)))
    for d in (-.5, .5): PROPS.append(link('s', bevel_box(.1, P, .12, .01, 1), ei, (-7.9 + d, 0, .18)))
    for x, y, f, k, a in [(8.4, -10.5, 'crates_stacked', .8, .3), (8.2, 7.6, 'barrel_large', .8, 0), (9.3, 7, 'barrel_small', .9, 0), (8.3, 15.5, 'box_large', .8, .5), (9.6, -1.5, 'rubble_large', .9, 1), (-10, -14.5, 'rubble_half', .9, 2), (-10, 4.5, 'keg', .8, 1.4)]: kit(f + '.gltf.glb', (x, y, h(x, y)), k, a)
    for sd in (-1, 1):
        for y in (-13.5, -4.5, 4.5, 13.5): kit('lantern_hanging.gltf', (sd * 5.85, y, 2.2), 1.5, 0) if False else kit('torch_mounted.gltf.glb', (sd * 6.05, y, 2.1), 1.1, math.pi / 2 * sd)
def many(l, ext):
    for x, y, f, k, a in l: kit(f + ext, (x, y, h(x, y)), k, a)
def props_verlies():
    many([(7.6, -15, 'barrel_large', .8, 0), (7.4, -10.8, 'box_large', .8, .3), (-7.4, -8, 'crates_stacked', .8, .2), (7.5, 1.4, 'keg', .8, 1.5), (-7.5, 1.2, 'rubble_half', .7, 1), (-7.3, 7.4, 'barrel_small_stack', .8, 0), (7.4, 8.3, 'table_medium_broken', .8, .8), (-7.4, 15.6, 'box_stacked', .8, .4), (7.5, 16, 'rubble_large', .6, 2), (-7.6, -16, 'trunk_large_A', .8, 1.5)], '.gltf.glb')
    many([(-10.6, -11, 'coffin', 1.3, .2), (10.8, -1, 'ribcage', 1.5, .5), (-10.5, 7, 'skull', 1.8, 0), (10.6, 13.5, 'skull_candle', 1.8, 1)], '.gltf')
    fl = mat('flamme', 0xffa83a, .5, 9)
    for sd in (-1, 1):
        for y in (-13.5, -4.5, 4.5, 13.5): kit('torch_mounted.gltf.glb', (sd * 8.0, y, 2.5), 1.4, math.pi / 2 * sd)
        for i, y in enumerate((-9, 0, 9)): kit(('banner_red', 'banner_patternB_red', 'banner_shield_red')[i] + '.gltf.glb', (sd * 8.7, y + (2 if sd > 0 else -2), 3.2), 1.25, math.pi / 2 * sd)
    ho = nmat('kbalken', [0x3f2818, 0x5f3e25, 0x7f5a36], 2.4, .5, .85, .25)
    for y in (-9, 9):
        for sd in (-1, 1): kit('pillar_decorated.gltf.glb', (sd * 11.5, y, -.1), 1.3, 0)
    back = nmat('hinten', [0x2c2633, 0x443a4c, 0x5a4f60], 1, .5, .9, .2)
    for sd in (-1, 1): PROPS.append(link('hinten', bevel_box(.6, P - .02, 8.5, .02, 1), back, (sd * 13.5, 0, 3.5)))
def props_burg():
    many([(13.2, -13, 'building_barracks_red', 6, -1.6), (-13.4, -8, 'building_blacksmith_red', 6, 1.6), (13, .5, 'building_archeryrange_red', 6, -1.6), (-13.6, 4.5, 'building_barracks_red', 6, 1.6), (13.4, 12.5, 'building_tavern_red', 6, -1.6), (-13.2, 14.6, 'building_well_red', 5.4, 0), (8, -6.5, 'weaponrack', 4.4, 1.6), (-8, -14.5, 'weaponrack', 4.4, -1.6), (-8.4, -1.8, 'target', 4.4, 1.4), (-8.4, 1, 'target', 4.4, 1.6), (8.2, 6.8, 'crate_A_big', 3.8, .3), (8.9, 7.8, 'barrel', 4.2, 0), (-8.2, 10, 'tent', 4.5, 1.2), (8.6, 16, 'sack', 4.6, 1), (8.2, -16, 'bucket_arrows', 5, 1), (8, -1, 'cannonball_pallet' if False else 'crate_long_A', 3.8, .7)], '.gltf')
    for sd in (-1, 1):
        for i, y in enumerate((-13.5, 4.5)): kit('building_tower_A_red.gltf', (sd * 20.5, y, -.2), 7, 0)
        for i in range(12): WALLS.append(link('hm', bevel_box(1.6, 2.94, 5.4, .1, 1, .03), wallm, (sd * 20.5, -P / 2 + (i + .5) * 3, 2.4))); WALLS.append(link('hz', bevel_box(1.7, 1.5, .9, .1, 1, .03), wallm, (sd * 20.5, -P / 2 + (i + .5) * 3, 5.5)))
        for y in (-9, 0, 9): kit('flag_red.gltf', (sd * 6.9, y + (4.5 if sd > 0 else 0), -.1), 5.4, 0); 
        for y in (-4.5, 13.5) if sd < 0 else (-13.5, 4.5): kit('post_lantern.gltf', (sd * 6.4, y, .1), 1.15, math.pi / 2 * (1 if sd < 0 else -1))
def props():
    if KERK: return props_verlies()
    if BURG: return props_burg()
    if EIS: return props_mine()
    if DORF: return props_dorf()
    if GRAB: return props_friedhof()
    trunk = None
    for i in range(22):
        sd = 1 if i < 15 else -1; x = sd * (W(9.6, 20) if sd > 0 else W(20.5, 23.5)); y = -P / 2 + (i % 15 + .5 + W(-.3, .3)) * P / (15 if sd > 0 else 7) if sd > 0 else -P / 2 + (i - 14.5) * P / 7
        k = W(.85, 1.35); me, H = tree(rnd.choice([0, 0, 1, 1, 2, 3])); z = h(x, y) - .1; a = W(0, 6)
        PROPS.append(link('laub', me, None, (x, y, z), (0, 0, a), (k,) * 3))
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=.3, radius2=.14, depth=3.2); o = bpy.context.object; o.data.materials.append(bark); o.location = (x, y, z + 1.5 * k); o.scale = (k,) * 3; PROPS.append(o)
    rock = nmat('fels', [0x7d7480, 0xa79ca0, 0xc6bab3], 1.2, .6, .85, .15, second=(0x7f8f3c, .5))
    for i in range(26):
        sd = rnd.choice((-1, 1)); x = sd * W(7.9, 13 if sd < 0 else 21); y = W(-P / 2 + 1, P / 2 - 1); r = W(.3, .95); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for v in bm.verts: v.co *= W(.8, 1.12); v.co.z *= .75
        bmesh.ops.dissolve_limit(bm, angle_limit=.35, verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('fels'); bm.to_mesh(me); bm.free(); PROPS.append(link('fels', me, rock, (x, y, max(h(x, y), -3.1) + r * .1)))
    for (x, y, f, k, r) in [(15.5, -9, 'building_home_A_red.gltf', 4.2, 2.6), (17.5, 6, 'building_windmill_red.gltf', 4.4, 2.3), (13.2, 13.6, 'building_home_B_red.gltf', 4, 1.9)]: kit(f, (x, y, h(x, y) - .1), k, r)
    for (x, y, f, k, r) in [(10.4, -3, 'fence_wood_straight.gltf', 3.2, .2), (10.6, 3.2, 'fence_wood_straight.gltf', 3.2, -.1), (9.3, 9, 'pumpkin_orange.gltf', 1.1, 0), (8.6, 9.8, 'pumpkin_orange_small.gltf', 1.2, 1), (9.6, -12, 'pumpkin_yellow.gltf', 1.1, 2), (9.8, -6.5, 'wheelbarrow.gltf', 3, 1)]:
        try: kit(f, (x, y, h(x, y)), k, r)
        except AssertionError as e: print('fehlt', e)
    for sd in (-1, 1):
        for y in (-P / 4 - 4.5, P / 4 - 4.5) if sd < 0 else (-4.5, P / 2 - 4.5): kit('post_lantern.gltf', (sd * 5.95, y, .9), 1.05, math.pi / 2 * (1 if sd < 0 else -1))
def ground():
    for sd in (-1, 1):
        o = link('gel', terrain(sd, .5), grass if sd > 0 else None); GROUND.append(o)
        if PLACE != 'damm': o.data.materials.clear(); o.data.materials.append(grass)
        elif sd < 0:
            o.data.materials.append(grass); o.data.materials.append(shore)
            for p in o.data.polygons: p.material_index = 1 if -3.6 < p.center.z < -2.62 and p.center.x < -7.6 else 0
    if PLACE == 'damm': w = bpy.data.meshes.new('wasser'); w.from_pydata([(-25.4, -P / 2 - 2, -3.0), (-7, -P / 2 - 2, -3.0), (-7, P / 2 + 2, -3.0), (-25.4, P / 2 + 2, -3.0)], [], [(0, 1, 2, 3)]); GROUND.append(link('wasser', w, water_mat()))
    tuft = [mat('h%d' % i, c, .85) for i, c in enumerate([0x3f5542, 0x566a4c, 0x6f7353] if GRAB else [0x35303c, 0x4a5a50, 0x2c2832] if KERK else [0xcfe6f2, 0xeaf6fc, 0x9fc4da] if EIS else [0x7f9436, 0xa3a340, 0xc4a942])]; fl = [mat('b%d' % i, c, .6) for i, c in enumerate([0xffffff, 0xffd84a, 0xe86a7a])]
    ts = []
    for q in range(9):
        t = bpy.data.meshes.new('t'); v = []; f = []
        for k in range(9): a = W(0, 6.3); l = W(.2, .5); dx, dy = math.cos(a), math.sin(a); i0 = len(v); v += [(dy * .04, -dx * .04, 0), (-dy * .04, dx * .04, 0), (dx * l * .7, dy * l * .7, l)]; f.append((i0, i0 + 1, i0 + 2))
        t.from_pydata(v, [], f); t.materials.append(tuft[q % 3]); ts.append(t)
    fm = []
    for m in fl: bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=.09, segments=6); t = bpy.data.meshes.new('fl'); bm.to_mesh(t); bm.free(); t.materials.append(m); fm.append(t)
    for i in range(500 if KERK else 1400 if BURG else 1500 if EIS else 5200):
        x = rnd.choice((-1, 1, 1)) * W(6.6, 25); y = W(-P / 2, P / 2); z = h(x, y)
        if z < -2.75 and x < 0: continue
        me = rnd.choice(ts) if rnd.random() < .93 else rnd.choice(fm); SCAT.append(link('g', me, None, (x, y, z + (.25 if me in fm else 0)), (0, 0, W(0, 6)), (W(.7, 1.4),) * 3))
    if PLACE != 'damm':
        if GRAB: leaves(300, 7.5, 24, h); leaves(300, -7.5, -24, h)
        return
    leaves(1100, 7.5, 24, h); leaves(220, -7.4, -9, h)
    lily = mat('seerose', 0x5d8f3a, .5); lb = mat('sbl', 0xffc4dc, .5)
    for i in range(34):
        x = -W(10.8, 18); y = W(-P / 2 + .5, P / 2 - .5); r = W(.2, .45); bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=r, segments=12); t = bpy.data.meshes.new('l'); bm.to_mesh(t); bm.free(); SCAT.append(link('l', t, lily, (x, y, -2.97)))
        if i % 3 == 0: bpy.ops.mesh.primitive_ico_sphere_add(radius=.13, subdivisions=1, location=(x, y, -2.88)); o = bpy.context.object; o.data.materials.append(lb); SCAT.append(o)
def castle():
    # Torhaus: Mauer mit Bogen, dahinter ein warm beleuchteter Gang, durch den die Armee am Ende läuft
    gm = nmat('tor', [0x6f6d7d, 0x8f8e9c, 0xaeadb6], 1.4, .5, .85, .2, dist=.03); dk = mat('gang', 0x4b4552, .9); red = mat('tuch', 0xc0202c, .8, col2=0x9a1522, noise=.3); R0, HS = 2.5, 3.0
    top = lambda x: HS + math.sqrt(max(0, R0 * R0 - x * x)) if abs(x) < R0 else -.2
    def box(m, loc, sc, rot=(0, 0, 0), bev=.05): PROPS.append(link('b', bevel_box(*sc, bev, 1, .02), m, loc, rot))
    for i in range(46): x = -5.62 + i * .25; b = max(top(x - .125), top(x + .125)) + .05 if abs(x) < R0 + .1 else -.2; box(gm, (x, -.9, (b + 7) / 2), (.26, 2, 7 - b), bev=.001)
    for q in range(12):
        z = .3 + q * .58; x = -5.7 + (q % 2) * .55
        while x < 5.7:
            w = W(.95, 1.35); c = x + w / 2; x += w
            if min(abs(c - w / 2), abs(c + w / 2)) < R0 + .32 and z < top(max(-R0 + .01, min(R0 - .01, c))) + .7 or abs(c) < R0 and z < top(c) + .7: continue
            box(gm, (c, -1.95, z), (w - .05, .3, .54), bev=.06)
    for i in range(15): a = math.pi * (i + .5) / 15; box(gm, (math.cos(a) * 2.88, -2.05, HS + math.sin(a) * 2.88), (.72, .55, .58), (0, -a, 0), .07)
    for sd in (-1, 1):
        for k in range(5): box(gm, (sd * 2.84, -2.05, .3 + k * .6), (.7 if k % 2 else .85, .55, .57), bev=.07)
        box(dk, (sd * (R0 + .15), 3, 2.9), (.3, 7.6, 6), bev=.01); PROPS.append(link('t', bevel_box(1.05, .07, 2.6, .02, 1), red, (sd * 4.35, -2.2, 4.2)))
        box(mat('stange', 0xd8a43a, .4, metal=.6), (sd * 4.35, -2.25, 5.55), (1.35, .12, .12), bev=.03)
    box(dk, (0, 3, 5.7), (5.4, 7.6, .3), bev=.01); box(dk, (0, 6.9, 2.9), (5.4, .3, 6), bev=.01); box(mat('glut', 0xffb45a, .9, 9), (0, 6.6, 2.5), (4.6, .1, 4.6), bev=.01)
    box(gm, (0, -.95, 7.15), (11.6, 2.5, .35), bev=.06)
    for i in range(6): box(gm, (-5 + i * 2, -1.85, 7.8), (1.1, .6, 1.0), bev=.08)
    kit('building_castle_red.gltf', (0, 13.5, .0), 9.5); kit('building_tower_B_red.gltf', (-8.6, -1, -.6), 6.2); kit('building_tower_B_red.gltf', (8.6, -1, -.6), 6.2)
    # Fundamente: die Türme stehen über Ufer und Wasser, darunter gehört Mauerwerk bis unter den Boden (-3 m)
    def base(x, y, r, top, rows, n):
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r - .15, depth=top + 3.8, location=(x, y, (top - 3.8) / 2)); o = bpy.context.object; o.data.materials.append(wallm); PROPS.append(o)
        h = (top + 3.4) / rows
        for q in range(rows):
            for i in range(n):
                a = (i + q % 2 * .5) / n * 2 * math.pi; rr = r + (rows - 1 - q) * .1; PROPS.append(link('quader', bevel_box(2 * math.pi * rr / n * .97, .8, h * .95, .1, 1, .04), wallm, (x + math.cos(a) * (rr - .25), y + math.sin(a) * (rr - .25), top - h * (q + .5) if q else top - h * .5), (0, 0, a + math.pi / 2)))
    for sd in (-1, 1): base(sd * 8.6, -1.2, 4.1, -.55, 3, 15)
    for i in range(3):
        for sd in (-1, 1): base(sd * (15 + i * 6), 5 + i * 2, 3.7, -2.4, 1, 14)
    for i in range(3):
        for sd in (-1, 1): kit('building_tower_A_red.gltf', (sd * (15 + i * 6), 5 + i * 2, -2.5), 5.5)
def door():  # ein Torflügel, Drehpunkt links unten bei x = 0. Der zweite ist derselbe gespiegelt
    w = nmat('bohle', [0x5a3620, 0x82532e, 0xa87343], 2.2, .6, .8, .25); ir = mat('eisen', 0x4a4658, .4, metal=.6, col2=0x77728a, noise=.2)
    for i in range(6): x = .21 + i * .415; t = 3 + math.sqrt(max(0, 2.45 ** 2 - (2.5 - x) ** 2)); PROPS.append(link('b', bevel_box(.4, .22, t, .04, 1, .01), w, (x, 0, t / 2)))
    for z in (.8, 2.2, 3.5): PROPS.append(link('e', bevel_box(2.2, .34, .22, .04, 1), ir, (1.15, 0, z)))
    for z in (.8, 2.2, 3.5):
        for x in (.4, 1.2, 2): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.1, location=(x, -.18, z)); bpy.context.object.data.materials.append(ir); PROPS.append(bpy.context.object)
    bpy.ops.mesh.primitive_torus_add(major_radius=.22, minor_radius=.05, major_segments=12, minor_segments=5, location=(2.1, -.22, 1.7), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(ir); PROPS.append(bpy.context.object)
if JOB == 'castle': castle()
elif JOB == 'door': door()
else: walls(); props()
if JOB not in ('road', 'castle', 'door'): ground()
# Nachbarstücke nur als Schattenwerfer
ghosts = []
if JOB in ('road', 'ground'):
    bpy.context.view_layer.update()
    for o in WALLS + PROPS:
        o.visible_camera = False
        for d in (-P, P):
            if abs(o.matrix_world.translation.y + d) < P / 2 + 7: g = o.copy(); COL.objects.link(g); g.parent = None; g.matrix_world = Matrix.Translation((0, d, 0)) @ o.matrix_world; ghosts.append(g)
bpy.context.view_layer.update()
def topdown(x, w, name, pw, ph):
    c = camera(90, w, pw, ph, (x, 0, 0)); c.rotation_euler = (0, 0, 0); c.location = (x, 0, 40); c.data.sensor_fit = 'HORIZONTAL'; c.data.ortho_scale = w; s.render.film_transparent = False; render(OUT + name)
if JOB == 'road': topdown(0, 11.4, f'road{SUF}.png', 1024, round(1024 * P / 11.4))
elif JOB == 'ground': topdown(0, 50, f'ground{SUF}.png', 2048, round(2048 * P / 50))
elif JOB == 'preview':
    c = camera(45, 20, 620, 1300); c.data.type = 'PERSP'; c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(55); c.location = (0, -14, 15 * 1.3); c.rotation_euler = (Vector((0, 5.5, 0)) - Vector((0, -13, 19.5))).to_track_quat('-Z', 'Y').to_euler(); render(OUT + f'preview{SUF}.png')
elif JOB in ('props', 'castle', 'door'):
    for o in SCAT: o.hide_render = False
    dg = bpy.context.evaluated_depsgraph_get(); bpy.ops.object.select_all(action='DESELECT'); L = WALLS + PROPS
    L = [o for o in L if JOB in ('castle', 'door') or abs(o.matrix_world.translation.y) <= P / 2 + .01]
    print('Dreiecke', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in L))
    for o in L:
        if o.data.users > 1: o.data = o.data.copy()
        o.select_set(True)
        while o.data.uv_layers: # Texturen der Bausätze brauchen ihre alten Koordinaten
            break
    for o in L:
        if o.data.uv_layers: o.data.uv_layers[0].name = 'alt'
        else: o.data.uv_layers.new(name='alt')
        u = o.data.uv_layers.new(name='bake'); 
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.join(); o = bpy.context.object
    for m in {x.material for x in o.material_slots if x.material}:
        n = m.node_tree
        for t in [x for x in n.nodes if x.type == 'TEX_IMAGE' and not x.inputs['Vector'].links]: uv = n.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'alt'; n.links.new(uv.outputs[0], t.inputs['Vector'])
    o.data.uv_layers.active = o.data.uv_layers['bake']; o.data.uv_layers['bake'].active_render = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.0018, area_weight=0); bpy.ops.uv.pack_islands(margin=.0018, rotate=True) ; bpy.ops.object.mode_set(mode='OBJECT')
    Z = 2048 if JOB == 'props' else 256 if JOB == 'door' else 1024; im = bpy.data.images.new('bake', Z, Z, float_buffer=True)
    for m in {x.material for x in o.material_slots if x.material}: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; t.select = True
    s.cycles.samples = 24; s.render.bake.margin = 6; bpy.ops.object.bake(type='COMBINED'); s.render.image_settings.color_mode = 'RGB'; im.save_render(OUT + JOB + SUF + '.png', scene=s)
    me = o.data; me.calc_loop_triangles(); import json; uv = me.uv_layers['bake'].data; key = {}; V = []; I = []; mw = o.matrix_world
    for t in me.loop_triangles:
        for li, vi in zip(t.loops, t.vertices):
            c = mw @ me.vertices[vi].co; q = (round(c.x, 3), round(c.z, 3), round(-c.y, 3), round(uv[li].uv[0], 4), round(uv[li].uv[1], 4))
            if q not in key: key[q] = len(V); V.append(q)
            I.append(key[q])
    json.dump({'v': V, 'i': I}, open(OUT + JOB + SUF + '.json', 'w')); print('Punkte', len(V), 'Dreiecke', len(I) // 3)
if JOB in ('ground',):
    import json; r = {}
    for sd in (-1, 1): me = terrain(sd, 2); me.calc_loop_triangles(); r[str(sd)] = {'v': [[round(max(c, -3.0) if k == 2 else c, 2) for k, c in enumerate(v.co)] for v in me.vertices], 'i': [i for t in me.loop_triangles for i in t.vertices]}
    json.dump(r, open(OUT + f'ground{SUF}.json', 'w'))

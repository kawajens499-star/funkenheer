# Packt alle Einzelbilder in Texturatlanten (WebP) + Tabelle. Aufruf: python pack.py OUT ZIEL
import sys, os, glob, json, re; from PIL import Image, ImageEnhance; import numpy as np
OUT, DST = sys.argv[1] + '/', sys.argv[2] + '/'; os.makedirs(DST, exist_ok=True)
PPU = {'unit': 78, 'captain': 99, 'g0': 52, 'g1': 52, 'g2': 52, 'brute': 88 * .84, 'sword': 78, 'knight': 78, 'mage': 78, 'shield': 52, 'runner': 52, 'shaman': 52, 'king': 110 * .8, 'spear': 52, 'giant': 130, 'meister': 96, 'graeber': 96, 'kerker': 96, 'port': 73}; ITEM = {'barrel': 90, 'bomb': 90, 'bow': 256 / 3, 'post': 256 / 4.4, 'fort': 64, 'fence': 400 / 5.6, 'saw': 90, 'grate': 80, 'rock': 260 / 3.8, 'log': 380 / 5.4, 'stamm': 300 / 4.2, 'mauer': 300 / 4.2, 'sicher': 260 / 3.2, 'gefahr': 260 / 3.2, 'eis': 460 / 6.4, 'ramme': 460 / 6.6, 'kaefig': 300 / 3.8, 'ziel': 720 / 11.6, 'bier': 380 / 4.6, 'kessel': 90, 'horn': 90, 'gitter': 360 / 4.2, 'axt': 520 / 9.6, 'platte': 300 / 4.1, 'bruecke': 380 / 5.4, 'balliste': 400 / 4.6, 'bolzen': 300 / 4.6, 'reiter': 480 / 7.2, 'zacke': 300 / 4.2, 'eisenkugel': 240 / 3.6}
def grade(im, sat=1.22, con=1.1):
    r, g, b, a = im.split(); c = Image.merge('RGB', (r, g, b)); c = ImageEnhance.Contrast(ImageEnhance.Color(c).enhance(sat)).enhance(con); return Image.merge('RGBA', (*c.split(), a))
TEAM = ('unit', 'sword', 'knight', 'mage', 'captain', 'giant'); FOE = ('g0', 'g1', 'g2', 'brute', 'shield', 'runner', 'shaman', 'king', 'spear', 'meister', 'graeber', 'kerker')
def bleed(im):  # Farbe unter die durchsichtigen Ränder ziehen, sonst dunkle Säume
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; c = a[..., :3] * al; w = al.copy()
    for _ in range(3): c = sum(np.roll(c, s, ax) for s in (-1, 1) for ax in (0, 1)) + c; w = sum(np.roll(w, s, ax) for s in (-1, 1) for ax in (0, 1)) + w
    m = (al < .02) & (w > 0); a[..., :3] = np.where(m, c / np.maximum(w, 1e-4), a[..., :3]); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def pack(items, W, H, name, pad=3, q=86):
    S = Image.new('RGBA', (W, 16384)); x = y = row = 0; T = {}
    for key, i, im, ppu in sorted(items, key=lambda t: -t[2].getbbox()[3] + t[2].getbbox()[1]):
        b = im.getbbox(); c = im.crop((b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad)); w, h = c.size
        if x + w > W: x = 0; y += row; row = 0
        S.paste(bleed(c), (x, y)); T.setdefault(key, {})[i] = [x, y, w, h, round((b[0] - pad + w / 2 - im.width / 2) / ppu, 3), round(-(b[1] - pad + h / 2 - im.height / 2) / ppu, 3), round(w / ppu, 3), round(h / ppu, 3)]; x += w; row = max(row, h)
    H = -(-(y + row) // 64) * 64; assert H <= 8192, f'{name}: {H} Pixel hoch, das schaffen manche Handys nicht'; S = S.crop((0, 0, W, H)); print(name, W, H); S.save(DST + name + '.webp', quality=q, method=6, alpha_quality=92, exact=True); return {k: [v[i] for i in sorted(v)] for k, v in T.items()}, [W, H]
L = []
for f in sorted(glob.glob(OUT + 'fig/*.png')):
    n, i = re.match(r'(.*)-(\d+)\.png', os.path.basename(f)).groups(); j, r = n.split('-')
    if j == 'g2' and 'die' in r: pass
    im = grade(Image.open(f).convert('RGBA'), 1.3, 1.16)
    if j in TEAM + FOE and 'die' not in r:  # unten dunkler: Figuren verschatten sich gegenseitig
        A = np.asarray(im).astype(np.float32).copy(); b = im.getbbox(); y = np.clip((np.arange(im.height) - b[1]) / (b[3] - b[1]), 0, 1); A[..., :3] *= (1.0 - .38 * np.clip((y - .38) / .62, 0, 1) ** 1.1)[:, None, None]
        if j == 'unit': A[..., :3] *= (.88, .94, .97)
        im = Image.fromarray(A.clip(0, 255).astype(np.uint8))
    if j in ('brute', 'king'): im = im.resize((round(im.width * (.84 if j == 'brute' else .8)),) * 2, Image.LANCZOS)
    if j == 'captain' and 'die' not in r and r != 'run' and int(i) % 2: continue
    L.append((n if j != 'item' else r, int(i), im, PPU.get(j) or ITEM.get(r, 96 / 1.3)))
T, TS = pack(L, 4096, 0, 'fig')
F = [(os.path.basename(f).split('-')[0], int(f[-6:-4]), Image.open(f).convert('RGBA')) for f in sorted(glob.glob(OUT + 'fire/*.png'))]
F = [(k, i, im, im.width / 1.5) if k.startswith('kugel') else (k, i, im, im.width / 3.5) if k.startswith('knall') else (k, i, im.resize((170, 170), Image.LANCZOS), 170 / 5.6) for k, i, im in F if im.getbbox()]
E, ES = pack(F, 2048, 0, 'fx', q=80)
for k in E:
    if k.startswith('kugel'): E[k] = [[*f[:5], round(f[5] - .94, 3), *f[6:]] for f in E[k]]  # Drehpunkt in den Kopf der Kugel
json.dump({'fig': T, 'fx': E, 'figSize': TS, 'fxSize': ES}, open(DST + 'atlas.json', 'w'))
for n, sz, q in [('road', (1024, 3072), 80), ('ground', (2048, 1472), 76), ('props', (2048, 2048), 82), ('bossTex', (1024, 1024), 84), ('castle', (1024, 1024), 82), ('door', (256, 256), 84)] + [(k + '-' + p, z, q) for p in ('dorf', 'friedhof', 'mine', 'verlies', 'burg') for k, z, q in (('road', (1024, 3072), 76), ('ground', (2048, 1472), 72), ('props', (1536, 1536), 80))]:
    if os.path.exists(OUT + n + '.png'): im = Image.open(OUT + n + '.png').convert('RGB').resize(sz, Image.LANCZOS); 
    else: continue
    if n.startswith('road'):  # Straße ruhiger und dunkler, damit Truppen und Gegner darauf hervortreten
        from PIL import ImageFilter; im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2)); h, f, c = (1.12, 1.02, .9) if n == 'road-dorf' else (.93, .86, .93); im = ImageEnhance.Contrast(ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(h)).enhance(f)).enhance(c)
    else: im = ImageEnhance.Contrast(ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.1)).enhance(1.18)).enhance(1.04)
    im.save(DST + n + '.webp', quality=q, method=6)
for n in ('damm', 'dorf', 'friedhof', 'mine', 'verlies', 'burg', 'wolken'):  # Horizontstreifen, durchsichtig
    if os.path.exists(OUT + f'horizont-{n}.png'): im = Image.open(OUT + f'horizont-{n}.png').convert('RGBA'); grade(bleed(im), 1.1, 1.02).save(DST + f'horizont-{n}.webp', quality=78, method=6, alpha_quality=85, exact=True)
import base64
def mesh(d):  # kompakt: Int16-Koordinaten in Millimetern/500 + UV
    V = np.array(d['v'], np.float32); s = float(np.abs(V[:, :3]).max()); p = np.round(V[:, :3] / s * 32767).astype('<i2'); u = np.round(V[:, 3:5] * 65535).clip(0, 65535).astype('<u2'); I = np.array(d['i'], '<u4' if len(V) > 65535 else '<u2')
    b = lambda a: base64.b64encode(a.tobytes()).decode(); return {'s': s, 'p': b(p), 'u': b(u), 'i': b(I), 'n': len(V), 'w': len(V) > 65535}
G = {}
if os.path.exists(OUT + 'boss.json'): D = json.load(open(OUT + 'boss.json')); G['boss'] = {k: {**mesh(v), 'o': v['p']} for k, v in D.items()}
for k in ('props', 'castle', 'door', 'props-dorf', 'props-friedhof', 'props-mine', 'props-verlies', 'props-burg'):
    if os.path.exists(OUT + k + '.json'): G[k] = mesh(json.load(open(OUT + k + '.json')))
for gk in ('ground', 'ground-dorf', 'ground-friedhof', 'ground-mine', 'ground-verlies', 'ground-burg'):
    if not os.path.exists(OUT + gk + '.json'): continue
    D = json.load(open(OUT + gk + '.json')); V = []; I = []
    for k in D: o = len(V); V += [[x, z, -y, x / 50 + .5, y / 36 + .5] for x, y, z in D[k]['v']]; I += [i + o for i in D[k]['i']]
    G[gk] = mesh({'v': V, 'i': I})
json.dump(G, open(DST + 'geo.json', 'w')); os.system(f'ls -la {DST}')

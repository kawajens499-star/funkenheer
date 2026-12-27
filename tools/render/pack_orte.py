# Packt die Gegner je Ort (orte.py) in eigene Atlanten: gegner-<ort>.webp + gegner.json. Aufruf: python pack_orte.py OUT ZIEL
import sys, os, glob, json, re; from PIL import Image; import numpy as np
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py')).read(); exec(src[:src.index('L = []\n')])  # dieselben Helfer wie im Hauptatlas
A = {}
for ort in ('damm', 'dorf', 'friedhof', 'mine', 'verlies', 'burg'):
    L = []
    for f in sorted(glob.glob(OUT + f'fig/{ort}_*.png')):
        n, i = re.match(r'(.*)-(\d+)\.png', os.path.basename(f)).groups(); j, r = n[len(ort) + 1:].split('-'); im = grade(Image.open(f).convert('RGBA'), 1.3, 1.16)
        if r not in ('die', 'auf'):  # unten dunkler: Figuren verschatten sich gegenseitig
            Q = np.asarray(im).astype(np.float32).copy(); b = im.getbbox(); y = np.clip((np.arange(im.height) - b[1]) / (b[3] - b[1]), 0, 1); Q[..., :3] *= (1.0 - .38 * np.clip((y - .38) / .62, 0, 1) ** 1.1)[:, None, None]; im = Image.fromarray(Q.clip(0, 255).astype(np.uint8))
        L.append((f'{j}-{r}', int(i), im, {'brute': 74, 'x': 66, 'o': 66}.get(j, 52)))
    if ort == 'burg':  # Gäste: die besonderen Gegner der anderen Orte für die letzten Level, etwas kleiner und ohne Schlagbild
        for o in ('damm', 'dorf', 'friedhof', 'mine', 'verlies'):
            for f in sorted(glob.glob(OUT + f'fig/{o}_x-*.png')):
                n, i = re.match(r'(.*)-(\d+)\.png', os.path.basename(f)).groups(); r = n.split('-')[1]
                if r in ('run', 'die', 'auf'): L.append((f'x_{o}-{r}', int(i), grade(Image.open(f).convert('RGBA'), 1.3, 1.16), 52))
        for f in sorted(glob.glob(OUT + 'fig/dorf_o-*.png')):
            n, i = re.match(r'(.*)-(\d+)\.png', os.path.basename(f)).groups(); L.append(('o_dorf-' + n.split('-')[1], int(i), grade(Image.open(f).convert('RGBA'), 1.3, 1.16), 52))
    if L: T, sz = pack(L, 2048, 0, f'gegner-{ort}', q=72); A[ort] = {'size': sz, 'bilder': T}
json.dump(A, open(DST + 'gegner.json', 'w'), separators=(',', ':'))

# Farbmischung der Magierkugeln und ihrer Einschläge: Truppenblau und Glutgold statt Reinfarben, kein weiß ausgebrannter Kern, weicher Rand.
# Einmal nach pack.py auf das frische fx.webp anwenden:  mischen.py QUELLE.webp ZIEL.webp
import sys, json, os; import numpy as np; from PIL import Image
from scipy.ndimage import gaussian_filter
Q, Z = sys.argv[1:3]; A = json.load(open(os.path.join(os.path.dirname(__file__), '../../src/gfx/atlas.json')))['fx']
im = np.asarray(Image.open(Q).convert('RGBA')).astype(np.float32) / 255; out = im.copy()
h = lambda c: np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], np.float32) / 255
ST = np.array([0, .3, .62, 1]); RAMPE = {'b': [h(0x1b5f8a), h(0x2f93c4), h(0x6ccbe8), h(0xd3f0f2)], 'g': [h(0x8a3a1c), h(0xcf6a2a), h(0xf2a850), h(0xfde6b4)]}
for name in ('kugelb', 'kugelg', 'knallb', 'knallg'):
    R = np.stack(RAMPE[name[-1]])
    for x, y, w, hh, *_ in A[name]:
        c = im[y:y + hh, x:x + w]; a = c[..., 3:]; L = c[..., :3] @ np.array([.3, .5, .2], np.float32); L = np.clip(L, 0, 1) ** 1.12
        neu = np.stack([np.interp(L, ST, R[:, k]) for k in range(3)], -1); rgb = neu * .82 + c[..., :3] * .18
        sig = 1.7 if name.startswith('knall') else 1.2; al = gaussian_filter(a[..., 0], sig, mode='constant'); p = np.stack([gaussian_filter(rgb[..., k] * a[..., 0], sig, mode='constant') for k in range(3)], -1)
        out[y:y + hh, x:x + w, :3] = np.where(al[..., None] > .003, p / np.maximum(al[..., None], .003), rgb); out[y:y + hh, x:x + w, 3] = np.clip(al, 0, 1) ** 1.12 * .94
Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(Z, quality=86, method=6, alpha_quality=92, exact=True)

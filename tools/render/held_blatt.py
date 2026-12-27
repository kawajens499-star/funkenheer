# OUT/held/NAME-NN.png (aus held_anim.py) → src/gfx/held-NAME.webp als Bilderbogen, src/gfx/held.json mit den Lagen, dazu das Standbild aus ruhe-00
import sys, os, glob, json; import numpy as np; from PIL import Image, ImageEnhance, ImageFilter
D, Z, P = os.environ['OUT'] + 'held/', sys.argv[1] + '/', 40; fein = lambda im: ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.12)).enhance(1.05)
r = Image.open(D + 'ruhe-00.png').convert('RGBA'); x0, y0, x1, y1 = r.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); W, H = x1 - x0, y1 - y0
def lade(f): im = Image.open(f).convert('RGBA'); q = Image.new('RGBA', (W + 2 * P, H + 2 * P)); q.paste(im, (P - x0, P - y0)); return q
R = lade(D + 'ruhe-00.png'); still = fein(R.crop((P, P, P + W, P + H))); still.save(Z + 'port-held.webp', quality=88, method=6)
k = 560; b = still.copy(); b.thumbnail((k, k - 20), Image.LANCZOS); q = Image.new('RGBA', (k, k)); q.paste(b, ((k - b.width) // 2, k - b.height)); q.save(Z + 'port-camp.webp', quality=86, method=6)
A = np.asarray(R).astype(int); J = {'b': W, 'h': H, 'p': P, 'a': {}}
def vor(a): return a[..., :3] * (a[..., 3:] / 255), a[..., 3]
for n in ('blinzeln', 'zwinkern', 'beissen', 'topf', 'bauch'):
    F = [lade(f) for f in sorted(glob.glob(f'{D}{n}-*.png'))]; M = []
    for im in F: # nur was sich wirklich bewegt; Rauschen der Berechnung bleibt draußen
        a = np.asarray(im).astype(int); (c, u), (d, v) = vor(a), vor(A); g = (np.abs(c - d).max(-1) > 9) | (np.abs(u - v) > 14); m = Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(17)); M.append(m)
    al = np.max([np.asarray(m) for m in M], 0); ys, xs = np.where(al > 0); box = (max(0, xs.min() - 6), max(0, ys.min() - 6), min(W + 2 * P, xs.max() + 7), min(H + 2 * P, ys.max() + 7)); w, h = box[2] - box[0], box[3] - box[1]; sp = min(6, max(1, 3600 // w)); bo = Image.new('RGBA', (w * sp, h * -(-len(F) // sp)))
    for i, (im, m) in enumerate(zip(F, M)): z = Image.composite(im, R, m.filter(ImageFilter.GaussianBlur(4))); bo.paste(fein(z).crop(box), (i % sp * w, i // sp * h))
    bo.save(Z + f'held-{n}.webp', quality=74, alpha_quality=85, method=6); J['a'][n] = {'x': int(box[0]), 'y': int(box[1]), 'b': int(w), 'h': int(h), 'n': len(F), 'sp': int(sp)}; print(n, J['a'][n], bo.size, os.path.getsize(Z + f'held-{n}.webp') // 1024, 'KB')
json.dump(J, open(Z + 'held.json', 'w'))

# Magie als Bildfolgen: Feuerball mit Schweif (kugel) und Einschlag (knall), je blau (Magie) und gold (Feuerwaffen). python magie.py ZIEL
import sys, os, numpy as np; from PIL import Image
OUT = sys.argv[1] + '/fire/'; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(3)
def noise(x, y, z, seed):  # glattes Rauschen, z läuft im Kreis (8 Stufen), damit sich die Kugel nahtlos wiederholt
    G = np.random.default_rng(seed).random((8, 64, 64)); xi, yi, zi = np.floor(x).astype(int), np.floor(y).astype(int), int(np.floor(z)); f = lambda t: t * t * (3 - 2 * t); u, v, w = f(x - xi), f(y - yi), f(z - zi)
    g = lambda a, b, c: G[(zi + c) % 8, (yi + b) % 64, (xi + a) % 64]; L = lambda a, b, t: a + (b - a) * t
    return L(L(L(g(0, 0, 0), g(1, 0, 0), u), L(g(0, 1, 0), g(1, 1, 0), u), v), L(L(g(0, 0, 1), g(1, 0, 1), u), L(g(0, 1, 1), g(1, 1, 1), u), v), w)
def fbm(x, y, z, s): return sum(noise(x * 2 ** o, y * 2 ** o, z, s + o) * .5 ** (o + 1) for o in range(4)) / .9375
RAMP = {'b': [(0, (8, 12, 96)), (.22, (22, 66, 236)), (.5, (36, 150, 255)), (.78, (140, 230, 255)), (1, (240, 253, 255))], 'g': [(0, (110, 10, 6)), (.22, (222, 48, 8)), (.5, (255, 126, 20)), (.78, (255, 216, 96)), (1, (255, 252, 226))]}
def out(h, name, a):
    h = h.clip(0, 1)
    for k, R in RAMP.items(): xs = [r[0] for r in R]; c = np.stack([np.interp(h, xs, [r[1][i] for r in R]) for i in range(3)] + [a.clip(0, 1) * 255], -1); Image.fromarray(c.astype(np.uint8)).resize((c.shape[1] // 2, c.shape[0] // 2), Image.LANCZOS).save(OUT + name.replace('?', k))
W, H, N = 256, 512, 16; Y, X = np.mgrid[0:H, 0:W]; X = (X + .5) / W * 2 - 1; Y = (Y + .5) / W * 2 - .75  # Kopf bei 0, Schweif nach unten
for i in range(N):
    p = i / N * 8; sc = i / N * 8  # Rauschen wandert nach unten
    wx = (fbm(X * 1.6 + 9, Y * 1.6 - sc, p, 20) - .5) * (.25 + .5 * Y.clip(0, 3)); x = X + wx; r = np.hypot(x, np.minimum(Y, 0)); breit = .46 * (1 - (Y.clip(0, 9) / 2.75)).clip(0, 1) ** .8
    d = 1 - r / np.maximum(breit, 1e-3); n = fbm(x * 3.4 + 5, Y * 2.2 - sc * 2, p, 40); er = .25 + .85 * (Y.clip(0, 3) / 2.4); h = d * .66 + .36 - n * er * 1.25 - .1 * Y.clip(0, 9)
    kern = np.exp(-(np.hypot(X, Y) / .17) ** 2); wirbel = np.exp(-((np.hypot(X, Y) - .33) / .05) ** 2) * (.5 + .5 * np.sin(np.arctan2(Y, X) * 3 + i / N * 2 * np.pi)); h = np.maximum(h, 0) + kern * .42 + wirbel * .3
    schein = np.exp(-(np.hypot(X, Y.clip(-9, 0) + Y.clip(0, 9) * .45) / .5) ** 2) * .35 * (1 - np.abs(X)).clip(0, 1); out(h, f'kugel?-{i:02d}.png', np.maximum((h * 3.2), schein))
W = 420; Y, X = np.mgrid[0:W, 0:W]; X = (X + .5) / W * 2 - 1; Y = (Y + .5) / W * 2 - 1; R, A = np.hypot(X, Y), np.arctan2(Y, X)
for i in range(14):
    t = i / 13; e = 1 - (1 - t) ** 2.6; rad = .16 + .72 * e; dreh = A + R * 2.2 - t * 1.4; n = fbm(np.cos(dreh) * 2.4 * (1 + R) + 7, np.sin(dreh) * 2.4 * (1 + R) + 7 - t * 2, t * 5, 60); z = np.abs(np.sin(A * 4.5 + n * 5)) ** 6
    ring = 1 - np.abs(R - rad * .78) / (.3 * (1 - t * .62)); fuell = (1 - R / rad).clip(0, 1) * max(0, 1 - t * 2.2) * 1.7; h = ring.clip(0, 1) * (1.25 - .75 * t) + fuell - n * (.5 + .72 * t) + z * .35 * (1 - t) * (R < rad * 1.12)
    h *= (R < .985); out(h * 1.15, f'knall?-{i:02d}.png', h * 3 * (1 - t ** 3))

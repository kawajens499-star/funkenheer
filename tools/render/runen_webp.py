# Lichtschein um die glühenden Teile legen und als src/gfx/rune-NAME.webp speichern.   runen_webp.py OUT/rune ZIEL
import sys, glob, os
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
for f in glob.glob(sys.argv[1] + '/*.png'):
    if f.endswith('-g.png'): continue
    im = Image.open(f).convert('RGBA'); r, g, b, a = im.split(); k = im.width / 256
    gl = Image.open(f[:-4] + '-g.png').convert('RGBA'); q = gl.split(); m = ImageChops.multiply(ImageChops.lighter(ImageChops.lighter(q[0], q[1]), q[2]).point(lambda v: min(255, v * 2)), q[3])
    n = os.path.basename(f)[:-4]; C = {'weit': (200, 240, 74), 'dick': (205, 220, 245), 'geld': (47, 224, 180), 'trotz': (255, 120, 140), 'herz': (61, 255, 110), 'zugabe': (255, 176, 30), 'kette': (255, 106, 20), 'schild': (92, 224, 255), 'donner': (110, 125, 255), 'ruf': (255, 51, 64), 'glut': (255, 90, 8), 'rausch': (255, 63, 192)}[n]
    out = Image.new('RGBA', im.size)
    for rad, st in ((16 * k, 1.5), (6 * k, 1.0)): h = Image.new('RGBA', im.size, C + (0,)); h.putalpha(m.filter(ImageFilter.GaussianBlur(rad)).point(lambda v: min(200, int(v * st)))); out = Image.alpha_composite(out, h)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.25)).enhance(1.12); im.putalpha(a); out = Image.alpha_composite(out, im)
    h = Image.new('RGBA', im.size, C + (0,)); h.putalpha(ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(4 * k)).point(lambda v: int(v * .38)), a)); out = Image.alpha_composite(out, h)
    out.save(f'{sys.argv[2]}/rune-{n}.webp', quality=86, method=6)

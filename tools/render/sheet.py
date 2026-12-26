# Übersicht: python sheet.py AUSGABE Dateien...
import sys; from PIL import Image
f = sys.argv[2:]; n = min(12, len(f)); W = 190; S = Image.new('RGB', (n * W, -(-len(f) // n) * W), (165, 155, 150))
for i, p in enumerate(f):
    im = Image.open(p).convert('RGBA'); b = im.getbbox()
    if b: im = im.crop(b); im.thumbnail((W - 6, W - 6)); S.paste(im, (i % n * W + 3, i // n * W + 3), im)
S.save(sys.argv[1])

# held.png → src/gfx/port-held.webp (Startbild) und port-camp.webp (Karten, Truppenseite)
import sys, os; from PIL import Image, ImageEnhance
im = Image.open(os.environ['OUT'] + 'held/held.png').convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 12 else 0); im = im.crop(a.getbbox()); im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.12)).enhance(1.05)
im.save(sys.argv[1] + '/port-held.webp', quality=88, method=6)
k = 560; b = im.copy(); b.thumbnail((k, k - 20), Image.LANCZOS); q = Image.new('RGBA', (k, k)); q.paste(b, ((k - b.width) // 2, k - b.height)); q.save(sys.argv[1] + '/port-camp.webp', quality=86, method=6); print(im.size)

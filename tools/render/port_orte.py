# Bilder der besonderen Gegner für die Seite „Neuer Gegner“. Aufruf: python port_orte.py OUT ZIEL
import sys, glob, re, os; from PIL import Image, ImageEnhance
for f in sorted(glob.glob(sys.argv[1] + '/fig/port-*_x-00.png')):
    ort = re.search(r'port-(\w+)_x', f)[1]; im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((520, 520), Image.LANCZOS); a = im.getchannel('A'); im = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.25)).enhance(1.1); im.putalpha(a)
    q = Image.new('RGBA', (560, 560)); q.paste(im, ((560 - im.width) // 2, 550 - im.height)); q.save(f'{sys.argv[2]}/port-bes-{ort}.webp', quality=84, method=6)

# App-Symbol aus OUT/held/symbol.png: Strahlen im Hintergrund, Herbert davor → android/res, tools/netz
import os, sys, math; from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
N = 1024; W = sys.argv[1]; b = Image.new('RGB', (N, N), (23, 96, 118)); d = ImageDraw.Draw(b)
for i in range(12): a = i * math.pi / 6 + .13; d.polygon([(512, 600), (512 + 1500 * math.cos(a), 600 + 1500 * math.sin(a)), (512 + 1500 * math.cos(a + .26), 600 + 1500 * math.sin(a + .26))], fill=(36, 134, 158))
g = Image.new('L', (N, N), 0); ImageDraw.Draw(g).ellipse((110, 120, 914, 924), fill=190); b.paste((255, 196, 70), mask=g.filter(ImageFilter.GaussianBlur(120)))
h = Image.open(os.environ['OUT'] + 'held/symbol.png').convert('RGBA'); h = ImageEnhance.Contrast(ImageEnhance.Color(h).enhance(1.15)).enhance(1.05); q = Image.new('RGBA', (N, N)); q.paste(h, (0, 0)); s = Image.new('RGBA', (N, N)); s.paste((6, 24, 34, 150), (0, 16), h.getchannel('A')); b.paste(s.filter(ImageFilter.GaussianBlur(18)), (0, 0), s.filter(ImageFilter.GaussianBlur(18))); b.paste(q, (0, 0), q)
b.resize((288, 288), Image.LANCZOS).save(W + '/android/res/mipmap-xxhdpi/icon.png', optimize=True)
for n in (180, 512): b.resize((n, n), Image.LANCZOS).quantize(220).save(f'{W}/tools/netz/icon-{n}.png', optimize=True)

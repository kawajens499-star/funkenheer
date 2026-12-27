"""Schichtet die Spielklänge aus echten Aufnahmen (FilmCow Recorded SFX, frei für private und kommerzielle Nutzung).
Stimmen und Rufe: CC0-Aufnahmen von OpenGameArt (siehe QUELLEN.md).
python3 tools/klangbank.py ORDNER_MIT_FILMCOW ORDNER_MIT_STIMMEN   → src/sfx/*.mp3

Leitlinien, damit es nach Abenteuer klingt und nicht nach Horror:
- keine Schreie, keine heruntergestimmten Stimmen, nichts Raues (30 bis 150 Hz Flattern wirkt bedrohlich)
- große Schläge kurz und trocken, Bass erst ab etwa 95 Hz
- was oft kommt, ist kurz und schlicht. Aufwärts klingt nach Gewinn, abwärts nach Verlust
- jede Seite hat ihre eigenen Stimmen: Menschen rufen, Gegner quieken"""
import sys, os, glob, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'sfx')
IDX = {os.path.basename(f)[:-4]: f for f in glob.glob(SRC + '/*/*.wav')}
if len(sys.argv) > 2: IDX.update({'~' + os.path.basename(f).rsplit('.', 1)[0]: f for f in glob.glob(sys.argv[2] + '/*.*')})  # ~ = Stimmen
def load(n):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', IDX[n], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
    return x / np.abs(x).max()
def L(n, db=0, at=0, speed=1, lo=None, hi=None, ab=None, dur=None, fade=.03, rev=False, on=True, attack=0):
    """Schicht: db Pegel, at Startzeit, speed Tempo/Tonhöhe, lo/hi Hoch-/Tiefpass, ab/dur Ausschnitt in s, on = Stille vorn weg"""
    x = load(n)
    if ab is not None: x = x[int(ab * SR):]
    if on: x = x[max(0, int(np.argmax(np.abs(x) > .12 * np.abs(x).max())) - 60):]
    if speed != 1: x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x)
    if dur: x = x[:int(dur * SR)]
    if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(3, hi, 'low', fs=SR, output='sos'), x)
    if rev: x = x[::-1]
    f = min(len(x), int(fade * SR)); x = x.copy(); x[-f:] *= np.linspace(1, 0, f)
    if attack: k = min(len(x), int(attack * SR)); x[:k] *= np.linspace(0, 1, k)
    return x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20), int(at * SR)
def mix(name, *layers, drive=1.6, dur=None, peak=.9, lo=55, kb=64):
    y = np.zeros(max(len(x) + o for x, o in layers))
    for x, o in layers: y[o:o + len(x)] += x
    y = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), y); y /= np.abs(y).max(); y = np.tanh(y * drive)  # dichter, auch auf Handylautsprechern
    if dur: y = y[:int(dur * SR)]
    f = min(len(y), int(.04 * SR)); y[-f:] *= np.linspace(1, 0, f); y *= peak / np.abs(y).max()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-map_metadata', '-1', f'{OUT}/{name}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
for f in glob.glob(OUT + '/*.mp3'):
    if not os.path.basename(f).startswith('h-'): os.remove(f)  # h- = Herberts Stimme, siehe stimme.py
# Pfeilsalve: Sehne schnalzt, Luft zischt
for i, (sw, sp, th, tw) in enumerate([(8, 1.7, 7, 5), (8, 1.25, 9, 14), (9, 1.2, 7, 14), (9, 1.6, 9, 5)]):
    mix(f'shot{i}', L(f'swoosh {sw}', 0, .01, sp, lo=110, hi=4500, fade=.12), L(f'punch soft thud {th}', -4, 0, 1.05, fade=.05), L(f'thick paper twanging under tension {tw}', -6, 0, 1.2, dur=.09), drive=1.3, dur=.3)
# Einschlag: kurz und trocken, Holz statt Fleisch
for i, (a, b) in enumerate([(3, 23), (6, 25), (9, 28), (12, 19), (7, 27)]):
    mix(f'hit{i}', L(f'punch soft thud {a}', 0, 0, 1.4), L(f'wood hit {b}', -5, 0, 1.6), dur=.11, drive=1.2, lo=110)
# Gegner fällt: hölzernes Bonk
for i, (a, c) in enumerate([(4, 20), (7, 21), (8, 22), (9, 23)]):
    mix(f'kill{i}', L(f'wood hit {c}', 0, 0, 1.15), L(f'punch soft thud {a}', -3, 0, 1.2), L(f'thick paper twanging under tension {5 + 9 * (i % 2)}', -9, .01, 1.5, dur=.08), dur=.17, drive=1.2, lo=100)
# Gegner quieken beim Umfallen
for i, n in enumerate(['goblin-13', 'goblin-10', 'goblin-2', 'goblin-7', 'cute_07', 'cute_08', 'goblin-1']): mix(f'quiek{i}', L('~' + n, 0, 0, 1.08), dur=.45, drive=1, lo=180)
# Glas klingt: wird im Spiel mit jedem Treffer höher gestimmt
mix('glass0', L('glass ding 8', 0), L('glass ding 6', -5), dur=.4, drive=1.1); mix('glass1', L('glass ding 6', 0), L('glass clink 3', -8), dur=.3, drive=1.1)
# Tor zersplittert
for i, (a, b) in enumerate([(4, 3), (2, 1), (5, 4)]):
    mix(f'shatter{i}', L(f'ceramic statue breaking {a}', 0, 0, 1.15), L(f'glass of beads falling to ground {i + 1}', -7, .03, 1), L(f'glass and junk hit {b}', -3, 0, 1), L('swoosh 3', -7, 0, .8, lo=300), L(f'hammer hits glass {i + 3}', -2, 0, 1), dur=1.0)
mix('gateBad', L('wood hit 17', 0, 0, .95), L('~bung_01', -4, .02, 1), L('wood hit 31', -3, .13, .75), dur=.5, drive=1.2)  # zwei Schläge abwärts: falsches Tor
# Fass
for i, a in enumerate([16, 18, 20, 30]): mix(f'wood{i}', L(f'wood hit {a}', 0, 0, .9), L(f'wood hit {a + 1}', -6, .012, .7), dur=.15)
for i, (a, b) in enumerate([(5, 2), (6, 9), (7, 4)]):
    mix(f'boom{i}', L('wood break 1', 0, 0, 1.15), L(f'punch {b}', -5, 0, .95), L(f'wood hitting ground {i + 2}', -3, .05, 1.2), L('wood drop 1', -7, .1, 1.3), L(f'crate open {i + 2}', -9, .16, 1.2), drive=1.3, dur=.65, lo=95)
# Belohnung fliegt heran / kommt an
mix('fly', L('swoosh 8', 0, 0, .75, lo=200, attack=.1), L('swoosh 9', -3, .28, 1.1, lo=400), L('glass of beads falling to ground 1', -16, 0, .9, rev=True), dur=.75)
mix('land', L('~handleCoins2', 0, 0, 1), L('swoosh 8', -6, 0, 1.6, lo=400), L('wood hit 19', -6, 0, 1.2), dur=.5, drive=1.2)
# Glocke zum Stimmen (Grundton ca. B6), daraus entstehen im Spiel Akkorde und Melodien
mix('bell', L('ding 3', 0, 0, 1), L('glass ding 8', -14, 0, .79), dur=1.3, drive=1, kb=80)
# Sprengfass: satter Knall ohne langes Grollen
for i, (p, b) in enumerate([(5, 2), (10, 4), (2, 1)]):
    mix(f'blast{i}', L(f'punch {p}', 0, 0, .75), L(f'body fall with lots of bass {b}', -3, 0, 1), L('wood break 1', -2, .02, 1), L('swoosh 3', -4, .02, .8, attack=.03), L('land in dirt 1', -7, .12, 1.2), drive=1.5, dur=.8, lo=95)
# Stein bricht, Boden bricht auf, Feuer lodert
mix('crack0', L('ceramic statue breaking 2', 0, 0, .95), L('wood break 1', -4, 0, 1), L('ceramic statue breaking 5', -7, .18, 1.1), drive=1.4, dur=.9, lo=110)
mix('erupt0', L('land in dirt 1', 0, 0, 1), L('wood break 1', -3, .05, 1.1), L('land in dirt 3', -5, .2, 1.2), drive=1.3, dur=.7, lo=110)
mix('ignite0', L('swoosh 3', 0, 0, .8, attack=.04), L('swoosh 8', -3, .08, .9), drive=1.2, dur=.6, lo=150)
# Schwere Schritte und Schläge
for i, (r, p) in enumerate([(9, 5), (22, 2)]):
    mix(f'slam{i}', L(f'punch soft thud {p}', 0, 0, .8), L('wood drop 1', -1, 0, .95), L(f'wood hitting ground {i + 2}', -3, .02, .9), L('land in dirt 1', -8, .1, 1.2), drive=1.4, dur=.55, lo=90)
# Große Gegner brummeln wie Trolle, kein Mensch schreit
for i, n in enumerate(['troll_02', 'troll_01', 'troll_03', 'grunt_03']): mix(f'troll{i}', L('~' + n, 0), dur=.95, drive=1.1, lo=110)
mix('bossHit0', L('wood hit 17', 0, 0, .9), L('punch soft thud 7', -4, 0, 1), dur=.15, drive=1.2, lo=110); mix('bossHit1', L('wood hit 31', 0, 0, .85), L('punch soft thud 9', -4, 0, 1), dur=.15, drive=1.2, lo=110)
mix('warn', L('swoosh 9', 0, 0, .62, lo=140, hi=3200, attack=.16, fade=.2), L('swoosh 8', -5, .1, .8, lo=250, hi=4000, attack=.1, fade=.15), dur=.62, drive=1.1, lo=130)  # Ausholen: nur Luft, nichts klingelt
# Felsbrocken: erst das Rauschen im Flug, dann Stein auf Stein, zum Schluss rieselt es
# Pfeifen beim Fallen: echte Okarina (VCSL, CC0), beim Abspielen immer langsamer gedreht, damit der Ton stürzt
def sturz(n, von, bis, dur, db, wob=.012):
    x = load(n)[int(1.5 * SR):]; m = int(dur * SR); t = np.arange(m) / m; v = von * (bis / von) ** (t ** 1.25) * (1 + wob * np.sin(2 * np.pi * 7 * t * dur) * t)
    y = np.interp(np.cumsum(v), np.arange(len(x)), x); h = np.minimum(1, t / .12) * (.35 + .65 * t ** 1.3); k = int(.05 * SR); h[-k:] *= np.linspace(1, 0, k); y = y * h
    return y / np.abs(y).max() * 10 ** (db / 20), 0
for i, (n, a, b) in enumerate([('~okarina_hoch', 1.12, .42), ('~okarina_tief', 1.22, .46)]):
    mix(f'fall{i}', sturz(n, a, b, 1.2, 0), L('swoosh 7', -9, .25, .5, lo=300, hi=3200, attack=.3, fade=.2), dur=1.25, drive=1.05, lo=250)
for i, (g, m, k1, k2) in enumerate([(9, 24, 16, 11), (25, 8, 28, 3), (15, 20, 12, 17)]):
    mix(f'brocken{i}', L(f'rock {g} low', 0, 0, 1.15), L(f'rock {m} low', -4, .015, 1.45), L('land in dirt 1', -8, .03, 1.1), L(f'rock {k1} low', -11, .17, 1.8), L(f'rock {k2} low', -15, .3, 2.1), drive=1.25, dur=.8, lo=85)
mix('miss', L('swoosh 9', 0, 0, .8, lo=250), L('swoosh 2', -3, .06, 1.2), dur=.6, drive=1.2)
# Klinge: Luft, Stahl, Treffer
for i, (sw, m, f) in enumerate([(9, 6, 4), (2, 9, 9), (8, 4, 13)]): mix(f'slash{i}', L(f'swoosh {sw}', 0, 0, 1.7, lo=500, dur=.16), L(f'metal hits metal {m}', -9, .03, 1.35, dur=.14), L(f'wood hit {18 + f}', -8, .03, 1.4), dur=.22, drive=1.1, lo=150)
# Magierkugel platzt: Glas und Luft
for i, (p, s, v) in enumerate([(3, 3, .8), (9, 7, .92), (5, 9, .72)]): mix(f'orb{i}', L(f'swoosh {s}', 0, 0, v, lo=160, hi=1500, dur=.3, attack=.02, fade=.18), L(f'punch soft thud {p}', -3, .015, .9, hi=750), L('swoosh 8', -9, .07, .6, lo=250, hi=2200, dur=.3, attack=.05, fade=.2), dur=.46, drive=1.05, lo=110)  # Zauberkugel verpufft: weiches Wuff, kein Glas
# Schild hält, Säge greift, Hexe zaubert
for i, m in enumerate([5, 8, 11]): mix(f'clang{i}', L(f'~metalPot{i + 1}', 0, 0, 1.1, dur=.2), L(f'wood hit {m + 3}', -4, 0, 1.2), dur=.22, drive=1.1, lo=180)  # Topfdeckel statt Klinge
mix('saw0', L('metal clang 4', 0, 0, 1.2, dur=.4), L('metal hits metal 3', -3, .05, 1.5, dur=.2), L('wood hit 12', -4), dur=.45, drive=1.6)
mix('hex0', L('glass of beads falling to ground 2', -2, 0, .8, rev=True, dur=.5), L('swoosh 8', -3, .15, .9), L('glass ding 6', -4, .42, .75), dur=.85, drive=1.1, lo=200)
# ── Stimmen ── Eigene Leute: mehrere rufen leicht versetzt, dadurch klingt es nach Trupp statt nach einem Sprecher
for i, (a, b, c) in enumerate([('attack4', 'attack8', 'jump1'), ('attackbig3', 'attack4', 'attack2'), ('attackbig4', 'attack8', 'attack1'), ('jump1', 'attackbig3', 'attack5')]):
    mix(f'ruf{i}', L('~' + a, 0, 0, 1), L('~' + b, -4, .03, 1.09), L('~' + c, -5, .055, .94), L('~' + b, -8, .08, 1.16), dur=.8, drive=1.1, lo=130)
mix('jubel0', L('~cheers_1', 0, 0, 1), L('~victory1', -5, .1, 1.05), L('~attackbig4', -8, .3, 1.1), dur=2.2, drive=1.1, lo=130)
mix('jubel1', L('~cheers_1', 0, 0, 1.09), L('~attackbig3', -7, .15, 1.04), dur=1.9, drive=1.1, lo=130)
# Horde: kleine Kerle schreien durcheinander
for i, v in enumerate([('battlecry0', 'goblin-3', 'battlecry1', 'cute_09'), ('battlecry1', 'goblin-12', 'battlecry2', 'cute_02'), ('battlecry2', 'goblin-9', 'battlecry0', 'cute_10')]):
    mix(f'horde{i}', *[L('~' + n, -2 * k, .09 * k, 1 + .05 * (k % 3 - 1)) for k, n in enumerate(v)], dur=1.2, drive=1.1, lo=160)
mix('kichern0', L('~laugh', 0), dur=1.6, drive=1, lo=160)
mix('boing0', L('~bing_01_0', 0), dur=.4, drive=1, lo=100); mix('boing1', L('~bing_02', 0), dur=.4, drive=1, lo=100)
for i, n in enumerate(['handleCoins', 'handleCoins2']): mix(f'geld{i}', L('~' + n, 0), dur=.6, drive=1, lo=150)
# Plopp: eigene Leute kommen dazu. Klein, rund, ohne Höhen. Mehrere hintereinander macht das Spiel
mix('plopp0', L('~pop', 0, 0, .8, hi=3000, dur=.25, fade=.1), dur=.25, drive=1, lo=110)
print(sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.mp3')) // 1024, 'KB', len(glob.glob(OUT + '/*.mp3')))
# Trommler: echte große Trommel und Rahmentrommel (VCSL, CC0), Schlag links und rechts. Dateien vorher als ~gross_1, ~rahmen_1 ... ablegen
for i in (0, 1): mix(f'trommel{i}', L(f'~rahmen_{i}', 0, dur=.55, fade=.3), L(f'~gross_{i}', -3, dur=.6, fade=.35), L(f'~tom_{i}', -5, dur=.4, fade=.2), drive=1.8, lo=60)
# Späte Sachen: Kriegshorn (Waldhorn aus VSCO 2), Hufe (Tritte in Erde und tiefe Trommel), Anstoßen (Gläser, Holz)
mix('horn0', L('~hornD', 0, dur=1.9, fade=.6, attack=.08), L('~hornG', -8, dur=1.9, fade=.6, attack=.08), drive=1.4, lo=70)
hufe = []
for k in range(5):
    for j, (d, e) in enumerate(((0, -5), (.1, -3), (.19, 0))): hufe += [L(f'land in dirt {(k * 3 + j) % 4 + 1}', e, at=k * .42 + d, speed=.6 + .05 * j, lo=60, hi=1400, dur=.26, fade=.16), L(f'~tom_{j % 2}', e - 3, at=k * .42 + d, speed=1.1, dur=.14, fade=.1, hi=900)]
mix('hufe0', *hufe, drive=2, lo=55)
mix('prost0', L('glass clink 3', 0, speed=.72, dur=.5, fade=.3), L('glass clink 5', -4, at=.03, speed=.62, dur=.5, fade=.3), L('~huf_1', -6, speed=.7, dur=.12), drive=1.3, lo=120)

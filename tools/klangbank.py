"""Schichtet die Spielklänge aus echten Aufnahmen (FilmCow Recorded SFX, frei für private und kommerzielle Nutzung).
python3 tools/klangbank.py ORDNER_MIT_FILMCOW   → src/sfx/*.mp3"""
import sys, os, glob, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'sfx')
IDX = {os.path.basename(f)[:-4]: f for f in glob.glob(SRC + '/*/*.wav')}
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
for f in glob.glob(OUT + '/*.mp3'): os.remove(f)
# Pfeilsalve: Sehne schnalzt, Luft zischt
for i, (sw, sp, th, tw) in enumerate([(8, 1.7, 7, 5), (8, 1.25, 9, 14), (9, 1.2, 7, 14), (9, 1.6, 9, 5)]):
    mix(f'shot{i}', L(f'swoosh {sw}', 0, .01, sp, lo=110, hi=4500, fade=.12), L(f'punch soft thud {th}', -4, 0, 1.05, fade=.05), L(f'thick paper twanging under tension {tw}', -6, 0, 1.2, dur=.09), drive=1.3, dur=.3)
# Einschlag: kurz und trocken
for i, (a, b, c) in enumerate([(3, 23, 12), (6, 25, 7), (9, 28, 18), (12, 19, 19), (7, 27, 3)]):
    mix(f'hit{i}', L(f'punch soft thud {a}', 0, 0, 1.15), L(f'wood hit {b}', -5, 0, 1.3), L(f'punch flesh {c}', -9), dur=.14)
# Gegner fällt: satter
for i, (a, b, c) in enumerate([(4, 16, 8), (7, 5, 10), (8, 2, 11), (9, 18, 2)]):
    mix(f'kill{i}', L(f'punch {a}', 0, 0, 1.05), L(f'punch flesh {b}', -4), L(f'punch soft thud {c}', -1, .008, .72), L(f'wood hit {20 + i}', -8, .02, .8), drive=2.2, dur=.26)
# Gequiekte Dornlinge
for i, (a, s) in enumerate([(12, 1.75), (11, 1.9), (19, 1.65), (4, 2)]): mix(f'yelp{i}', L(f'scream {a}', 0, 0, s), lo=300, dur=.32, drive=1.2)
# Glas klingt: wird im Spiel mit jedem Treffer höher gestimmt
mix('glass0', L('glass ding 8', 0), L('glass ding 6', -5), dur=.4, drive=1.1); mix('glass1', L('glass ding 6', 0), L('glass clink 3', -8), dur=.3, drive=1.1)
# Tor zersplittert
for i, (a, b) in enumerate([(4, 3), (2, 1), (5, 4)]):
    mix(f'shatter{i}', L(f'ceramic statue breaking {a}', 0, 0, 1.15), L(f'glass of beads falling to ground {i + 1}', -7, .03, 1), L(f'glass and junk hit {b}', -3, 0, 1), L('swoosh 3', -7, 0, .8, lo=300), L(f'hammer hits glass {i + 3}', -2, 0, 1), dur=1.0)
mix('gateBad', L('metal clang 3', 0, 0, .8), L('punch 6', 0, 0, .7), L('metal clang 2', -4, .12, .62), dur=.8, drive=2)
# Fass
for i, a in enumerate([16, 18, 20, 30]): mix(f'wood{i}', L(f'wood hit {a}', 0, 0, .9), L(f'wood hit {a + 1}', -6, .012, .7), dur=.15)
for i, (a, b, r) in enumerate([(5, 2, 28), (6, 9, 17), (7, 4, 31)]):
    mix(f'boom{i}', L(f'hammer hits glass {a}', 0, 0, .75), L(f'punch {b}', -1, 0, .55), L(f'rock {r} low', -1, .01, .8, lo=60), L('wood break 1', -1, 0, .85), L(f'wood hitting ground {i + 2}', -4, .05, .9), L('wood drop 1', -8, .1, 1.1), L(f'crate open {i + 2}', -9, .16, 1), drive=2.4, dur=1.0)
# Belohnung fliegt heran / kommt an
mix('fly', L('swoosh 8', 0, 0, .75, lo=200, attack=.1), L('swoosh 9', -3, .28, 1.1, lo=400), L('glass of beads falling to ground 1', -16, 0, .9, rev=True), dur=.75)
mix('land', L('punch 8', 0, 0, .8), L('swoosh 8', -3, 0, 1.6, lo=400), L('switch blade 1', -9), L('metal clang 5', -7, 0, 1.3), dur=.5, drive=2)
# Glocke zum Stimmen (Grundton ca. B6), daraus entstehen im Spiel Akkorde und Melodien
mix('bell', L('ding 3', 0, 0, 1), L('glass ding 8', -14, 0, .79), dur=1.3, drive=1, kb=80)
# Sprengfass: tiefer und länger als ein Holzfass
for i, (r, p, b) in enumerate([(4, 5, 2), (11, 10, 4), (9, 2, 1)]):
    mix(f'blast{i}', L(f'rock {r} low', 0, 0, .5, lo=45), L(f'punch {p}', -1, 0, .38), L(f'body fall with lots of bass {b}', 1, 0, .62), L('glass and junk hit 1', -5, 0, .62), L('hammer hits glass 6', -1, 0, .55), L('wood break 1', -4, .02, .7), L('swoosh 3', -5, .03, .42, attack=.05), L('rock 17 low', -4, .08, .7), L('land in dirt 2', -6, .3, .8), L('rock 21 low', -7, .42, .9), L('footstep dirt 9', -13, .62, .9), L('rock 16 low', -13, .8, 1.3), L('footstep dirt 17', -16, .98, 1.1), drive=3.6, dur=1.9, lo=42)
# Stein/Rüstung bricht, Wurzeln brechen durch den Boden, Feuer lodert auf
mix('crack0', L('ceramic statue breaking 2', 0, 0, .6), L('metal clang 3', -4, 0, .55), L('punch 5', 0, 0, .5), L('body fall with lots of bass 3', -1, 0, .7), L('rock 21 low', -4, .12, .9), L('ceramic statue breaking 5', -8, .3, .8), L('rock 16 low', -9, .55, 1.2), drive=3, dur=1.6)
mix('erupt0', L('wood break 1', 0, 0, .55), L('rock 27 low', -1, .03, .6), L('body fall with lots of bass 5', 0, .02, .6), L('wood break 1', -3, .16, .75), L('land in dirt 1', -4, .2, .7), L('rock 17 low', -4, .3, .8), L('land in dirt 3', -7, .5, .9), L('wood break 1', -9, .36, 1), drive=3, dur=1.5)
mix('ignite0', L('swoosh 3', 0, 0, .38, attack=.06), L('swoosh 8', -3, .1, .45), L('punch 8', -4, 0, .5), drive=2, dur=.95)
# Boss
for i, (r, p) in enumerate([(9, 5), (22, 2)]):
    mix(f'slam{i}', L(f'rock {r} low', 0, 0, .62, lo=45), L(f'punch {p}', 0, 0, .45), L(f'body fall with lots of bass {i + 3}', 1, 0, .6), L('hammer hits glass 5', -2, 0, .6), L('rock 21 low', -4, .07, .9), L('metal hit floor large 5', -12, 0, .6, dur=.5), L('rock 27 low', -7, .25, 1.1), L('rock 16 low', -9, .4, 1.3), drive=2.8, dur=1.3)
mix('roar0', L('scream 21', 0, 0, .42), L('scream 9', -3, .05, .33), L('scream 16', -6, 0, .55), L('rock 25 low', -8, .1, .5), drive=3.2, dur=2.3)
mix('roar1', L('scream 15', 0, 0, .46), L('scream 2', -3, .04, .37), L('rock 27 low', -8, 0, .5), drive=3.2, dur=1.9)
mix('bossHit0', L('wood hit 17', 0, 0, .6), L('punch 7', -2, 0, .8), dur=.2, drive=2); mix('bossHit1', L('wood hit 31', 0, 0, .55), L('punch 9', -2, 0, .85), dur=.2, drive=2)
mix('warn', L('metal hits metal 7', 0, 0, .8, dur=.45), L('metal hits metal 7', -2, .17, .9, dur=.45), dur=.65, drive=1.5)
mix('miss', L('swoosh 9', 0, 0, .8, lo=250), L('swoosh 2', -3, .06, 1.2), dur=.6, drive=1.2)
# Klinge: Luft, Stahl, Treffer
for i, (sw, m, f) in enumerate([(9, 6, 4), (2, 9, 9), (8, 4, 13)]): mix(f'slash{i}', L(f'swoosh {sw}', 0, 0, 1.7, lo=500, dur=.16), L(f'metal hits metal {m}', -9, .03, 1.35, dur=.14), L(f'punch flesh {f}', -5, .03, 1.1), dur=.24, drive=1.3)
# Magierkugel platzt: Glas und tiefer Stoß
for i, (g, p) in enumerate([(5, 3), (7, 9)]): mix(f'orb{i}', L(f'punch {p}', 0, 0, .6), L(f'glass clink {g}', -8, .01, .8), L('swoosh 3', -6, 0, .8, dur=.3), dur=.42, drive=1.4)
# Schild hält, Säge greift, Hexe zaubert
for i, m in enumerate([5, 8, 11]): mix(f'clang{i}', L(f'metal hits metal {m}', 0, 0, 1.05, dur=.18), L(f'wood hit {m + 3}', -6), dur=.22, drive=1.2)
mix('saw0', L('metal clang 4', 0, 0, 1.2, dur=.4), L('metal hits metal 3', -3, .05, 1.5, dur=.2), L('wood hit 12', -4), dur=.45, drive=1.6)
mix('hex0', L('glass of beads falling to ground 2', -4, 0, .5, rev=True, dur=.6), L('swoosh 3', 0, .1, .5), L('punch 5', 0, .3, .5), L('scream 9', -12, .1, .5, dur=.6), dur=1.0, drive=1.6)
# Marschtrommeln
mix('drum0', L('punch soft thud 8', 0, 0, .55), L('punch 6', -4, 0, .6), L('wood hit 19', -10), dur=.45, drive=2.4)
mix('drum1', L('punch soft thud 10', 0, 0, .8), L('wood hit 24', -4, 0, .8), dur=.22, drive=2); mix('drum2', L('wood hit 13', 0, 0, 1.1), L('metal hits metal 12', -16, 0, 1.2), dur=.1)
print(sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.mp3')) // 1024, 'KB', len(glob.glob(OUT + '/*.mp3')))

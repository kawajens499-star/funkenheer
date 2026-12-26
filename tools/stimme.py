"""Herberts Stimme: python stimme.py MODELL.onnx [name …]   → src/sfx/h-*.mp3   (braucht piper-tts und ffmpeg)
Modell: Piper de_DE-thorsten_emotional-medium, trainiert mit den CC0-Aufnahmen von Thorsten Müller (Thorsten-Voice).
Danach tiefer und runder gestimmt und leicht gedämpft, als spräche er durch den Schnurrbart."""
import sys, os, wave, subprocess, tempfile
from piper import PiperVoice, SynthesisConfig
LALL, MUEDE, FROH, KLAR = (3, .95), (5, .72), (0, 1.1), (4, 1.2)
T = {
    'los0': (LALL, 'Na gut. Dann mal los.'), 'los1': (MUEDE, 'Jaja. Ich komm ja schon.'), 'los2': (LALL, 'Kommt mit. Aber schön langsam.'), 'los3': (LALL, 'Eigentlich hätt ich jetzt Feierabend.'),
    'mehr0': (FROH, 'Na, wer seid ihr denn alle?'), 'mehr1': (FROH, 'Kommt rein in die gute Stube.'), 'mehr2': (LALL, 'Ach, noch mehr Leute.'),
    'feind0': (LALL, 'Muss das sein?'), 'feind1': (LALL, 'Oha. Wir kriegen Besuch.'), 'feind2': (LALL, 'Ach nö. Nicht schon wieder.'),
    'boss0': (LALL, 'Der ist aber groß.'), 'boss1': (MUEDE, 'Na, wer bist du denn?'),
    'sieg0': (LALL, 'So. Jetzt ist Feierabend.'), 'sieg1': (FROH, 'Na also. Gibt es jetzt Essen?'), 'sieg2': (LALL, 'War doch gemütlich.'),
    'aus0': (LALL, 'Aua. Mein armer Rücken.'), 'aus1': (MUEDE, 'Ich setz mich mal kurz hin.'), 'aus2': (LALL, 'Das üben wir nochmal.'),
    'kauf0': (LALL, 'Joa. Das kann man machen.'), 'kauf1': (LALL, 'Das ist aber schick.'),
    'hallo0': (KLAR, 'Tach. Ich bin der Herbert.'), 'hallo1': (LALL, 'Hat jemand meinen Topf gesehen?'), 'hallo2': (MUEDE, 'Fünf Minuten noch.'), 'hallo3': (FROH, 'Riecht das hier nach Braten?'),
}
AF = 'silenceremove=start_periods=1:start_threshold=-55dB,aresample=44100,asetrate=44100*0.9,aresample=44100,highpass=f=90,equalizer=f=220:t=q:w=1:g=4,equalizer=f=3200:t=q:w=.8:g=-5,lowpass=f=5200,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100'
if __name__ == '__main__':
    v = PiperVoice.load(sys.argv[1]); aus = os.environ.get('AUS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'sfx')
    for n, ((s, l), t) in T.items():
        if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
        with tempfile.TemporaryDirectory() as d:
            with wave.open(d + '/a.wav', 'wb') as w: v.synthesize_wav(t, w, syn_config=SynthesisConfig(speaker_id=s, length_scale=l))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-af', AF, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '56k', '-map_metadata', '-1', f'{aus}/h-{n}.mp3'], check=True)

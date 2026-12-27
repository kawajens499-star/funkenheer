"""Herberts Stimme, rauer Kneipenwirt: python stimme.py MODELLORDNER ROHORDNER [name …]   → ROHORDNER/name-SEED.wav   (braucht qwen-tts)
                                       python stimme.py --fertig ROHORDNER wahl.json   → src/sfx/h-*.mp3   (braucht nur ffmpeg)
Modell: Qwen3-TTS-12Hz-1.7B-Base (Apache 2.0). Die Vorlage herbert.wav ist selbst künstlich, erzeugt mit Qwen3-TTS VoiceDesign, keine echte Person."""
import sys, os, json, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); VORLAGE = 'Haha! Eigentlich hätte ich jetzt Feierabend. Na gut, kommt mal mit, ihr Lieben!'
T = {
    'los0': 'Na gut. Dann mal los.', 'los1': 'Jaja. Ich komm ja schon.', 'los2': 'Kommt mit. Aber schön langsam.', 'los3': 'Eigentlich hätt ich jetzt Feierabend.',
    'mehr0': 'Na, wer seid ihr denn alle?', 'mehr1': 'Kommt rein in die gute Stube.', 'mehr2': 'Ach, noch mehr Leute.',
    'feind0': 'Muss das sein?', 'feind1': 'Oha. Wir kriegen Besuch.', 'feind2': 'Ach nö. Nicht schon wieder.',
    'boss0': 'Der ist aber groß.', 'boss1': 'Na, wer bist du denn?',
    'sieg0': 'So. Jetzt ist Feierabend.', 'sieg1': 'Na also. Gibt es jetzt Essen?', 'sieg2': 'War doch gemütlich.',
    'aus0': 'Aua. Mein armer Rücken.', 'aus1': 'Ich setz mich mal kurz hin.', 'aus2': 'Das üben wir nochmal.',
    'kauf0': 'Joa. Das kann man machen.', 'kauf1': 'Das ist aber schick.',
    'hallo0': 'Tach. Ich bin der Herbert.', 'hallo1': 'Hat jemand meinen Topf gesehen?', 'hallo2': 'Fünf Minuten noch.', 'hallo3': 'Riecht das hier nach Braten?',
}
AF = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=80,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,apad=pad_dur=0.05,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100'
if __name__ == '__main__' and sys.argv[1] == '--fertig':
    for n, datei in json.load(open(sys.argv[3])).items():
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', f'{sys.argv[2]}/{datei}', '-af', AF, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '56k', '-map_metadata', '-1', f'{HIER}/../src/sfx/h-{n}.mp3'], check=True)
elif __name__ == '__main__':
    import torch, soundfile as sf; from qwen_tts import Qwen3TTSModel
    modell, roh = sys.argv[1:3]; os.makedirs(roh, exist_ok=True); m = Qwen3TTSModel.from_pretrained(modell, device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
    p = m.create_voice_clone_prompt(ref_audio=HIER + '/herbert.wav', ref_text=VORLAGE); N = sys.argv[3:] or list(T)
    for seed in (1, 2, 3):
        for i in range(0, len(N), 6):
            b = N[i:i + 6]; torch.manual_seed(seed * 100 + i); w, sr = m.generate_voice_clone(text=[T[n] for n in b], language=['German'] * len(b), voice_clone_prompt=p, max_new_tokens=60)
            for n, x in zip(b, w): sf.write(f'{roh}/{n}-{seed}.wav', x, sr)
            print(seed, b, flush=True)
    print('ENDE')

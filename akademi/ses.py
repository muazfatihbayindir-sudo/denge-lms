"""Modül seslendirmesi: seslendirme.json -> cikti/ses-NN/<anahtar>-<sıra>.wav + sureler.json
Kullanım: .ses/ortam/bin/python ses.py <modül> [ses]   (varsayılan ses SES)
Model: Supertone/supertonic-3 (OpenRAIL-M). Lisans, sesin makine üretimi olduğunun belirtilmesini ister; oynat.js açılışta yazar."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from supertonic import TTS
KOK = Path(__file__).parent; SES = 'F1'
def kirp(x, hz, esik=0.008, pay=0.15):
    i = np.flatnonzero(np.abs(x) > esik)
    if not len(i): raise SystemExit('boş ses')
    p = int(pay * hz); return x[max(0, i[0] - p): i[-1] + p]
def uret(no, ses, cikti, secim=None):
    d = json.loads((KOK / 'seslendirme.json').read_text())[str(no)]
    t = TTS(model_dir=str(KOK / '.ses/model'), auto_download=False); st = t.get_voice_style(ses); cikti.mkdir(parents=True, exist_ok=True); sure = {}
    for k, v in d.items():
        for i, s in enumerate([v] if isinstance(v, str) else v):
            if secim and f'{k}-{i}' not in secim: continue
            np.random.seed(7); w, _ = t.synthesize(s, st, total_steps=12, speed=1.0, lang='tr'); x = kirp(np.asarray(w).squeeze(), t.sample_rate)
            x = x / np.sqrt(np.mean(x ** 2)) * 0.09; x = x * min(1, 0.95 / np.abs(x).max()); sf.write(cikti / f'{k}-{i}.wav', x, t.sample_rate); sure.setdefault(k, []).append(round(len(x) / t.sample_rate, 3))
    (cikti / 'sureler.json').write_text(json.dumps(sure)); return sure
if __name__ == '__main__':
    no = int(sys.argv[1]); s = uret(no, sys.argv[2] if len(sys.argv) > 2 else SES, KOK / f'cikti/ses-{no:02d}'); print(sum(map(sum, s.values())), s)

"""../.ses/ortam/bin/python ses.py KOD... : cikti/paket/KOD/icerik.json -> video.wav, ders-N.wav ve plan.json
Supertonic 3 (yerel). Aynı metin ve ses ikinci kez üretilmez (cikti/paket/.onbellek)."""
import hashlib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
YER = Path(__file__).parent; KOK = YER.parent; CIK = KOK / 'cikti/paket'; ONB = CIK / '.onbellek'; ANA = 'F1'
B = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']; O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
def yaz(n):
    if n == 0: return 'sıfır'
    c = []
    for d, ad in ((10**9, 'milyar'), (10**6, 'milyon'), (1000, 'bin')):
        if n >= d:
            k = n // d; n %= d
            c.append(ad if d == 1000 and k == 1 else f'{yaz(k)} {ad}')
    if n >= 100: c.append(('' if n // 100 == 1 else B[n // 100] + ' ') + 'yüz'); n %= 100
    if n >= 10: c.append(O[n // 10]); n %= 10
    if n: c.append(B[n])
    return ' '.join(c)
KISA = {'SPIN': 'spin', 'KVKK': 'ka ve ka ka', 'OKTH': 'o ka te ha', 'BTK': 'be te ka', 'TL': 'lira', 'MHz': 'megahertz', 'kHz': 'kilohertz', 'GHz': 'gigahertz', 'Hz': 'hertz', 'dBm': 'desibel miliwatt', 'dB': 'desibel', 'km/sa': 'kilometre bölü saat', 'km': 'kilometre', 'cm': 'santimetre', 'mm': 'milimetre', 'Mbps': 'megabit bölü saniye', 'TB': 'terabayt', 'GB': 'gigabayt', 'IP': 'ay pi', 'PoE': 'pi o i', 'NVR': 'en vi ar', 'DVR': 'di vi ar', 'GPS': 'ci pi es', 'PTT': 'pe te te', 'DMR': 'di em ar', 'VHF': 've ha fe', 'UHF': 'u ha fe', 'SIM': 'sim', 'SMS': 'es em es', 'İSG': 'i se ge', 'AVM': 'a ve me', 'SBI': 'es bi ay', 'BATNA': 'batna', 'ERP': 'e re pe', 'PIN': 'pin', 'LED': 'led', 'VDC': 'volt', 'V': 'volt', 'W': 'vat', 'm': 'metre', 'sn': 'saniye', 'dk': 'dakika'}
def oku(s):
    s = re.sub(r'(\d)\.(?=\d{3}(?!\d))', r'\1', s)
    s = re.sub(r'(\d{1,2}):(\d{2})', lambda m: yaz(int(m[1])) + (' ' + yaz(int(m[2])) if int(m[2]) else ''), s)
    s = re.sub(r'%\s?(\d+(?:,\d+)?)', r'yüzde \1', s)
    s = re.sub(r'(\d+),(\d+)', lambda m: yaz(int(m[1])) + ' virgül ' + ('sıfır ' if m[2][0] == '0' and len(m[2]) > 1 else '') + yaz(int(m[2])), s)
    s = re.sub(r'(\d+)\.(?=\s+[a-zçğıöşü])', lambda m: yaz(int(m[1])) + '.', s)
    s = re.sub(r"\d+", lambda m: yaz(int(m[0])), s)
    for k in sorted(KISA, key=len, reverse=True): s = re.sub(rf"(?<![\w]){re.escape(k)}(?![\w])", KISA[k], s)
    return s.replace('"', '').replace('“', '').replace('”', '').replace(' / ', ' ')
_t = None; _st = {}
def soyle(metin, ses):
    global _t
    m = oku(metin); f = ONB / f'{hashlib.sha1(f"{ses}|{m}".encode()).hexdigest()}.wav'
    if not f.exists():
        if _t is None:
            from supertonic import TTS
            _t = TTS(model_dir=str(KOK / '.ses/model'), auto_download=False)
        st = _st.get(ses) or _st.setdefault(ses, _t.get_voice_style(ses))
        np.random.seed(7); w, _ = _t.synthesize(m, st, total_steps=10, speed=1.0, lang='tr'); x = np.asarray(w).squeeze()
        i = np.flatnonzero(np.abs(x) > 0.008); p = int(0.08 * _t.sample_rate); x = x[max(0, i[0] - p): i[-1] + p]
        x = x / np.sqrt(np.mean(x ** 2)) * 0.09; x = x * min(1, 0.95 / np.abs(x).max()); sf.write(f, x, _t.sample_rate)
    return sf.read(f)
class Bant:
    def __init__(s): s.p = []; s.n = 0; s.hz = 44100
    def sus(s, sn): s.p.append(np.zeros(int(sn * s.hz))); s.n += int(sn * s.hz)
    def ekle(s, x, hz): s.hz = hz; s.p.append(x); s.n += len(x)
    @property
    def t(s): return round(s.n / s.hz, 3)
    def yaz(s, f): sf.write(f, np.concatenate(s.p), s.hz)
def yap(kod):
    d = json.loads((CIK / kod / 'icerik.json').read_text()); plan = {'sahneler': [], 'dersler': []}
    b = Bant(); x, hz = soyle('Merhaba.', ANA); b.hz = hz
    b.sus(1.0); b.ekle(*soyle(d.get('acilis') or f"{d['meta']['ad']} eğitimine hoş geldiniz.", ANA)); b.sus(1.4); plan['acilis'] = b.t
    for s in d['video']['sahneler']:
        bas = b.t; b.sus(0.7); sat = []
        for k in s['k']:
            ses, m = (ANA, k) if isinstance(k, str) else k
            t0 = b.t; b.ekle(*soyle(m, ses)); sat.append({'t': t0, 'son': b.t, 'm': m}); b.sus(0.4)
        b.sus(0.9); plan['sahneler'].append({'bas': bas, 'son': b.t, 'satir': sat})
    b.sus(1.5); plan['sure'] = b.t; b.yaz(CIK / kod / 'video.wav')
    for n, l in enumerate(d['dersler'], 1):
        c = Bant(); c.hz = hz; yer = []
        for a in l['adimlar']:
            if a['t'] != 'anlat': yer.append(None); continue
            t0 = c.t
            for m in a['m']: c.ekle(*soyle(m, ANA)); c.sus(0.45)
            yer.append([t0, round(c.t - t0, 2)]); c.sus(0.6)
        c.yaz(CIK / kod / f'ders-{n}.wav'); plan['dersler'].append(yer)
    (CIK / kod / 'plan.json').write_text(json.dumps(plan)); print(kod, round(plan['sure']), [round(sum(y[1] for y in p if y)) for p in plan['dersler']], flush=True)
if __name__ == '__main__':
    ONB.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:]: yap(k)

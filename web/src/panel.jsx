import { useState } from 'react';
import { bugun, dkYaz, tarihYaz, ALAN } from './api.js';
import { useVeri, EgitimKarti, Mufredat } from './ogrenci.jsx';

const gunFark = (t) => Math.round((Date.parse(t) - Date.parse(bugun())) / 86400000);
const suren = (e) => !e.tamam && (e.yuzde > 0 || e.etkinSn > 0);
const tarihe = (a, b) => (a.sonTarih || '9999').localeCompare(b.sonTarih || '9999');
const grupla = (l, k) => l.reduce((m, e) => m.set(e[k], [...(m.get(e[k]) || []), e]), new Map());
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Karşılama alanının çizimi: kitaplar, kep ve telsiz.
const Cizim = () => (
  <svg className="karsilama-cizim" viewBox="0 0 340 220" aria-hidden="true">
    <ellipse cx="175" cy="206" rx="150" ry="9" fill="#0d2a52" opacity=".35" />
    <path d="M62 172h196a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H62z" fill="#fff" /><path d="M62 178h192v20H62z" fill="#dfe8f4" /><path d="M50 172h22v32H50a16 16 0 0 1 0-32z" fill="#e08a1e" />
    <path d="M84 140h180v32H84z" fill="#6a747b" /><path d="M84 146h168v20H84z" fill="#eef2f6" /><path d="M84 140h14v32H84a16 16 0 0 1 0-32z" fill="#525b62" />
    <path d="M66 108h178a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H66z" fill="#7fb4ea" /><path d="M72 114h168v20H72z" fill="#fff" /><path d="M66 108h16v32H66a16 16 0 0 1 0-32z" fill="#4a8fd3" />
    <path d="M108 66v26c0 9 24 16 52 16s52-7 52-16V66z" fill="#0f2f5c" />
    <path d="M160 26l96 34-96 36-96-36z" fill="#17407a" /><path d="M160 26l96 34-96 10z" fill="#24589f" />
    <path d="M160 60l74 10v34" fill="none" stroke="#f2b45c" strokeWidth="4" strokeLinejoin="round" /><path d="M228 102h12l3 20h-18z" fill="#f2b45c" />
    <rect x="284" y="126" width="34" height="78" rx="7" fill="#0f2f5c" /><path d="M292 126V84" stroke="#0f2f5c" strokeWidth="7" strokeLinecap="round" /><rect x="290" y="136" width="22" height="16" rx="2" fill="#9cc8f2" />
    <path d="M292 164h18M292 172h18M292 180h18" stroke="#7fb4ea" strokeWidth="3" strokeLinecap="round" /><path d="M304 92a16 16 0 0 0-5-14M315 95a30 30 0 0 0-9-27" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
  </svg>);

function Karsilama({ e, ad, bos }) {
  const hedef = e && (e.sinavHazir ? `#/sinav/${e.id}` : e.siradaki ? `#/ders/${e.siradaki.id}` : `#/egitim/${e.id}`);
  return (
    <section className="karsilama">
      <svg className="karsilama-yuzey" viewBox="0 0 900 240" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="M0 0H900V240H0z" fill="#1f5092" /><path d="M0 0H900V60L380 150 0 90z" fill="#2f6db8" opacity=".6" /><path d="M610 0H900V240H530z" fill="#3b7cc9" opacity=".45" /></svg>
      <div className="karsilama-ic">
        <h1>Merhaba {ad?.split(' ')[0]}</h1>
        {!e ? <p>{bos ? 'Denge Akademi’ye hoş geldiniz.' : 'Size atanan bütün eğitimleri tamamladınız.'}</p> : <>
          <p><b>{e.baslik}</b><br />{e.sinavHazir ? 'Dersler bitti, sırada eğitim sonu sınavı var.' : e.siradaki ? `Sırada ${e.siradaki.no}. ders var: ${e.siradaki.baslik}` : ''}</p>
          <a className="dugme buyuk" href={hedef}>{e.sinavHazir ? 'Sınava git' : suren(e) ? 'Devam et' : 'Eğitime başla'}</a></>}
      </div>
      <Cizim />
    </section>
  );
}

const CIZGI = {
  kitap: <path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14C17 4.5 14 5 12 6.5zM12 6.5v14" />,
  tik: <path d="M4 12.5l5 5L20 6.5" />,
  saat: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  kupa: <path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 5 4 5M17 6h3.5c0 3-1.5 5-4 5M12 15v5M8 20h8" />,
};
const Kutu = ({ simge, ton, sayi, ad }) => (
  <div className="ozet"><span className={`ozet-simge ${ton}`}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{CIZGI[simge]}</svg></span>
    <p><strong>{sayi}</strong><span>{ad}</span></p></div>);

// En çok eğitimi olan üç alanın ortalama ilerlemesi. Renk sırası renk körlüğüne göre denetlendi.
const HALKA = ['#1f5092', '#e08a1e', '#2e9bd6'];
function Ilerlemem({ tum }) {
  const ort = (l) => Math.round(l.reduce((t, e) => t + e.yuzde, 0) / l.length);
  const alanlar = [...grupla(tum.filter((e) => e.alan), 'alan')].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, 3)
    .map(([k, l]) => ({ ad: ALAN[k], n: l.length, yuzde: ort(l) }));
  const genel = ort(tum);
  return (
    <section className="kart panel-kart"><h2>İlerlemem</h2>
      <div className="ilerlemem">
        <svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label={`Genel ilerleme yüzde ${genel}`}>
          {alanlar.map((a, i) => { const r = 62 - i * 13; const c = 2 * Math.PI * r; return (
            <g key={a.ad} fill="none" strokeWidth="9"><title>{`${a.ad}: %${a.yuzde}`}</title><circle cx="70" cy="70" r={r} stroke="#e6ecf3" />
              {a.yuzde ? <circle cx="70" cy="70" r={r} stroke={HALKA[i]} strokeLinecap="round" strokeDasharray={`${(c * a.yuzde) / 100} ${c}`} transform="rotate(-90 70 70)" /> : null}</g>); })}
          <text x="70" y="76" textAnchor="middle">%{genel}</text>
        </svg>
        <ul>{alanlar.map((a, i) => <li key={a.ad}><i style={{ background: HALKA[i] }} /><span>{a.ad}<b>%{a.yuzde}</b></span></li>)}</ul>
      </div>
      <p className="soluk kucuk-yazi">Ortadaki sayı bütün eğitimlerinizin ortalamasıdır.</p>
    </section>
  );
}

function Takvim({ tum }) {
  const [ay, setAy] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const tarihli = tum.filter((e) => !e.tamam && e.sonTarih).sort(tarihe);
  const gunler = grupla(tarihli, 'sonTarih');
  const bos = (ay.getDay() + 6) % 7;
  const sayi = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate();
  const kaydir = (n) => setAy(new Date(ay.getFullYear(), ay.getMonth() + n, 1));
  return (
    <section className="kart panel-kart">
      <div className="panel-bas"><h2>Takvim</h2><div className="ay"><button type="button" onClick={() => kaydir(-1)} aria-label="Önceki ay">‹</button><span aria-live="polite">{ay.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</span><button type="button" onClick={() => kaydir(1)} aria-label="Sonraki ay">›</button></div></div>
      <div className="takvim">
        {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => <span key={g} className="gun-ad">{g}</span>)}
        {Array.from({ length: bos }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: sayi }, (_, i) => { const t = iso(new Date(ay.getFullYear(), ay.getMonth(), i + 1)); const v = gunler.get(t); return (
          <span key={t} className={`gun ${t === bugun() ? 'bugun' : ''} ${v ? 'dolu' : ''}`} title={v ? v.map((e) => e.baslik).join(', ') : undefined}>{i + 1}</span>); })}
      </div>
      <h3>Son tarihler</h3>
      {tarihli.length ? <ul className="son-tarihler">{tarihli.slice(0, 4).map((e) => { const g = gunFark(e.sonTarih); return (
        <li key={e.id} className={g < 0 ? 'gecti' : ''}><a href={`#/egitim/${e.id}`}><strong>{e.baslik}</strong><span>{tarihYaz(e.sonTarih)} · {g < 0 ? `${-g} gün geçti` : g === 0 ? 'bugün' : `${g} gün kaldı`}</span></a></li>); })}</ul>
        : <p className="soluk kucuk-yazi">Son tarihi olan eğitiminiz yok.</p>}
    </section>
  );
}

function CalismaSuresi({ gunler }) {
  const [sec, setSec] = useState(null);
  const toplam = gunler.reduce((t, g) => t + g.sn, 0);
  const enCok = Math.max(...gunler.map((g) => g.sn), 1);
  const g = sec === null ? null : gunler[sec];
  const ad = (t, uzun) => new Date(`${t}T12:00`).toLocaleDateString('tr-TR', uzun ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short' });
  return (
    <section className="kart panel-kart"><div className="panel-bas"><h2>Çalışma sürem</h2><span className="soluk kucuk-yazi">Son 7 gün</span></div>
      <p className="sure-toplam"><strong>{dkYaz(g ? g.sn : toplam)}</strong> <span className="soluk kucuk-yazi">{g ? ad(g.gun, true) : 'toplam'}</span></p>
      <div className="sutunlar" onMouseLeave={() => setSec(null)}>{gunler.map((x, i) => (
        <button type="button" key={x.gun} className={x.gun === bugun() ? 'bugun' : ''} onMouseEnter={() => setSec(i)} onFocus={() => setSec(i)} onBlur={() => setSec(null)} aria-label={`${ad(x.gun, true)}: ${dkYaz(x.sn)}`}>
          <span className="sutun"><i style={{ height: x.sn ? `max(6px, ${(x.sn / enCok) * 100}%)` : 0 }} /></span><span>{ad(x.gun)}</span></button>))}</div>
      {toplam ? null : <p className="soluk kucuk-yazi">Ders açtıkça günlük süreniz burada birikir.</p>}
    </section>
  );
}

function DersListesi({ egitim }) {
  const v = useVeri(`/egitimler/${egitim.id}`);
  return (
    <section className="kart panel-kart"><div className="panel-bas"><h2>Ders listesi</h2><a href={`#/egitim/${egitim.id}`}>Eğitimi aç</a></div>
      <p className="soluk kucuk-yazi">{egitim.baslik}</p>
      {v.veri ? <Mufredat e={v.veri} /> : <p className="soluk">{v.hata || 'Yükleniyor…'}</p>}
    </section>
  );
}

export function AnaSayfa({ ad, tum, yonetici }) {
  const p = useVeri('/panel');
  if (!tum.length) return <><Karsilama ad={ad} e={null} bos /><div className="bos kart"><h3>Size atanmış bir eğitim yok</h3><p className="soluk">Yeni bir eğitim atandığında burada görünür.</p>{yonetici ? <p><a href="#/yonetim">Eğitim yönetimine git</a></p> : null}</div></>;
  const kalan = tum.filter((e) => !e.tamam);
  const one = kalan.find((e) => e.sonAcilan) || kalan.filter(suren).sort(tarihe)[0] || [...kalan].sort(tarihe)[0];
  const sirali = [...kalan].sort((a, b) => (b === one) - (a === one) || suren(b) - suren(a) || tarihe(a, b));
  const topla = (k) => tum.reduce((t, e) => t + e[k], 0);
  return (
    <div className="panel">
      <div className="panel-ana">
        <Karsilama e={one} ad={ad} />
        <div className="ozetler">
          <Kutu simge="kitap" ton="t1" sayi={tum.length} ad="Atanan eğitim" />
          <Kutu simge="tik" ton="t2" sayi={topla('bitenDers')} ad="Biten ders" />
          <Kutu simge="saat" ton="t3" sayi={dkYaz(topla('etkinSn'))} ad="Çalışma süresi" />
          <Kutu simge="kupa" ton="t4" sayi={tum.length - kalan.length} ad="Biten eğitim" />
        </div>
        {sirali.length ? <section><div className="panel-bas disi"><h2>Öğrenmeye devam edin</h2><a href="#/egitimler">Hepsini gör</a></div>
          <div className="uclu">{sirali.slice(0, 3).map((e) => <EgitimKarti key={e.id} e={e} />)}</div></section> : null}
        <div className="ikili">
          {one ? <DersListesi key={one.id} egitim={one} /> : null}
          {p.veri ? <CalismaSuresi gunler={p.veri.gunler} /> : null}
        </div>
      </div>
      <aside className="panel-yan"><Ilerlemem tum={tum} /><Takvim tum={tum} /></aside>
    </div>
  );
}

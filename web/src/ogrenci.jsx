import { useEffect, useState } from 'react';
import { api, git, sureYaz, dkYaz, tarihYaz, bugun, TUR, ALAN, SEVIYE, SIRKET, GRUP } from './api.js';
import { VideoOynatici, PdfGorunum, SoruKarti } from './oynatici.jsx';
import { EtkilesimOynatici } from './etkilesim.jsx';
import { useIlerleme } from './ilerleme.js';
import { Kapak } from './kapak.jsx';
import { AnaSayfa } from './panel.jsx';

export function useVeri(yol, bagimli = []) {
  const [durum, setDurum] = useState({ veri: null, hata: '' });
  const [sayac, setSayac] = useState(0);
  useEffect(() => {
    let iptal = false;
    api(yol).then((veri) => !iptal && setDurum({ veri, hata: '' }), (e) => !iptal && setDurum({ veri: null, hata: e.message }));
    return () => { iptal = true; };
  }, [yol, sayac, ...bagimli]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...durum, yenile: () => setSayac((n) => n + 1) };
}

export function Bekle({ v, children }) {
  if (v.hata) return <div className="bos"><p className="hata">{v.hata}</p><a href="#/egitimler">Eğitimlerime dön</a></div>;
  if (!v.veri) return <p className="soluk bos">Yükleniyor…</p>;
  return children(v.veri);
}

export function Halka({ yuzde, tamam, boyut = 56 }) {
  const r = 22; const cevre = 2 * Math.PI * r;
  return (
    <svg className={`halka ${tamam ? 'tamam' : ''}`} width={boyut} height={boyut} viewBox="0 0 52 52" role="img" aria-label={`Yüzde ${yuzde} tamamlandı`}>
      <circle cx="26" cy="26" r={r} className="iz" />
      <circle cx="26" cy="26" r={r} className="dolu" strokeDasharray={cevre} strokeDashoffset={cevre * (1 - yuzde / 100)} transform="rotate(-90 26 26)" />
      <text x="26" y="30" textAnchor="middle">{tamam ? '✓' : `%${yuzde}`}</text>
    </svg>
  );
}
export function Cubuk({ yuzde, tamam }) {
  return <span className={`cubuk ${tamam ? 'tamam' : ''}`} aria-hidden="true"><span style={{ width: `${yuzde}%` }} /></span>;
}
function SonTarih({ t, tamam }) {
  if (!t) return null;
  const gecti = !tamam && t < bugun();
  return <span className={`etiket ${gecti ? 'uyari' : ''}`}>{gecti ? 'Süresi geçti: ' : 'Son tarih: '}{tarihYaz(t)}</span>;
}

// Kütüphane süzgeci: yalnız listede karşılığı olan seçenekler görünür.
export function useSuzgec(liste, ara = '') {
  const [f, setF] = useState({ ara, alan: '', seviye: '', sirket: '', grup: '' });
  const var_ = (al) => new Set(liste.flatMap((e) => al(e) || []));
  const Sec = (ad, yazi, adlar, varlar) => (varlar.size > 1 ? (
    <label key={ad}>{yazi}<select value={f[ad]} onChange={(e) => setF({ ...f, [ad]: e.target.value })}><option value="">Hepsi</option>
      {Object.entries(adlar).filter(([k]) => varlar.has(k)).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select></label>) : null);
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr');
  const sonuc = liste.filter((e) => (!f.alan || e.alan === f.alan) && (!f.seviye || String(e.seviye) === f.seviye)
    && (!f.sirket || e.sirketler?.includes(f.sirket)) && (!f.grup || e.gruplar?.includes(f.grup))
    && kucuk(`${e.kod || ''} ${e.baslik} ${ALAN[e.alan] || ''}`).includes(kucuk(f.ara)));
  const cubuk = liste.length > 5 || ara ? (
    <div className="satir-form suzgec">
      <label className="buyur">Ara<input type="search" value={f.ara} onChange={(e) => setF({ ...f, ara: e.target.value })} placeholder="Başlık, alan ya da kod" /></label>
      {Sec('alan', 'Alan', ALAN, var_((e) => e.alan))}{Sec('seviye', 'Seviye', SEVIYE, var_((e) => e.seviye && String(e.seviye)))}
      {Sec('sirket', 'Şirket', SIRKET, var_((e) => e.sirketler))}{Sec('grup', 'Görev', GRUP, var_((e) => e.gruplar))}
    </div>) : null;
  return [sonuc, cubuk];
}

export function Egitimlerim({ ara }) {
  const v = useVeri('/egitimler');
  return <Bekle v={v}>{(liste) => <EgitimListesi tum={liste} ara={ara} />}</Bekle>;
}
export function Panel({ ad, yonetici }) {
  const v = useVeri('/egitimler');
  return <Bekle v={v}>{(liste) => <AnaSayfa tum={liste} ad={ad} yonetici={yonetici} />}</Bekle>;
}
const kunye = (e) => [ALAN[e.alan], SEVIYE[e.seviye]].filter(Boolean).join(' · ');
const sureBilgi = (e) => (e.planDk ? `yaklaşık ${e.planDk} dk` : `en az ${dkYaz(e.asgariSn)}`);

export function EgitimKarti({ e }) {
  return (
    <a className="egitim-kart" href={`#/egitim/${e.id}`}>
      <Kapak alan={e.alan} seviye={e.seviye} kod={e.kod} />
      <span className="egitim-kart-ic">
        {kunye(e) ? <span className="kod">{kunye(e)}</span> : null}
        <strong className="egitim-ad">{e.baslik}</strong>
        <span className="soluk kucuk-yazi">{e.dersSayisi} ders · {sureBilgi(e)}</span>
        <SonTarih t={e.sonTarih} tamam={e.tamam} />
        <span className="kart-alt">
          {e.tamam ? <span className="iyi-yazi">✓ Tamamlandı</span>
            : e.yuzde ? <><Cubuk yuzde={e.yuzde} /><b>%{e.yuzde}</b></>
              : <span className="soluk">Başlanmadı</span>}
        </span>
      </span>
    </a>
  );
}

const DURUM = [['hepsi', 'Hepsi', () => true], ['suren', 'Devam eden', (e) => !e.tamam && (e.yuzde > 0 || e.etkinSn > 0)],
  ['yeni', 'Başlanmadı', (e) => !e.tamam && !e.yuzde && !e.etkinSn], ['biten', 'Tamamlanan', (e) => e.tamam]];

function EgitimListesi({ tum, ara }) {
  const [liste, suzgec] = useSuzgec(tum, ara);
  const [durum, setDurum] = useState('hepsi');
  const tarihe = (a, b) => (a.sonTarih || '9999').localeCompare(b.sonTarih || '9999');
  const suren = DURUM[1][2];
  const goster = liste.filter(DURUM.find((x) => x[0] === durum)[2]).sort((a, b) => a.tamam - b.tamam || tarihe(a, b) || suren(b) - suren(a));
  return (
    <>
      <div className="liste-bas"><h1>Eğitimlerim</h1>
        <div className="durum-sec" role="group" aria-label="Duruma göre süz">{DURUM.map(([k, a, f]) => <button key={k} type="button" aria-pressed={durum === k} onClick={() => setDurum(k)}>{a} <span>{liste.filter(f).length}</span></button>)}</div></div>
      {suzgec}
      {goster.length ? <div className="izgara">{goster.map((e) => <EgitimKarti key={e.id} e={e} />)}</div>
        : <p className="bos kart soluk">{tum.length ? 'Bu seçime uyan eğitim yok. Süzgeci genişletin.' : 'Size atanmış bir eğitim yok.'}</p>}
    </>
  );
}

function dersBilgi(d) {
  const p = [TUR[d.tur]];
  if (d.tur === 'video' && d.olcu) p.push(sureYaz(d.olcu));
  if ((d.tur === 'slayt' || d.tur === 'pdf') && d.olcu) p.push(`${d.olcu} sayfa`);
  if (d.tur === 'etkilesim') p.push(`${d.olcu} adım`);
  if (d.tur !== 'video' && d.asgariSn) p.push(`en az ${dkYaz(d.asgariSn)}`);
  if (d.soru) p.push(`${d.soru} soru`);
  return p.join(' · ');
}

// Müfredat: eğitim sayfasında ve ders ekranının yanında aynı liste.
export function Mufredat({ e, aktif, durum }) {
  return (
    <ol className="mufredat">
      {e.dersler.map((d, i) => { const x = d.id === aktif && durum ? { ...d, ...durum } : d; return (
        <li key={d.id}>
          <a href={`#/ders/${d.id}`} aria-current={d.id === aktif ? 'true' : undefined}>
            <span className={`sira ${x.tamam ? 'tamam' : x.yuzde ? 'suren' : ''}`}>{x.tamam ? '✓' : i + 1}</span>
            <span className="ders-ad"><strong>{d.baslik}</strong><span className="soluk">{dersBilgi(d)}</span>
              {!aktif && d.etkinSn ? <span className="soluk">Harcadığınız süre {dkYaz(d.etkinSn)}</span> : null}</span>
            {x.yuzde && !x.tamam ? <span className="ders-yuzde"><Cubuk yuzde={x.yuzde} /><span>%{x.yuzde}</span></span> : null}
          </a>
        </li>); })}
      {e.sinav.soru ? (
        <li>{e.derslerTamam && !e.sinav.gecti
          ? <a href={`#/sinav/${e.id}`}><SinavSatir e={e} /></a> : <div className="mufredat-kilit"><SinavSatir e={e} /></div>}</li>) : null}
      {!e.dersler.length ? <li className="bos soluk">Bu eğitime henüz ders eklenmemiş.</li> : null}
    </ol>
  );
}
function SinavSatir({ e }) {
  return <><span className={`sira ${e.sinav.gecti ? 'tamam' : ''}`}>{e.sinav.gecti ? '✓' : e.derslerTamam ? e.dersler.length + 1 : <Kilit />}</span>
    <span className="ders-ad"><strong>Eğitim sonu sınavı</strong><span className="soluk">{e.sinav.gecti ? `Geçtiniz, en iyi puan ${e.sinav.enIyi}` : e.derslerTamam ? `${e.sinav.soru} soru, girmeye hazır` : 'Bütün dersler bitince açılır'}</span></span></>;
}
const Kilit = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" role="img" aria-label="Kilitli"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>;

export function EgitimSayfasi({ id }) {
  const v = useVeri(`/egitimler/${id}`);
  return (
    <Bekle v={v}>{(e) => {
      const siradaki = e.dersler.find((d) => !d.tamam);
      const basladi = e.yuzde || e.etkinSn;
      return (
        <>
          <a className="geri" href="#/egitimler">← Eğitimlerim</a>
          <header className="egitim-bas">
            <Kapak alan={e.alan} seviye={e.seviye} kod={e.kod} />
            <div>
              {kunye(e) ? <span className="kod">{kunye(e)}</span> : null}
              <h1>{e.baslik}</h1>
              {e.aciklama ? <p>{e.aciklama}</p> : null}
              {!e.yayinda ? <p><span className="etiket">Taslak (yalnız yöneticiler görür)</span></p> : null}
            </div>
          </header>
          <div className="egitim-govde">
            <div>
              {e.meta?.kazanimlar?.length ? <section className="kazanimlar"><h2>Bu eğitimden sonra</h2><ul>{e.meta.kazanimlar.map((k) => <li key={k}>{k}</li>)}</ul></section> : null}
              <section><h2>İçerik</h2><Mufredat e={e} /></section>
            </div>
            <aside className="egitim-yan kart">
              <div className="durumum-bas"><Halka yuzde={e.yuzde} tamam={e.tamam} boyut={72} /><p><b>{e.tamam ? 'Tamamlandı' : basladi ? 'Devam ediyor' : 'Başlanmadı'}</b><br /><SonTarih t={e.sonTarih} tamam={e.tamam} /></p></div>
              {siradaki ? <a className="dugme birincil buyuk" href={`#/ders/${siradaki.id}`}>{basladi ? 'Devam et' : 'Eğitime başla'}</a>
                : e.sinav.soru && !e.sinav.gecti && e.derslerTamam ? <a className="dugme birincil buyuk" href={`#/sinav/${e.id}`}>{e.sinav.deneme ? 'Sınava tekrar gir' : 'Sınava gir'}</a> : null}
              {siradaki ? <p className="soluk kucuk-yazi">Sıradaki ders: {siradaki.baslik}</p> : null}
              <dl>
                {e.planDk ? <><dt>Planlanan süre</dt><dd>{e.planDk} dk</dd></> : null}
                <dt>İçerik en az</dt><dd>{dkYaz(e.asgariSn)}</dd>
                <dt>Sizin süreniz</dt><dd>{dkYaz(e.etkinSn)}</dd>
                {e.sinav.soru ? <><dt>Sınav</dt><dd>{e.sinav.soru} soru</dd><dt>Geçme barajı</dt><dd>%{e.baraj}</dd></> : null}
                {e.sinav.deneme ? <><dt>En iyi puanınız</dt><dd>{e.sinav.enIyi} ({e.sinav.deneme} deneme)</dd></> : null}
                {e.sinav.hak && !e.sinav.gecti ? <><dt>Kalan sınav hakkı</dt><dd>{e.sinav.kalanHak}</dd></> : null}
              </dl>
              {e.sinav.hak && !e.sinav.gecti ? <p className="soluk kucuk-yazi">Haklar biterse eğitim baştan alınır. Sorular her denemede havuzdan yeniden seçilir.</p> : null}
            </aside>
          </div>
        </>
      );
    }}</Bekle>
  );
}

function DersIcerik({ ilk }) {
  const [sorular, setSorular] = useState(ilk.sorular);
  const [durum, setDurum] = useState(ilk.durum);
  const [etkinSn, setEtkinSn] = useState(ilk.etkinSn);
  const onDurum = (r) => { setDurum({ yuzde: r.yuzde, tamam: r.tamam }); if (r.etkinSn !== undefined) setEtkinSn(r.etkinSn); };
  const ilerleme = useIlerleme(ilk, onDurum);
  const onCozuldu = (sid, r) => {
    setSorular((s) => s.map((q) => (q.id === sid ? { ...q, cozuldu: true, aciklama: r.aciklama } : q)));
    if (r.yuzde !== undefined) onDurum(r);
  };
  const alt = sorular.filter((q) => ilk.tur === 'soru' || q.konum === null);
  const ortak = { ders: ilk, sorular, ilerleme, onCozuldu, tamam: durum.tamam };
  const sonrakiDugme = ilk.sonraki
    ? <a className={`dugme ${durum.tamam ? 'birincil' : ''}`} href={`#/ders/${ilk.sonraki}`}>Sonraki ders →</a>
    : <a className={`dugme ${durum.tamam ? 'birincil' : ''}`} href={`#/egitim/${ilk.egitimId}`}>Eğitim sayfasına dön</a>;

  const egitim = useVeri(`/egitimler/${ilk.egitimId}`, [durum.tamam]);
  return (
    <div className="ders-duzen">
      <div className="ders-ana">
      <a className="geri" href={`#/egitim/${ilk.egitimId}`}>← {ilk.egitim}</a>
      <header className="ders-bas">
        <div><p className="ust-yazi">{TUR[ilk.tur]}</p><h1>{ilk.baslik}</h1></div>
        <div className="ders-durum" role="status">
          <Cubuk yuzde={durum.yuzde} tamam={durum.tamam} />
          <span>{durum.tamam ? 'Ders tamamlandı' : `%${durum.yuzde} tamamlandı`}</span>
          <span className="soluk">{ilerleme.duraklatildi ? 'Süre durdu' : `Süreniz ${dkYaz(etkinSn)}`}</span>
        </div>
      </header>

      {ilk.tur === 'video' ? <VideoOynatici {...ortak} /> : null}
      {ilk.tur === 'etkilesim' ? <EtkilesimOynatici ders={ilk} ilerleme={ilerleme} bitti={sonrakiDugme} /> : null}
      {ilk.tur === 'slayt' || ilk.tur === 'pdf' ? <PdfGorunum {...ortak} /> : null}

      {alt.length ? (
        <section className="soru-bolum">
          <h2>{ilk.tur === 'soru' ? 'Sorular' : 'Pekiştirme soruları'}</h2>
          {alt.map((q, i) => <div className="kart" key={q.id}><SoruKarti soru={q} sira={i + 1} onCozuldu={onCozuldu} /></div>)}
        </section>
      ) : null}
      {ilk.tur === 'soru' && !alt.length ? <p className="bos kart soluk">Bu derse henüz soru eklenmemiş.</p> : null}

      <nav className="ders-gezinti">
        {ilk.onceki ? <a className="dugme" href={`#/ders/${ilk.onceki}`}>← Önceki ders</a> : <span />}
        {sonrakiDugme}
      </nav>
      </div>
      {egitim.veri ? (
        <aside className="ders-yan" aria-label="Eğitim içeriği">
          <div className="ders-yan-bas"><strong>Eğitim içeriği</strong><span className="soluk">%{egitim.veri.yuzde} tamamlandı</span></div>
          <Mufredat e={egitim.veri} aktif={ilk.id} durum={durum} />
        </aside>) : null}
    </div>
  );
}

export function DersSayfasi({ id }) {
  const v = useVeri(`/dersler/${id}`);
  return <Bekle v={v}>{(d) => <DersIcerik key={d.id} ilk={d} />}</Bekle>;
}

function Sinav({ id, sinav, yenile }) {
  const [yanit, setYanit] = useState({});
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const bos = sinav.sorular.length - Object.keys(yanit).length;

  async function gonder(e) {
    e.preventDefault();
    if (bos && !window.confirm(`${bos} soru boş. Boş sorular yanlış sayılır. Yine de gönderilsin mi?`)) return;
    setBekle(true); setHata('');
    try { setSonuc(await api(`/egitimler/${id}/sinav`, 'POST', { yanitlar: yanit })); window.scrollTo(0, 0); }
    catch (err) { setHata(err.message); }
    setBekle(false);
  }
  const dogruMu = (qid) => sonuc?.sonuclar.find((x) => x.id === qid)?.dogru;

  const gitSoru = (i) => { const el = document.getElementById(`soru-${i}`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.querySelector('input:checked, input')?.focus({ preventScroll: true }); };
  return (
    <div className="sinav-duzen">
      <div>
      <a className="geri" href={`#/egitim/${id}`}>← {sinav.baslik}</a>
      <header className="sayfa-bas"><h1>Eğitim sonu sınavı</h1>
        <p className="soluk">{sinav.sorular.length} soru · geçme barajı %{sinav.baraj}{sinav.kritik ? ` · ${sinav.kritik} kritik güvenlik sorusunun hepsi doğru olmalı` : ''}</p></header>

      {sonuc ? (
        <section className={`kart sonuc ${sonuc.gecti ? 'gecti' : 'kaldi'}`} role="status">
          <Halka yuzde={sonuc.puan} tamam={false} boyut={84} />
          <div>
            <h2>{sonuc.gecti ? 'Sınavı geçtiniz' : sonuc.puan >= sonuc.baraj ? 'Kritik soruda yanlış var' : 'Baraj aşılamadı'}</h2>
            <p>{sonuc.toplam} sorudan {sonuc.dogru} doğru. Puanınız {sonuc.puan}, baraj {sonuc.baraj}.{sonuc.kritikYanlis ? ` ${sonuc.kritikYanlis} kritik güvenlik sorusu yanlış; geçmek için bunların hepsi doğru olmalı.` : ''} Sınav süreniz {dkYaz(sonuc.sureSn)}.</p>
            {sonuc.kazanimlar.length ? <ul className="kazanim-sonuc">{sonuc.kazanimlar.map((k) => <li key={k.ad}><Cubuk yuzde={Math.round((k.dogru / k.toplam) * 100)} tamam={k.dogru === k.toplam} /><b>{k.dogru}/{k.toplam}</b><span>{k.ad}</span></li>)}</ul> : null}
            {sonuc.basaDondu ? <p className="uyari-yazi">Sınav haklarınız bitti. Eğitim baştan alındı; dersleri yeniden tamamlayınca yeni haklarınız açılır.</p>
              : !sonuc.gecti && sonuc.kalanHak ? <p>Kalan hakkınız {sonuc.kalanHak}.</p> : null}
            <p className="satir">
              {sonuc.gecti ? <a className="dugme birincil" href={`#/egitim/${id}`}>Eğitim sayfasına dön</a>
                : <>{sonuc.basaDondu ? null : <button type="button" className="dugme birincil" onClick={yenile}>Tekrar dene</button>}
                  <a className="dugme" href={`#/egitim/${id}`}>Derslere göz at</a></>}
            </p>
          </div>
        </section>
      ) : null}

      <form id="sinav" onSubmit={gonder}>
        {sinav.sorular.map((q, i) => (
          <fieldset key={q.id} id={`soru-${i}`} className={`kart sinav-soru ${sonuc ? (dogruMu(q.id) ? 'dogru' : 'hatali') : ''}`} disabled={!!sonuc}>
            <legend><span className="soru-no">{i + 1}</span>{q.metin}
              {sonuc ? <span className="isaret">{dogruMu(q.id) ? 'Doğru' : 'Yanlış'}{sonuc.sonuclar.find((x) => x.id === q.id)?.kritik ? ' · kritik' : ''}</span> : null}</legend>
            {q.secenekler.map((s, j) => (
              <label key={j} className={`sik ${yanit[q.id] === j ? 'secili' : ''}`}>
                <input type="radio" name={`q${q.id}`} checked={yanit[q.id] === j} onChange={() => setYanit((y) => ({ ...y, [q.id]: j }))} />
                <span className="harf">{String.fromCharCode(65 + j)}</span><span>{s}</span>
              </label>
            ))}
            {sonuc?.sonuclar.find((x) => x.id === q.id)?.aciklama ? <p className="soluk">{sonuc.sonuclar.find((x) => x.id === q.id).aciklama}</p> : null}
          </fieldset>
        ))}
        {hata ? <p className="hata" role="alert">{hata}</p> : null}
      </form>
      </div>
      <aside className="sinav-yan kart">
        <h3>{sonuc ? 'Yanıtlarınız' : `${sinav.sorular.length - bos} / ${sinav.sorular.length} yanıtlandı`}</h3>
        <div className="soru-harita">{sinav.sorular.map((q, i) => <button key={q.id} type="button" onClick={() => gitSoru(i)}
          className={sonuc ? (dogruMu(q.id) ? 'dogru' : 'hatali') : yanit[q.id] !== undefined ? 'dolu' : ''}
          aria-label={`${i + 1}. soru, ${sonuc ? (dogruMu(q.id) ? 'doğru' : 'yanlış') : yanit[q.id] !== undefined ? 'yanıtlandı' : 'boş'}`}>{i + 1}</button>)}</div>
        {!sonuc ? <button form="sinav" className="dugme birincil buyuk" disabled={bekle}>{bekle ? 'Gönderiliyor…' : 'Sınavı bitir'}</button> : null}
      </aside>
    </div>
  );
}

export function SinavSayfasi({ id }) {
  const v = useVeri(`/egitimler/${id}/sinav`);
  const [tur, setTur] = useState(0);
  if (v.hata) return <div className="bos kart"><p>{v.hata}</p><button type="button" className="dugme" onClick={() => git(`/egitim/${id}`)}>Eğitim sayfasına dön</button></div>;
  return <Bekle v={v}>{(s) => <Sinav key={tur} id={id} sinav={s} yenile={() => { setTur((n) => n + 1); v.yenile(); window.scrollTo(0, 0); }} />}</Bekle>;
}

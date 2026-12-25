import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { gorselHtml } from './gorsel.js';
import { useBirimSuresi } from './ilerleme.js';
import './gorsel.css';

const Gorsel = ({ g }) => (g ? <div className="gorsel" dangerouslySetInnerHTML={{ __html: gorselHtml(g) }} /> : null);
const AD = { anlat: 'Anlatım', tek: 'Karar', coklu: 'Birden çok doğru', sirala: 'Sırala', esle: 'Eşleştir', hesap: 'Hesapla', yaz: 'Kendi cümlenizle' };

// Bir sorulu adımın yanıt alanı. deger: gönderilecek yanıt, yer: sıralama/eşleştirmede hangi satır doğru.
function Yanit({ a, deger, setDeger, sonuc, kapali, gonder }) {
  if (a.t === 'tek') {
    return (
      <div className="secenekler" role="group" aria-label="Seçenekler">{a.o.map((s, i) => {
        const d = sonuc && deger === i;
        return (
          <button key={i} type="button" disabled={kapali} onClick={() => { setDeger(i); gonder(i); }}
            className={`secenek ${d ? (sonuc.dogru ? 'dogru' : 'hatali') : ''}`}><span className="harf">{String.fromCharCode(65 + i)}</span><span>{s}</span></button>);
      })}</div>);
  }
  if (a.t === 'coklu') {
    const sec = deger || [];
    return <div className="secenekler">{a.o.map((s, i) => (
      <label key={i} className={`sik ${sec.includes(i) ? 'secili' : ''}`}><input type="checkbox" disabled={kapali} checked={sec.includes(i)}
        onChange={() => setDeger(sec.includes(i) ? sec.filter((x) => x !== i) : [...sec, i])} /><span>{s}</span></label>))}</div>;
  }
  if (a.t === 'sirala') {
    const d = deger || a.o.map((_, i) => i);
    const tasi = (i, y) => { const n = [...d]; [n[i], n[i + y]] = [n[i + y], n[i]]; setDeger(n); };
    return <ol className="sirala">{d.map((x, i) => (
      <li key={x} className={sonuc?.yer ? (sonuc.yer[i] ? 'dogru' : 'hatali') : ''}><span className="harf">{i + 1}</span><span>{a.o[x]}</span>
        <span className="tasi"><button type="button" className="dugme kucuk" aria-label={`Yukarı taşı: ${a.o[x]}`} disabled={kapali || !i} onClick={() => tasi(i, -1)}>↑</button>
          <button type="button" className="dugme kucuk" aria-label={`Aşağı taşı: ${a.o[x]}`} disabled={kapali || i === d.length - 1} onClick={() => tasi(i, 1)}>↓</button></span></li>))}</ol>;
  }
  if (a.t === 'esle') {
    const d = deger || a.sol.map(() => -1);
    return <div className="esle">{a.sol.map((x, i) => (
      <label key={i} className={sonuc?.yer ? (sonuc.yer[i] ? 'dogru' : 'hatali') : ''}><span>{x}</span>
        <select disabled={kapali} value={d[i]} onChange={(e) => setDeger(d.map((y, j) => (j === i ? Number(e.target.value) : y)))}>
          <option value={-1}>Seçin</option>{a.sag.map((s, j) => <option key={j} value={j}>{s}</option>)}</select></label>))}</div>;
  }
  if (a.t === 'hesap') return <label className="hesap">Sonuç<span className="satir"><input inputMode="decimal" className="dar" disabled={kapali} value={deger ?? ''} onChange={(e) => setDeger(e.target.value)} />{a.birim}</span></label>;
  return <label>Yanıtınız<textarea rows={5} maxLength={3000} disabled={kapali} value={deger ?? ''} onChange={(e) => setDeger(e.target.value)} /><small className="soluk">{(deger || '').trim().length} / en az {a.min || 60} karakter. Yanıtınızı yöneticiniz raporda görebilir.</small></label>;
}

// Türkçe sayı yazımı: 12.500,50 ve 12500,5 aynı sayıdır.
const sayi = (s) => { const t = String(s).trim().replace(/\s/g, ''); return t ? Number(t.includes(',') || /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t) : NaN; };

function Adim({ a, no, ders, ilerleme, ilkCozum, cozuldu, ileri, son }) {
  const [deger, setDeger] = useState(a.t === 'yaz' ? a.yanit || '' : null);
  const [sonuc, setSonuc] = useState(ilkCozum);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const sorulu = a.t !== 'anlat';
  const tamam = !sorulu || !!sonuc?.dogru;
  const kalan = useBirimSuresi(ilerleme, no, ders.sureler[no - 1], tamam);
  const hazir = a.t === 'coklu' ? deger?.length === a.adet : a.t === 'esle' ? deger && !deger.includes(-1) : a.t === 'hesap' ? Number.isFinite(sayi(deger ?? '')) : true;
  async function gonder(v) {
    const y = a.t === 'hesap' ? sayi(deger) : a.t === 'sirala' ? deger || a.o.map((_, i) => i) : v ?? deger;
    setBekle(true); setHata('');
    try {
      const r = await api(`/dersler/${ders.id}/adim`, 'POST', { no, yanit: y });
      setSonuc(r); if (r.dogru) cozuldu(no, r);
    } catch (e) { setHata(e.message); }
    setBekle(false);
  }
  const degis = (v) => { setDeger(v); if (!sonuc?.dogru) setSonuc(null); };
  return (
    <div className="adim">
      <p className="ust-yazi">{AD[a.t]}</p>
      {sorulu ? <h2 className="adim-soru">{a.s}</h2> : <h2>{a.b}</h2>}
      {!sorulu ? a.m.map((m, i) => <p key={i} className="adim-metin">{m}</p>) : null}
      <Gorsel g={a.g} />
      {sorulu ? (
        <>
          {a.t === 'coklu' ? <p className="soluk">{a.adet} seçenek işaretleyin.</p> : null}
          <Yanit a={a} deger={deger} setDeger={degis} sonuc={sonuc} kapali={bekle || !!sonuc?.dogru} gonder={gonder} />
          {a.t !== 'tek' && !sonuc?.dogru ? <button type="button" className="dugme birincil bas" disabled={!hazir || bekle} onClick={() => gonder()}>Yanıtı kontrol et</button> : null}
          {hata ? <p className="hata" role="alert">{hata}</p> : null}
          {sonuc ? <p className={`geri-bildirim ${sonuc.dogru ? 'iyi' : ''}`} role="status"><strong>{sonuc.dogru ? (a.t === 'yaz' ? 'Kaydedildi. Örnek yanıt:' : 'Doğru.') : 'Bir daha düşünün.'}</strong> {sonuc.geri}</p> : null}
        </>
      ) : null}
      <div className="adim-alt">
        <span className="soluk" role="status">{!tamam ? 'Devam etmek için soruyu çözün.' : kalan ? `Devam düğmesi ${kalan} sn sonra açılır.` : ''}</span>
        <button type="button" className="dugme birincil" disabled={!tamam || kalan > 0} onClick={ileri}>{son ? 'Dersi bitir' : 'Devam et'}</button>
      </div>
    </div>
  );
}

export function EtkilesimOynatici({ ders, ilerleme, bitti }) {
  const n = ders.adimlar.length;
  const [no, setNo] = useState(() => { for (let i = 1; i <= n; i++) if (!ders.gorulen.includes(i)) return i; return 1; });
  const [cozum, setCozum] = useState(() => Object.fromEntries(ders.adimlar.flatMap((a, i) => (a.cozuldu ? [[i + 1, { dogru: true, geri: a.geri }]] : []))));
  const [son, setSon] = useState(false);
  const [sesli, setSesli] = useState(true);
  const ses = useRef(null);
  const ust = useRef(null);
  const a = ders.adimlar[no - 1];
  const { oynuyor, gorulen } = ilerleme;

  useEffect(() => {
    const s = ses.current;
    if (!s) return undefined;
    s.pause(); oynuyor.current = false;
    if (son || !sesli || a.bas === undefined) return undefined;
    const bitis = a.bas + a.uz;
    const dur = () => { if (s.currentTime >= bitis) s.pause(); };
    const basla = () => { s.currentTime = a.bas; s.play().catch(() => {}); };
    s.addEventListener('timeupdate', dur);
    if (s.readyState) basla(); else s.addEventListener('loadedmetadata', basla, { once: true });
    return () => { s.pause(); s.removeEventListener('timeupdate', dur); s.removeEventListener('loadedmetadata', basla); };
  }, [no, sesli, son, a, oynuyor]);
  useEffect(() => () => { oynuyor.current = false; }, [oynuyor]);

  const gec = (x) => { setNo(x); setSon(false); ust.current?.scrollIntoView({ block: 'start' }); };
  const acik = (x) => gorulen.current.has(x) || x === 1 || gorulen.current.has(x - 1);
  return (
    <section className="kart etkilesim" ref={ust}>
      <div className="adim-bas">
        <nav className="adim-noktalar" aria-label="Adımlar">{ders.adimlar.map((_, i) => (
          <button key={i} type="button" disabled={!acik(i + 1)} aria-current={!son && no === i + 1 ? 'step' : undefined} aria-label={`${i + 1}. adım`} className={gorulen.current.has(i + 1) ? 'tamam' : ''} onClick={() => gec(i + 1)} />))}</nav>
        <span className="soluk">{no} / {n}</span>
        {ders.dosyaVar ? <button type="button" className="dugme kucuk" aria-pressed={sesli} onClick={() => setSesli(!sesli)}>{sesli ? 'Sesi kapat' : 'Sesi aç'}</button> : null}
      </div>
      {ders.dosyaVar ? <audio ref={ses} src={`/api/dosya/${ders.id}`} preload="auto" onPlay={() => { oynuyor.current = true; }} onPause={() => { oynuyor.current = false; }} /> : null}
      {son ? <div className="adim"><h2>Bu ders bitti</h2><p>Bütün adımları tamamladınız. Üstteki noktalardan istediğiniz adıma dönebilirsiniz.</p>{bitti}</div>
        : <Adim key={no} a={a} no={no} ders={ders} ilerleme={ilerleme} ilkCozum={cozum[no] || null} son={no === n}
          cozuldu={(x, r) => setCozum((c) => ({ ...c, [x]: r }))} ileri={() => (no === n ? setSon(true) : gec(no + 1))} />}
      {ders.dosyaVar ? <p className="soluk kucuk-yazi">Seslendirme yapay zekâ ile üretilmiştir.</p> : null}
    </section>
  );
}

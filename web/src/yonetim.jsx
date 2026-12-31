import { useRef, useState } from 'react';
import { api, dosyaGonder, git, sureYaz, tarihYaz, TUR, dkYaz, anYaz } from './api.js';
import { useVeri, Bekle, Cubuk, useSuzgec } from './ogrenci.jsx';
import { Kapak } from './kapak.jsx';

const KABUL = { video: '.mp4,.m4v,.webm', slayt: '.pdf,.pptx,.ppt,.odp', pdf: '.pdf' };

// Hata gösteren, işlem sürerken kilitlenen form sarmalayıcı.
function useIslem(sonra) {
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  async function calistir(is) {
    setHata(''); setBekle(true);
    try { await is(); await sonra?.(); return true; } catch (e) { setHata(e.message); return false; } finally { setBekle(false); }
  }
  return { hata, bekle, calistir, setHata };
}

export function YonetimEgitimler() {
  const v = useVeri('/yonetim/egitimler');
  const [baslik, setBaslik] = useState('');
  const [acik, setAcik] = useState(false);
  const is = useIslem();
  async function ekle(e) {
    e.preventDefault();
    await is.calistir(async () => { const r = await api('/yonetim/egitimler', 'POST', { baslik, aciklama: '', baraj: 70 }); git(`/yonetim/egitim/${r.id}`); });
  }
  return (
    <>
      <header className="sayfa-bas satir arali"><h1>Eğitim yönetimi</h1>
        {acik ? null : <button type="button" className="dugme birincil" onClick={() => setAcik(true)}>Yeni eğitim</button>}</header>
      {acik ? <form className="kart satir-form" onSubmit={ekle}>
        <label className="buyur">Eğitimin adı<input value={baslik} onChange={(e) => setBaslik(e.target.value)} placeholder="Örneğin: İş Sağlığı ve Güvenliği" maxLength={150} required autoFocus /></label>
        <button className="dugme birincil" disabled={is.bekle}>Eğitim oluştur</button>
        <button type="button" className="dugme" onClick={() => setAcik(false)}>Vazgeç</button>
        {is.hata ? <p className="hata">{is.hata}</p> : null}
      </form> : null}
      <Bekle v={v}>{(liste) => (liste.length ? <EgitimTablosu tum={liste} /> : <p className="bos kart soluk">Henüz eğitim yok. "Yeni eğitim" ile ilkini oluşturun.</p>)}</Bekle>
    </>
  );
}
function EgitimTablosu({ tum }) {
  const [liste, suzgec] = useSuzgec(tum);
  const top = (k) => tum.reduce((t, e) => t + e[k], 0);
  return (
    <>
      <div className="olcut-satir">
        <div className="kart olcut"><span>Yayındaki eğitim</span><strong>{tum.filter((e) => e.yayinda).length}</strong></div>
        <div className="kart olcut"><span>Toplam atama</span><strong>{top('hedef')}</strong></div>
        <div className="kart olcut"><span>Tamamlanan atama</span><strong>{top('tamamlayan')}</strong></div>
        <div className="kart olcut"><span>Süresi geçen</span><strong className={top('geciken') ? 'uyari-yazi' : ''}>{top('geciken')}</strong></div>
      </div>
      {suzgec}
      <div className="kart tablo-kutu">
        <table>
          <thead><tr><th>Eğitim</th><th>Durum</th><th className="sayi">Ders</th><th className="sayi">Atanan</th><th className="sayi">Tamamlayan</th><th className="sayi">Geciken</th><th>Ortalama ilerleme</th></tr></thead>
          <tbody>{liste.map((e) => (
            <tr key={e.id}>
              <td><a className="yonetim-ad" href={`#/yonetim/egitim/${e.id}`}><Kapak alan={e.alan} seviye={e.seviye} /><span>{e.kod ? <span className="kod">{e.kod}</span> : null}<strong>{e.baslik}</strong></span></a></td>
              <td><span className={`etiket ${e.yayinda ? 'iyi' : ''}`}>{e.yayinda ? 'Yayında' : 'Taslak'}</span></td>
              <td className="sayi">{e.ders}</td><td className="sayi">{e.hedef}</td><td className="sayi">{e.tamamlayan}</td>
              <td className="sayi">{e.geciken ? <span className="uyari-yazi">{e.geciken}</span> : 0}</td>
              <td><span className="ders-yuzde"><Cubuk yuzde={e.ortalama} /><span>%{e.ortalama}</span></span></td>
            </tr>))}</tbody>
        </table>
        {liste.length ? null : <p className="bos soluk">Bu seçime uyan eğitim yok.</p>}
      </div>
    </>
  );
}

function SoruFormu({ soru, egitimId, dersId, dersTur, kapat, yenile }) {
  const [f, setF] = useState(soru ? { ...soru, konum: soru.konum ?? '' } : { metin: '', secenekler: ['', '', '', ''], dogru: 0, aciklama: '', konum: '', kritik: false });
  const is = useIslem(yenile);
  const secenek = (i, v) => setF({ ...f, secenekler: f.secenekler.map((s, j) => (j === i ? v : s)) });
  async function kaydet(e) {
    e.preventDefault();
    const govde = { ...f, konum: f.konum === '' ? null : Number(f.konum), dersId };
    if (await is.calistir(() => (soru ? api(`/yonetim/sorular/${soru.id}`, 'PUT', govde) : api(`/yonetim/egitimler/${egitimId}/sorular`, 'POST', govde)))) kapat();
  }
  const konumlu = dersTur === 'video' || dersTur === 'slayt' || dersTur === 'pdf';
  return (
    <form className="soru-form" onSubmit={kaydet}>
      <label>Soru<textarea value={f.metin} onChange={(e) => setF({ ...f, metin: e.target.value })} rows={2} maxLength={1000} required autoFocus /></label>
      <fieldset>
        <legend>Seçenekler (doğru olanı işaretleyin)</legend>
        {f.secenekler.map((s, i) => (
          <div className="secenek-satir" key={i}>
            <input type="radio" name="dogru" checked={f.dogru === i} onChange={() => setF({ ...f, dogru: i })} aria-label={`${String.fromCharCode(65 + i)} doğru yanıt`} />
            <input value={s} onChange={(e) => secenek(i, e.target.value)} placeholder={`${String.fromCharCode(65 + i)} seçeneği`} maxLength={300} required aria-label={`${String.fromCharCode(65 + i)} seçeneği`} />
            {f.secenekler.length > 2 ? <button type="button" className="dugme kucuk" onClick={() => setF({ ...f, secenekler: f.secenekler.filter((_, j) => j !== i), dogru: f.dogru > i || f.dogru === f.secenekler.length - 1 ? Math.max(0, f.dogru - 1) : f.dogru })}>Sil</button> : null}
          </div>))}
        {f.secenekler.length < 6 ? <button type="button" className="dugme kucuk" onClick={() => setF({ ...f, secenekler: [...f.secenekler, ''] })}>Seçenek ekle</button> : null}
      </fieldset>
      <label>Açıklama (doğru yanıttan sonra gösterilir, isteğe bağlı)
        <input value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} maxLength={1000} /></label>
      {dersId === null ? <label className="onay"><input type="checkbox" checked={!!f.kritik} onChange={(e) => setF({ ...f, kritik: e.target.checked })} /><span><strong>Kritik soru</strong><small>Yanlışsa, puan barajı geçse de sınav geçilmez.</small></span></label> : null}
      {konumlu ? (
        <label>{dersTur === 'video' ? 'Videonun kaçıncı saniyesinde sorulsun?' : 'Kaçıncı sayfadan sonra sorulsun?'}
          <input type="number" min={dersTur === 'video' ? 0 : 1} value={f.konum} onChange={(e) => setF({ ...f, konum: e.target.value })} className="dar" />
          <small className="soluk">Boş bırakılırsa soru içeriğin altında durur. Doldurulursa içerik o noktada durur ve soru yanıtlanmadan devam etmez.</small></label>
      ) : null}
      {is.hata ? <p className="hata">{is.hata}</p> : null}
      <p className="satir"><button className="dugme birincil" disabled={is.bekle}>Soruyu kaydet</button><button type="button" className="dugme" onClick={kapat}>Vazgeç</button></p>
    </form>
  );
}

function SoruListesi({ sorular, egitimId, dersId = null, dersTur, yenile }) {
  const [acik, setAcik] = useState(null); // 'yeni' ya da soru id
  const is = useIslem(yenile);
  const konumYazi = (q) => (q.konum === null ? '' : dersTur === 'video' ? `${sureYaz(q.konum) || '0 sn'} noktasında` : `${q.konum}. sayfadan sonra`);
  return (
    <div className="soru-liste">
      {sorular.map((q, i) => (acik === q.id
        ? <SoruFormu key={q.id} soru={q} egitimId={egitimId} dersId={dersId} dersTur={dersTur} kapat={() => setAcik(null)} yenile={yenile} />
        : (
          <div className="soru-ozet" key={q.id}>
            <div><strong>{i + 1}. {q.metin}</strong>
              <span className="soluk"> Doğru: {String.fromCharCode(65 + q.dogru)}) {q.secenekler[q.dogru]}{konumYazi(q) ? ` · ${konumYazi(q)}` : ''}{q.kritik ? ' · Kritik' : ''}</span></div>
            <span className="satir">
              <button type="button" className="dugme kucuk" onClick={() => setAcik(q.id)}>Düzenle</button>
              <button type="button" className="dugme kucuk tehlike" onClick={() => window.confirm('Soru silinsin mi?') && is.calistir(() => api(`/yonetim/sorular/${q.id}`, 'DELETE'))}>Sil</button>
            </span>
          </div>)))}
      {is.hata ? <p className="hata">{is.hata}</p> : null}
      {acik === 'yeni'
        ? <SoruFormu egitimId={egitimId} dersId={dersId} dersTur={dersTur} kapat={() => setAcik(null)} yenile={yenile} />
        : <button type="button" className="dugme kucuk" onClick={() => setAcik('yeni')}>Soru ekle</button>}
    </div>
  );
}

function videoSuresi(dosya) {
  return new Promise((coz) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); coz(Number.isFinite(v.duration) ? Math.round(v.duration) : null); };
    v.onerror = () => coz(null);
    v.src = URL.createObjectURL(dosya);
  });
}

function DersEkle({ egitimId, yenile }) {
  const [baslik, setBaslik] = useState('');
  const [tur, setTur] = useState('video');
  const [dosya, setDosya] = useState(null);
  const [oran, setOran] = useState(null);
  const [anahtar, setAnahtar] = useState(0);
  const is = useIslem(yenile);
  async function ekle(e) {
    e.preventDefault();
    const tamam = await is.calistir(async () => {
      const form = new FormData();
      form.set('baslik', baslik); form.set('tur', tur);
      if (tur !== 'soru') {
        if (tur === 'video') { const s = await videoSuresi(dosya); if (s) form.set('sure', String(s)); }
        form.set('dosya', dosya);
      }
      setOran(0);
      await dosyaGonder(`/yonetim/egitimler/${egitimId}/dersler`, form, setOran);
    });
    setOran(null);
    if (tamam) { setBaslik(''); setDosya(null); setAnahtar((n) => n + 1); }
  }
  return (
    <form className="kart ders-ekle" onSubmit={ekle}>
      <h3>Ders ekle</h3>
      <div className="alanlar">
        <label className="buyur">Ders başlığı<input value={baslik} onChange={(e) => setBaslik(e.target.value)} maxLength={150} required /></label>
        <label>Tür<select value={tur} onChange={(e) => { setTur(e.target.value); setDosya(null); setAnahtar((n) => n + 1); }}>
          <option value="video">Video</option><option value="slayt">Slayt</option><option value="pdf">PDF</option><option value="soru">Yalnız sorular</option>
        </select></label>
        {tur !== 'soru' ? <label className="buyur">Dosya<input key={anahtar} type="file" accept={KABUL[tur]} onChange={(e) => setDosya(e.target.files[0] || null)} required /></label> : null}
      </div>
      <p className="soluk kucuk-yazi">
        {tur === 'video' ? 'MP4 ya da WebM, en çok 2 GB. İzlenen süre ölçülür; videonun %90\'ı izlenince içerik tamamlanır.' : null}
        {tur === 'slayt' ? 'PowerPoint sunumunu "PDF olarak dışa aktar" ile kaydedip PDF\'i yükleyin. Her slayt bir sayfa olarak gösterilir.' : null}
        {tur === 'pdf' ? 'PDF sayfa sayfa gösterilir; bütün sayfalar görülünce içerik tamamlanır.' : null}
        {tur === 'soru' ? 'Dosyasız ders. Eklendikten sonra altına çoktan seçmeli sorular yazılır.' : null}
      </p>
      {oran !== null ? <p className="ders-yuzde" role="status"><Cubuk yuzde={Math.round(oran * 100)} /><span>{oran < 1 ? `Yükleniyor %${Math.round(oran * 100)}` : 'İşleniyor…'}</span></p> : null}
      {is.hata ? <p className="hata">{is.hata}</p> : null}
      <button className="dugme birincil" disabled={is.bekle}>Dersi ekle</button>
    </form>
  );
}

// Dersin dosyasını yerinde yeniler; sorular ve personelin ilerlemesi kalır.
function DosyaDegistir({ d, egitimId, is }) {
  const giris = useRef(null);
  const [oran, setOran] = useState(null);
  function sec(ev) {
    const dosya = ev.target.files[0];
    ev.target.value = '';
    if (!dosya || !window.confirm(`"${d.baslik}" dersinin dosyası "${dosya.name}" ile değiştirilsin mi? Sorular ve personelin ilerlemesi kalır.`)) return;
    const f = new FormData();
    f.set('baslik', d.baslik); f.set('tur', d.tur); f.set('degistir', String(d.id)); f.set('dosya', dosya);
    setOran(0);
    is.calistir(() => dosyaGonder(`/yonetim/egitimler/${egitimId}/dersler`, f, setOran)).finally(() => setOran(null));
  }
  return (
    <>
      <input ref={giris} type="file" accept={KABUL[d.tur]} onChange={sec} hidden aria-label={`${d.baslik}: yeni dosya`} />
      <button type="button" className="dugme kucuk" disabled={is.bekle} onClick={() => giris.current.click()}>{oran === null ? 'Dosyayı değiştir' : oran < 1 ? `Yükleniyor %${Math.round(oran * 100)}` : 'İşleniyor…'}</button>
    </>
  );
}

function Dersler({ e, yenile }) {
  const is = useIslem(yenile);
  const [acik, setAcik] = useState(null);
  const olcu = (d) => (d.tur === 'video' ? sureYaz(d.olcu) : d.olcu ? `${d.olcu} ${d.tur === 'etkilesim' ? 'adım' : 'sayfa'}` : '');
  return (
    <>
      {is.hata ? <p className="hata">{is.hata}</p> : null}
      <ol className="ders-liste">
        {e.dersler.map((d, i) => (
          <li className="kart" key={d.id}>
            <div className="ders-satir">
              <span className="sira">{i + 1}</span>
              <span className="ders-ad"><strong>{d.baslik}</strong>
                <span className="soluk">{[TUR[d.tur], olcu(d), d.dosyaAdi, `${d.sorular.length} soru`].filter(Boolean).join(' · ')}</span></span>
              <span className="satir">
                <button type="button" className="dugme kucuk" disabled={i === 0 || is.bekle} onClick={() => is.calistir(() => api(`/yonetim/dersler/${d.id}`, 'PUT', { yon: 'yukari' }))} aria-label="Yukarı taşı">↑</button>
                <button type="button" className="dugme kucuk" disabled={i === e.dersler.length - 1 || is.bekle} onClick={() => is.calistir(() => api(`/yonetim/dersler/${d.id}`, 'PUT', { yon: 'asagi' }))} aria-label="Aşağı taşı">↓</button>
                <button type="button" className="dugme kucuk" onClick={() => setAcik(acik === d.id ? null : d.id)} aria-expanded={acik === d.id}>Sorular</button>
                <a className="dugme kucuk" href={`#/ders/${d.id}`}>Önizle</a>
                {KABUL[d.tur] ? <DosyaDegistir d={d} egitimId={e.id} is={is} /> : null}
                <button type="button" className="dugme kucuk tehlike" onClick={() => window.confirm(`"${d.baslik}" dersi, dosyası ve personelin bu dersteki ilerlemesi silinsin mi?`) && is.calistir(() => api(`/yonetim/dersler/${d.id}`, 'DELETE'))}>Sil</button>
              </span>
            </div>
            {acik === d.id ? <SoruListesi sorular={d.sorular} egitimId={e.id} dersId={d.id} dersTur={d.tur} yenile={yenile} /> : null}
          </li>))}
      </ol>
      <DersEkle egitimId={e.id} yenile={yenile} />
    </>
  );
}

function Atamalar({ e, yenile }) {
  const dep = useVeri('/yonetim/departmanlar');
  const kisi = useVeri('/yonetim/personel');
  const [hedef, setHedef] = useState('');
  const [son, setSon] = useState('');
  const is = useIslem(yenile);
  async function ekle(ev) {
    ev.preventDefault();
    const [tur, id] = hedef.split(':');
    if (await is.calistir(() => api(`/yonetim/egitimler/${e.id}/atamalar`, 'POST', { [tur === 'd' ? 'departmanId' : 'kisiId']: Number(id), sonTarih: son || null }))) setHedef('');
  }
  return (
    <>
      {e.herkeseAcik ? <p className="kart bilgi">Bu eğitim herkese açık: bütün aktif personel görür. Aşağıdaki atamalar yalnız son tarih vermek için kullanılır.</p> : null}
      <form className="kart satir-form" onSubmit={ekle}>
        <label className="buyur">Kime atansın?<select value={hedef} onChange={(ev) => setHedef(ev.target.value)} required>
          <option value="">Seçin</option>
          <optgroup label="Departmanlar">{(dep.veri || []).map((d) => <option key={d.id} value={`d:${d.id}`}>{d.ad} ({d.kisi} kişi)</option>)}</optgroup>
          <optgroup label="Kişiler">{(kisi.veri || []).filter((k) => k.aktif).map((k) => <option key={k.id} value={`k:${k.id}`}>{k.ad}</option>)}</optgroup>
        </select></label>
        <label>Son tarih (isteğe bağlı)<input type="date" value={son} onChange={(ev) => setSon(ev.target.value)} /></label>
        <button className="dugme birincil" disabled={is.bekle}>Ata</button>
        {is.hata ? <p className="hata">{is.hata}</p> : null}
      </form>
      {e.atamalar.length ? (
        <div className="kart tablo-kutu"><table>
          <thead><tr><th>Atanan</th><th>Tür</th><th>Son tarih</th><th /></tr></thead>
          <tbody>{e.atamalar.map((a) => (
            <tr key={a.id}><td><strong>{a.departman || a.kisi}</strong></td><td>{a.departman ? 'Departman' : 'Kişi'}</td><td>{tarihYaz(a.sonTarih) || 'Yok'}</td>
              <td className="sag"><button type="button" className="dugme kucuk tehlike" onClick={() => is.calistir(() => api(`/yonetim/atamalar/${a.id}`, 'DELETE'))}>Atamayı kaldır</button></td></tr>))}</tbody>
        </table></div>
      ) : <p className="bos kart soluk">Henüz atama yok. Eğitim yayında olsa bile atanmayan personel göremez.</p>}
    </>
  );
}

function csvIndir(e, r) {
  const dk = (sn) => (sn / 60).toFixed(1).replace('.', ',');
  const satirlar = [['Personel', 'Departman', 'İlerleme %', 'Sınav puanı', 'Deneme', 'Başladı', 'Bitirdi', 'İçerik süresi (dk)', 'Sınav süresi (dk)', 'En az içerik süresi (dk)', 'İlk denemede doğru %'],
    ...r.map((x) => [x.ad, x.departman, x.yuzde, x.sinavPuani, x.deneme, anYaz(x.basladi), anYaz(x.bitti), dk(x.icerikSn), dk(x.sinavSn), dk(x.asgariSn), x.ilkDogru])];
  // Formül gibi başlayan metin Excel'de çalışmasın diye başına kesme işareti konur.
  const h = (d) => { const s = String(d ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([`\ufeff${satirlar.map((s) => s.map(h).join(';')).join('\r\n')}`], { type: 'text/csv' }));
  a.download = `${e.kod || 'egitim'}-rapor.csv`; a.click(); URL.revokeObjectURL(a.href);
}

function KisiAyrinti({ egitimId, kisiId }) {
  const v = useVeri(`/yonetim/egitimler/${egitimId}/kisi/${kisiId}`);
  return <Bekle v={v}>{(k) => (
    <section className="kart kisi-ayrinti">
      <h3>{k.ad}</h3>
      <div className="tablo-kutu"><table>
        <thead><tr><th>Ders</th><th>İlerleme</th><th className="sayi">Süre</th><th className="sayi">En az</th><th>Başladı</th><th>Bitirdi</th></tr></thead>
        <tbody>{k.dersler.map((d) => <tr key={d.id}><td>{d.baslik}</td><td>%{d.yuzde}</td><td className="sayi">{dkYaz(d.etkinSn)}</td><td className="sayi">{dkYaz(d.asgariSn)}</td><td>{anYaz(d.ilk)}</td><td>{anYaz(d.bitis)}</td></tr>)}</tbody>
      </table></div>
      {k.denemeler.map((d, i) => (
        <div key={i}><p><strong>{i + 1}. sınav denemesi: {d.puan} puan, {d.gecti ? 'geçti' : 'kaldı'}{d.sureSn !== null ? `, ${dkYaz(d.sureSn)}` : ''}</strong></p>
          <ul className="kazanim-sonuc">{d.kazanim.map((x) => <li key={x.ad}><Cubuk yuzde={Math.round((x.dogru / x.toplam) * 100)} tamam={x.dogru === x.toplam} /><b>{x.dogru}/{x.toplam}</b><span>{x.ad}</span></li>)}</ul></div>))}
      {k.dersler.flatMap((d) => d.yazilanlar).map((y, i) => <div key={i} className="yazilan"><strong>{y.soru}</strong><p>{y.yanit}</p></div>)}
    </section>)}</Bekle>;
}

function Rapor({ e }) {
  const r = e.rapor;
  const [acik, setAcik] = useState(null);
  if (!r.length) return <p className="bos kart soluk">Bu eğitim henüz kimseye atanmadı.</p>;
  const tamam = r.filter((x) => x.tamam).length;
  const departmanlar = [...new Set(r.map((x) => x.departman || 'Departmansız'))].sort((a, b) => a.localeCompare(b, 'tr'));
  return (
    <>
      <div className="olcut-satir">
        <div className="kart olcut"><span>Atanan</span><strong>{r.length}</strong></div>
        <div className="kart olcut"><span>Tamamlayan</span><strong>{tamam}</strong></div>
        <div className="kart olcut"><span>Tamamlama oranı</span><strong>%{Math.round((tamam / r.length) * 100)}</strong></div>
        <div className="kart olcut"><span>Süresi geçen</span><strong className={r.some((x) => x.gecikti) ? 'uyari-yazi' : ''}>{r.filter((x) => x.gecikti).length}</strong></div>
      </div>
      <h3>Departmana göre</h3>
      <div className="kart tablo-kutu"><table>
        <thead><tr><th>Departman</th><th className="sayi">Kişi</th><th className="sayi">Tamamlayan</th><th>Ortalama ilerleme</th></tr></thead>
        <tbody>{departmanlar.map((d) => {
          const g = r.filter((x) => (x.departman || 'Departmansız') === d);
          const ort = Math.round(g.reduce((a, x) => a + x.yuzde, 0) / g.length);
          return <tr key={d}><td><strong>{d}</strong></td><td className="sayi">{g.length}</td><td className="sayi">{g.filter((x) => x.tamam).length}</td>
            <td><span className="ders-yuzde"><Cubuk yuzde={ort} /><span>%{ort}</span></span></td></tr>;
        })}</tbody>
      </table></div>
      <div className="satir arali"><h3>Kişiye göre</h3><button type="button" className="dugme kucuk" onClick={() => csvIndir(e, r)}>Excel için indir (CSV)</button></div>
      <div className="kart tablo-kutu"><table className="rapor-tablo">
        <thead><tr><th>Personel</th><th>İlerleme</th><th className="sayi">Sınav</th><th>Başladı</th><th>Bitirdi</th><th className="sayi">İçerik süresi</th><th className="sayi">Sınav süresi</th><th className="sayi">İlk yanıtta doğru</th><th>Durum</th><th /></tr></thead>
        <tbody>{r.map((x) => (
          <tr key={x.id}><td><strong>{x.ad}</strong><br /><span className="soluk kucuk-yazi">{x.departman || 'Departmansız'}</span></td>
            <td><span className="ders-yuzde"><Cubuk yuzde={x.yuzde} tamam={x.tamam} /><span>%{x.yuzde}</span></span></td>
            <td className="sayi">{x.sinavPuani ?? ''}{x.deneme ? <><br /><span className="soluk kucuk-yazi">{x.deneme} deneme</span></> : null}</td>
            <td>{anYaz(x.basladi)}</td><td>{anYaz(x.bitti)}</td><td className="sayi">{x.icerikSn ? dkYaz(x.icerikSn) : ''}</td><td className="sayi">{x.sinavSn ? dkYaz(x.sinavSn) : ''}</td><td className="sayi">{x.ilkDogru === null ? '' : `%${x.ilkDogru}`}</td>
            <td><span className={`etiket ${x.tamam ? 'iyi' : x.gecikti ? 'uyari' : ''}`}>{x.tamam ? 'Tamamladı' : x.gecikti ? 'Süresi geçti' : x.yuzde || x.basladi ? 'Devam ediyor' : 'Başlamadı'}</span>{x.sonTarih ? <><br /><span className="soluk kucuk-yazi">Son: {tarihYaz(x.sonTarih)}</span></> : null}</td>
            <td>{x.basladi ? <button type="button" className="dugme kucuk" aria-expanded={acik === x.id} onClick={() => setAcik(acik === x.id ? null : x.id)}>Ayrıntı</button> : null}</td></tr>))}</tbody>
      </table></div>
      {acik ? <KisiAyrinti key={acik} egitimId={e.id} kisiId={acik} /> : null}
      <p className="soluk">Bu eğitimin içerikleri en az {dkYaz(r[0].asgariSn)} sürer. İçerik süresi, sayfa açık ve kişi etkinken geçen süredir; sunucuda ölçülür. Sekme gizlenince ya da 90 saniye hareketsiz kalınınca durur.</p>
    </>
  );
}

function Ayarlar({ e, yenile }) {
  const [f, setF] = useState({ baslik: e.baslik, aciklama: e.aciklama, baraj: e.baraj, yayinda: e.yayinda, herkeseAcik: e.herkeseAcik, sinavAdet: e.sinavAdet ?? '', sinavHak: e.sinavHak ?? '' });
  const [kaydedildi, setKaydedildi] = useState(false);
  const is = useIslem(yenile);
  const sil = useIslem();
  const degis = (k, v) => { setF({ ...f, [k]: v }); setKaydedildi(false); };
  return (
    <form className="kart dikey-form" onSubmit={async (ev) => { ev.preventDefault(); setKaydedildi(await is.calistir(() => api(`/yonetim/egitimler/${e.id}`, 'PUT', { ...f, baraj: Number(f.baraj), sinavAdet: f.sinavAdet || null, sinavHak: f.sinavHak || null }))); }}>
      <label>Başlık<input value={f.baslik} onChange={(ev) => degis('baslik', ev.target.value)} maxLength={150} required /></label>
      <label>Açıklama<textarea value={f.aciklama} onChange={(ev) => degis('aciklama', ev.target.value)} rows={3} maxLength={2000} /></label>
      <label>Sınav geçme barajı (%)<input type="number" min={1} max={100} value={f.baraj} onChange={(ev) => degis('baraj', ev.target.value)} className="dar" required /></label>
      <label>Sınavda sorulacak soru sayısı<input type="number" min={1} max={200} value={f.sinavAdet} onChange={(ev) => degis('sinavAdet', ev.target.value)} className="dar" /><small className="soluk">Havuzda {e.sinavSorulari.length} soru var. Boş bırakılırsa hepsi sorulur.</small></label>
      <label>Sınav hakkı<input type="number" min={1} max={20} value={f.sinavHak} onChange={(ev) => degis('sinavHak', ev.target.value)} className="dar" /><small className="soluk">Haklar bitince eğitim baştan alınır. Boş bırakılırsa sınır yoktur.</small></label>
      <label className="onay"><input type="checkbox" checked={f.yayinda} onChange={(ev) => degis('yayinda', ev.target.checked)} /><span><strong>Yayında</strong><small className="soluk">Kapalıyken eğitimi yalnız yöneticiler görür.</small></span></label>
      <label className="onay"><input type="checkbox" checked={f.herkeseAcik} onChange={(ev) => degis('herkeseAcik', ev.target.checked)} /><span><strong>Herkese açık</strong><small className="soluk">Atama beklemeden bütün aktif personele görünür.</small></span></label>
      {is.hata || sil.hata ? <p className="hata">{is.hata || sil.hata}</p> : null}
      <p className="satir arali">
        <span className="satir"><button className="dugme birincil" disabled={is.bekle}>Ayarları kaydet</button>{kaydedildi ? <span className="iyi-yazi" role="status">Kaydedildi</span> : null}</span>
        <button type="button" className="dugme tehlike" onClick={() => window.confirm(`"${e.baslik}" eğitimi; bütün dersleri, dosyaları, soruları ve personelin ilerlemesiyle birlikte kalıcı olarak silinsin mi?`) && sil.calistir(async () => { await api(`/yonetim/egitimler/${e.id}`, 'DELETE'); git('/yonetim'); })}>Eğitimi sil</button>
      </p>
    </form>
  );
}

export function YonetimEgitim({ id }) {
  const v = useVeri(`/yonetim/egitimler/${id}`);
  const [sekme, setSekme] = useState('dersler');
  const SEKME = [['dersler', 'Dersler'], ['sinav', 'Sınav'], ['atamalar', 'Atamalar'], ['rapor', 'Rapor'], ['ayarlar', 'Ayarlar']];
  return (
    <Bekle v={v}>{(e) => (
      <>
        <a className="geri" href="#/yonetim">← Eğitimler</a>
        <header className="sayfa-bas satir arali">
          <div><h1>{e.baslik}</h1>
            <p className="satir"><span className={`etiket ${e.yayinda ? 'iyi' : ''}`}>{e.yayinda ? 'Yayında' : 'Taslak'}</span>
              <span className="soluk">{e.dersler.length} ders · {e.sinavSorulari.length} sınav sorusu · {e.rapor.length} kişiye atanmış</span></p></div>
          <a className="dugme" href={`#/egitim/${e.id}`}>Personel gözüyle gör</a>
        </header>
        <div className="sekmeler" role="tablist">
          {SEKME.map(([k, ad]) => <button key={k} type="button" role="tab" aria-selected={sekme === k} className={sekme === k ? 'secili' : ''} onClick={() => setSekme(k)}>{ad}</button>)}
        </div>
        {sekme === 'dersler' ? <Dersler e={e} yenile={v.yenile} /> : null}
        {sekme === 'sinav' ? (
          <section className="kart">
            <h3>Eğitim sonu sınavı</h3>
            <p className="soluk">Bütün dersler tamamlanınca açılır. Sorular her girişte karışık sırayla gelir; %{e.baraj} ve üzeri alan geçer, kalan tekrar girebilir. Soru yoksa eğitim yalnız derslerle tamamlanır.</p>
            <SoruListesi sorular={e.sinavSorulari} egitimId={e.id} yenile={v.yenile} />
          </section>) : null}
        {sekme === 'atamalar' ? <Atamalar e={e} yenile={v.yenile} /> : null}
        {sekme === 'rapor' ? <Rapor e={e} /> : null}
        {sekme === 'ayarlar' ? <Ayarlar key={e.id} e={e} yenile={v.yenile} /> : null}
      </>)}</Bekle>
  );
}

const DURUM = { yeni: ['iyi', 'Eklenecek'], var: ['', 'Zaten kayıtlı'], hata: ['kotu', 'Hatalı'] };
const csvHucre = (v) => `"${String(v ?? '').replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
function girisListesiIndir(kisiler) {
  const satir = [['Ad soyad', 'Kullanıcı adı', 'Şifre', 'Departman'], ...kisiler.map((k) => [k.ad, k.kullaniciAdi, k.sifre || 'Excel listesindeki şifre', k.departman])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + satir.map((s) => s.map(csvHucre).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'denge-akademi-giris-bilgileri.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function ExceldenEkle({ kapat, yenile }) {
  const [dosya, setDosya] = useState(null);
  const [liste, setListe] = useState(null);
  const [eklenen, setEklenen] = useState(null);
  const is = useIslem();
  const gonder = (d, onay) => { const f = new FormData(); if (onay) f.append('onay', '1'); f.append('dosya', d); return dosyaGonder('/yonetim/personel/excel', f, () => {}); };
  async function sec(d) {
    setListe(null); setDosya(d);
    if (d) await is.calistir(async () => setListe(await gonder(d)));
  }
  if (eklenen) return (
    <section className="kart dikey-form" style={{ marginBottom: 16 }} aria-live="polite">
      <h3>{eklenen.length} kişi eklendi</h3>
      <p>Giriş bilgilerini şimdi indirin. Sistemin ürettiği şifreler bu sayfadan çıkınca bir daha gösterilmez; unutulan şifreyi kişinin “Düzenle” sayfasından yenilersiniz.</p>
      <p className="satir"><button type="button" className="dugme birincil" onClick={() => girisListesiIndir(eklenen)}>Giriş bilgilerini indir</button><button type="button" className="dugme" onClick={kapat}>Kapat</button></p>
    </section>);
  const say = (d) => liste.kisiler.filter((k) => k.durum === d).length;
  return (
    <section className="kart dikey-form" style={{ marginBottom: 16 }}>
      <h3>Excel’den kişi ekle</h3>
      <p>Şablonu indirip doldurun, sonra dosyayı seçin. Eklenmeden önce liste burada gösterilir. <a href="/sablon/denge-akademi-kullanici-listesi.xlsx" download>Excel şablonunu indir</a></p>
      <label>Doldurulmuş liste (.xlsx)<input type="file" accept=".xlsx" onChange={(e) => sec(e.target.files[0] || null)} disabled={is.bekle} /></label>
      {is.hata ? <p className="hata" role="alert">{is.hata}</p> : null}
      {liste ? (
        <>
          <p><strong>{say('yeni')} kişi eklenecek.</strong>{say('var') ? ` ${say('var')} kişi zaten kayıtlı, değişmeyecek.` : ''}{say('hata') ? ` ${say('hata')} satır hatalı, eklenmeyecek.` : ''}</p>
          {liste.yeniDepartmanlar.length ? <p className="uyari-yazi">Yeni açılacak departmanlar: <strong>{liste.yeniDepartmanlar.join(', ')}</strong>. Yazım hatası varsa Excel’de düzeltip dosyayı yeniden seçin.</p> : null}
          <div className="tablo-kutu"><table>
            <thead><tr><th>Satır</th><th>Ad soyad</th><th>Kullanıcı adı</th><th>Şifre</th><th>Departman</th><th>Yetki</th><th>Durum</th></tr></thead>
            <tbody>{[...liste.kisiler].sort((a, b) => (b.durum === 'hata') - (a.durum === 'hata')).map((k) => (
              <tr key={k.satir}><td>{k.satir}</td><td><strong>{k.ad}</strong></td><td>{k.kullaniciAdi}</td><td>{k.durum !== 'yeni' ? '' : k.sifreVar ? 'Listeden' : 'Üretilecek'}</td><td>{k.departman}</td><td>{k.rol === 'yonetici' ? 'Yönetici' : 'Personel'}</td>
                <td><span className={`etiket ${DURUM[k.durum][0]}`}>{DURUM[k.durum][1]}</span>{k.durum === 'hata' ? <small className="hata"> {k.neden}</small> : null}</td></tr>))}</tbody>
          </table></div>
        </>) : null}
      <p className="satir">
        {liste && say('yeni') ? <button type="button" className="dugme birincil" disabled={is.bekle} onClick={() => is.calistir(async () => { const s = await gonder(dosya, true); setEklenen(s.eklenen); await yenile(); })}>{is.bekle ? 'Ekleniyor…' : `${say('yeni')} kişiyi ekle`}</button> : null}
        <button type="button" className="dugme" onClick={kapat} disabled={is.bekle}>Vazgeç</button></p>
    </section>
  );
}

function KisiFormu({ kisi, departmanlar, kapat, yenile }) {
  const [f, setF] = useState(kisi ? { ...kisi, sifre: '' } : { ad: '', kullaniciAdi: '', rol: 'personel', departmanId: '', aktif: 1, sifre: '' });
  const is = useIslem(yenile);
  async function kaydet(e) {
    e.preventDefault();
    const govde = { ...f, departmanId: f.departmanId || null, aktif: !!f.aktif };
    if (await is.calistir(() => (kisi ? api(`/yonetim/personel/${kisi.id}`, 'PUT', govde) : api('/yonetim/personel', 'POST', govde)))) kapat();
  }
  return (
    <form className="kart dikey-form" onSubmit={kaydet}>
      <h3>{kisi ? `${kisi.ad} bilgileri` : 'Yeni kişi'}</h3>
      <div className="alanlar">
        <label className="buyur">Ad soyad<input value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} maxLength={100} required autoFocus /></label>
        <label className="buyur">Kullanıcı adı<input value={f.kullaniciAdi} onChange={(e) => setF({ ...f, kullaniciAdi: e.target.value })} minLength={3} maxLength={120} placeholder="ayse.yilmaz" autoCapitalize="none" autoComplete="off" spellCheck={false} required /></label>
        <label>Departman<select value={f.departmanId ?? ''} onChange={(e) => setF({ ...f, departmanId: e.target.value ? Number(e.target.value) : '' })}>
          <option value="">Yok</option>{departmanlar.map((d) => <option key={d.id} value={d.id}>{d.ad}</option>)}</select></label>
        <label>Yetki<select value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value })}><option value="personel">Personel</option><option value="yonetici">Yönetici</option></select></label>
        <label className="buyur">{kisi ? 'Yeni şifre (değişmeyecekse boş bırakın)' : 'Şifre (en az 8 karakter)'}
          <input type="password" value={f.sifre} onChange={(e) => setF({ ...f, sifre: e.target.value })} minLength={8} required={!kisi} autoComplete="new-password" /></label>
      </div>
      {kisi ? <label className="onay"><input type="checkbox" checked={!!f.aktif} onChange={(e) => setF({ ...f, aktif: e.target.checked })} /><span><strong>Aktif</strong><small className="soluk">Pasif kişi giriş yapamaz; ilerleme kayıtları saklanır.</small></span></label> : null}
      {is.hata ? <p className="hata">{is.hata}</p> : null}
      <p className="satir"><button className="dugme birincil" disabled={is.bekle}>Kaydet</button><button type="button" className="dugme" onClick={kapat}>Vazgeç</button></p>
    </form>
  );
}

export function YonetimPersonel() {
  const kisiler = useVeri('/yonetim/personel');
  const dep = useVeri('/yonetim/departmanlar');
  const [acik, setAcik] = useState(null);
  const [yeniDep, setYeniDep] = useState('');
  const yenile = () => { kisiler.yenile(); dep.yenile(); };
  const is = useIslem(yenile);
  return (
    <>
      <header className="sayfa-bas satir arali"><h1>Personel</h1>
        {acik === null ? <span className="satir"><button type="button" className="dugme" onClick={() => setAcik('excel')}>Excel’den ekle</button><button type="button" className="dugme birincil" onClick={() => setAcik('yeni')}>Kişi ekle</button></span> : null}</header>
      <Bekle v={dep}>{(departmanlar) => (
        <>
          {acik === 'excel' ? <ExceldenEkle kapat={() => setAcik(null)} yenile={yenile} /> : null}
          {acik !== null && acik !== 'excel' ? <KisiFormu key={acik} kisi={acik === 'yeni' ? null : kisiler.veri?.find((k) => k.id === acik)} departmanlar={departmanlar} kapat={() => setAcik(null)} yenile={yenile} /> : null}
          <Bekle v={kisiler}>{(liste) => (
            <div className="kart tablo-kutu"><table>
              <thead><tr><th>Ad soyad</th><th>Kullanıcı adı</th><th>Departman</th><th>Yetki</th><th>Durum</th><th /></tr></thead>
              <tbody>{liste.map((k) => (
                <tr key={k.id} className={k.aktif ? '' : 'pasif'}><td><strong>{k.ad}</strong></td><td>{k.kullaniciAdi}</td><td>{k.departman || ''}</td>
                  <td>{k.rol === 'yonetici' ? 'Yönetici' : 'Personel'}</td><td><span className={`etiket ${k.aktif ? 'iyi' : ''}`}>{k.aktif ? 'Aktif' : 'Pasif'}</span></td>
                  <td className="sag"><button type="button" className="dugme kucuk" onClick={() => { setAcik(k.id); window.scrollTo(0, 0); }}>Düzenle</button></td></tr>))}</tbody>
            </table></div>)}</Bekle>

          <h2>Departmanlar</h2>
          <form className="kart satir-form" onSubmit={async (e) => { e.preventDefault(); if (await is.calistir(() => api('/yonetim/departmanlar', 'POST', { ad: yeniDep }))) setYeniDep(''); }}>
            <label className="buyur">Yeni departman<input value={yeniDep} onChange={(e) => setYeniDep(e.target.value)} maxLength={80} required /></label>
            <button className="dugme" disabled={is.bekle}>Departman ekle</button>
            {is.hata ? <p className="hata">{is.hata}</p> : null}
          </form>
          {departmanlar.length ? (
            <ul className="dep-liste">{departmanlar.map((d) => (
              <li className="kart" key={d.id}><span><strong>{d.ad}</strong> <span className="soluk">{d.kisi} kişi</span></span>
                <button type="button" className="dugme kucuk tehlike" onClick={() => window.confirm(`"${d.ad}" departmanı silinsin mi? Bu departmana yapılan eğitim atamaları da kalkar; kişiler silinmez, departmansız kalır.`) && is.calistir(() => api(`/yonetim/departmanlar/${d.id}`, 'DELETE'))}>Sil</button></li>))}</ul>
          ) : null}
        </>)}</Bekle>
    </>
  );
}

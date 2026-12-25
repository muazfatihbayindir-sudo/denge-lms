import { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjs from 'pdfjs-dist';
import isciUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { api } from './api.js';
import { useBirimSuresi } from './ilerleme.js';

pdfjs.GlobalWorkerOptions.workerSrc = isciUrl;
const DILIM_SN = 5;

// Çoktan seçmeli tek soru. Yanlış seçenek işaretlenir, doğru bulunana kadar tekrar denenir.
export function SoruKarti({ soru, sira, onCozuldu, devamYazi }) {
  const [yanlis, setYanlis] = useState([]);
  const [secili, setSecili] = useState(null);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const [sonuc, setSonuc] = useState(soru.cozuldu ? { aciklama: soru.aciklama } : null);

  async function sec(i) {
    if (bekle || sonuc) return;
    setBekle(true); setHata('');
    try {
      const r = await api(`/sorular/${soru.id}/yanit`, 'POST', { secim: i });
      setSecili(i);
      if (r.dogru) { setSonuc(r); if (!devamYazi) onCozuldu(soru.id, r); }
      else setYanlis((y) => [...y, i]);
    } catch (e) { setHata(e.message); }
    setBekle(false);
  }

  return (
    <div className={`soru ${sonuc ? 'cozuldu' : ''}`}>
      <p className="soru-metin">{sira ? <span className="soru-no">{sira}</span> : null}{soru.metin}</p>
      <div className="secenekler" role="group" aria-label="Seçenekler">
        {soru.secenekler.map((s, i) => {
          const dogru = sonuc && secili === i;
          const hatali = yanlis.includes(i);
          return (
            <button key={i} type="button" className={`secenek ${dogru ? 'dogru' : ''} ${hatali ? 'hatali' : ''}`}
              disabled={hatali || !!sonuc || bekle} onClick={() => sec(i)}>
              <span className="harf">{String.fromCharCode(65 + i)}</span>
              <span>{s}</span>
              {dogru ? <span className="isaret">Doğru</span> : hatali ? <span className="isaret">Yanlış</span> : null}
            </button>
          );
        })}
      </div>
      {hata ? <p className="hata">{hata}</p> : null}
      {!sonuc && yanlis.length ? <p className="ipucu" role="status">Doğru yanıt bu değil. Bir daha deneyin.</p> : null}
      {sonuc ? (
        <div className="soru-sonuc" role="status">
          <strong>{secili === null ? 'Bu soruyu doğru yanıtladınız.' : 'Doğru yanıt.'}</strong>
          {sonuc.aciklama ? <span> {sonuc.aciklama}</span> : null}
          {devamYazi && secili !== null ? (
            <button type="button" className="dugme birincil" autoFocus onClick={() => onCozuldu(soru.id, sonuc)}>{devamYazi}</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SoruKatmani({ soru, onCozuldu, devamYazi }) {
  return (
    <div className="katman" role="dialog" aria-modal="true" aria-label="Soru">
      <div className="katman-kutu">
        <p className="ust-yazi">Devam etmeden önce</p>
        <SoruKarti soru={soru} onCozuldu={onCozuldu} devamYazi={devamYazi} />
      </div>
    </div>
  );
}

export function VideoOynatici({ ders, sorular, tamam, ilerleme, onCozuldu }) {
  const video = useRef(null);
  const [aktif, setAktif] = useState(null);
  const [uyari, setUyari] = useState('');
  const { isaretle, gonder, oynuyor } = ilerleme;
  // İzlenen en ileri saniye; ders bitene kadar bunun ötesine sarılamaz.
  const enIleri = useRef(ders.gorulen.length ? (Math.max(...ders.gorulen) + 1) * DILIM_SN : 0);
  const sorularRef = useRef(sorular);
  sorularRef.current = sorular;
  useEffect(() => {
    const gizlendi = () => { if (document.hidden && !tamam) video.current?.pause(); };
    document.addEventListener('visibilitychange', gizlendi);
    return () => { document.removeEventListener('visibilitychange', gizlendi); oynuyor.current = false; };
  }, [tamam, oynuyor]);

  function sarildi() {
    const v = video.current;
    if (tamam || v.currentTime <= enIleri.current + 1) return;
    v.currentTime = Math.max(0, enIleri.current - 0.2);
    setUyari('İlk izleyişte video ileri sarılamaz. Geriye dönüp yeniden izleyebilirsiniz.');
  }
  function zaman() {
    const v = video.current;
    if (!v) return;
    if (!v.paused && !v.seeking) {
      if (!tamam && v.currentTime > enIleri.current + 3) { sarildi(); return; }
      enIleri.current = Math.max(enIleri.current, v.currentTime);
      isaretle(Math.min(Math.floor(v.currentTime / DILIM_SN), Math.ceil(ders.olcu / DILIM_SN) - 1));
    }
    const q = sorularRef.current.find((s) => !s.cozuldu && s.konum !== null && v.currentTime >= s.konum);
    if (q && !aktif) {
      v.pause();
      if (document.fullscreenElement) document.exitFullscreen?.();
      setAktif(q);
    }
  }
  function cozuldu(id, r) {
    onCozuldu(id, r);
    setAktif(null);
    video.current?.play().catch(() => {});
  }
  const devam = (v) => { if (!tamam && enIleri.current > 0 && enIleri.current < v.duration - 1) v.currentTime = enIleri.current; };

  return (
    <>
      <div className="sahne video-sahne">
        <video ref={video} src={`/api/dosya/${ders.id}`} controls={!aktif} playsInline preload="metadata" disablePictureInPicture
          controlsList="nodownload noplaybackrate" onLoadedMetadata={(e) => devam(e.currentTarget)} onTimeUpdate={zaman} onSeeking={sarildi}
          onRateChange={(e) => { if (!tamam && e.currentTarget.playbackRate > 1) { e.currentTarget.playbackRate = 1; setUyari('İlk izleyişte video hızlandırılamaz.'); } }}
          onPause={() => { oynuyor.current = false; gonder(); }} onEnded={() => gonder()}
          onPlay={(e) => { if (aktif) e.currentTarget.pause(); else { oynuyor.current = true; gonder(); } }} />
        {aktif ? <SoruKatmani soru={aktif} onCozuldu={cozuldu} devamYazi="Videoya devam et" /> : null}
      </div>
      {uyari && !tamam ? <p className="ipucu" role="status">{uyari}</p> : null}
    </>
  );
}

export function PdfGorunum({ ders, sorular, ilerleme, onCozuldu }) {
  const slayt = ders.tur === 'slayt';
  const kutu = useRef(null);
  const tuval = useRef(null);
  const [belge, setBelge] = useState(null);
  const [hata, setHata] = useState('');
  const [aktif, setAktif] = useState(null);
  const [tam, setTam] = useState(false);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const { gorulen } = ilerleme;
  // Kalınan yerden devam: görülmemiş ilk sayfa.
  const [sayfa, setSayfa] = useState(() => {
    for (let i = 1; i <= ders.olcu; i++) if (!ders.gorulen.includes(i)) return i;
    return 1;
  });
  const [cizildi, setCizildi] = useState(0); // ekrana gelen son sayfa; süre ancak sayfa görününce işler
  const kalan = useBirimSuresi(ilerleme, cizildi === sayfa ? sayfa : 0, ders.sureler[sayfa - 1]);

  useEffect(() => {
    let iptal = false;
    const gorev = pdfjs.getDocument({ url: `/api/dosya/${ders.id}` });
    gorev.promise.then((b) => !iptal && setBelge(b), () => !iptal && setHata('Dosya açılamadı.'));
    return () => { iptal = true; gorev.destroy(); };
  }, [ders.id]);

  useEffect(() => {
    const el = kutu.current;
    if (!el) return undefined;
    const olc = () => {
      const st = getComputedStyle(el); // dolgu hariç iç alan
      setBoyut({ w: el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight), h: el.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) });
    };
    olc();
    const g = new ResizeObserver(olc);
    g.observe(el);
    const tamDegisti = () => setTam(document.fullscreenElement === el.parentElement);
    document.addEventListener('fullscreenchange', tamDegisti);
    return () => { g.disconnect(); document.removeEventListener('fullscreenchange', tamDegisti); };
  }, []);

  useEffect(() => {
    if (!belge || !boyut.w) return undefined;
    let gorev = null; let iptal = false;
    belge.getPage(sayfa).then((p) => {
      if (iptal) return;
      const temel = p.getViewport({ scale: 1 });
      // Slayt kutuya sığar; PDF genişliğe oturur, sayfa aşağı kayar.
      const olcek = slayt || tam ? Math.min(boyut.w / temel.width, boyut.h / temel.height) : boyut.w / temel.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const gorunum = p.getViewport({ scale: olcek * dpr });
      const c = tuval.current;
      c.width = gorunum.width; c.height = gorunum.height;
      c.style.width = `${gorunum.width / dpr}px`; c.style.height = `${gorunum.height / dpr}px`;
      gorev = p.render({ canvasContext: c.getContext('2d'), viewport: gorunum });
      gorev.promise.then(() => { if (!iptal) setCizildi(sayfa); }, () => {});
    });
    return () => { iptal = true; gorev?.cancel(); };
  }, [belge, sayfa, boyut.w, boyut.h, slayt, tam]);

  const ileri = useCallback(() => {
    if (aktif || kalan > 0 || cizildi !== sayfa) return;
    const q = sorular.find((s) => !s.cozuldu && s.konum !== null && s.konum <= sayfa);
    if (q) { if (document.fullscreenElement) document.exitFullscreen?.(); setAktif(q); return; }
    setSayfa((s) => Math.min(ders.olcu, s + 1));
  }, [aktif, kalan, cizildi, sorular, sayfa, ders.olcu]);
  const geri = useCallback(() => !aktif && setSayfa((s) => Math.max(1, s - 1)), [aktif]);

  useEffect(() => {
    const tus = (e) => {
      if (e.target.closest('input, textarea, select, button')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ileri(); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); geri(); }
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [ileri, geri]);

  function cozuldu(id, r) { onCozuldu(id, r); setAktif(null); }
  const birim = slayt ? 'Slayt' : 'Sayfa';

  return (
    <div className={`sahne belge-sahne ${slayt ? 'slayt' : 'pdf'} ${tam ? 'tam' : ''}`}>
      <div className="belge-kutu" ref={kutu}>
        {hata ? <p className="hata">{hata}</p> : !belge ? <p className="soluk">Yükleniyor…</p> : null}
        <canvas ref={tuval} hidden={!belge} />
      </div>
      <div className="belge-cubuk">
        <button type="button" className="dugme" onClick={geri} disabled={sayfa <= 1}>Önceki</button>
        <span className="sayfa-no" aria-live="polite">{birim} {sayfa} / {ders.olcu}
          <span className="soluk"> · {gorulen.current.size} görüldü</span></span>
        <button type="button" className="dugme" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : kutu.current.parentElement.requestFullscreen?.())}>
          {tam ? 'Tam ekrandan çık' : 'Tam ekran'}
        </button>
        <button type="button" className="dugme birincil" onClick={ileri} disabled={kalan > 0 || cizildi !== sayfa || (sayfa >= ders.olcu && !sorular.some((s) => !s.cozuldu && s.konum !== null))}>{kalan > 0 ? `Sonraki (${kalan} sn)` : 'Sonraki'}</button>
      </div>
      {aktif ? <SoruKatmani soru={aktif} onCozuldu={cozuldu} devamYazi="Devam et" /> : null}
    </div>
  );
}

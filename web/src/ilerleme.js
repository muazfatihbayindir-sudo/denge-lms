import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const ARALIK_MS = 10000; // sunucuya bildirim aralığı
const HAREKETSIZ_MS = 90000; // bu kadar süre dokunulmazsa sayaç durur

// Etkin süreyi ve görülen birimleri sunucuya bildirir. Süreyi sunucu ölçer; burası yalnız "hâlâ buradayım" der.
export function useIlerleme(ders, onDurum) {
  const bekleyen = useRef(new Set());
  const gorulen = useRef(new Set(ders.gorulen));
  const oynuyor = useRef(false); // video ya da ses çalarken dokunmak gerekmez
  const sonHareket = useRef(Date.now());
  const sonGonderim = useRef(Date.now());
  const etkindi = useRef(true);
  const durum = useRef(onDurum); durum.current = onDurum;
  const [duraklatildi, setDuraklatildi] = useState(false);
  const etkin = useCallback(() => document.visibilityState === 'visible' && (oynuyor.current || Date.now() - sonHareket.current < HAREKETSIZ_MS), []);

  const gonder = useCallback(async (basla = false) => {
    sonGonderim.current = Date.now();
    const paket = [...bekleyen.current];
    try {
      const r = await api(`/dersler/${ders.id}/ilerleme`, 'POST', { gorulen: paket, basla });
      paket.forEach((x) => { if (!r.red.includes(x)) { bekleyen.current.delete(x); gorulen.current.add(x); } });
      durum.current(r);
      return r;
    } catch { return null; } // bağlantı gelince yeniden gönderilir
  }, [ders.id]);
  const isaretle = useCallback((birim) => { if (!gorulen.current.has(birim)) bekleyen.current.add(birim); }, []);

  useEffect(() => {
    const hareket = () => { sonHareket.current = Date.now(); };
    const olaylar = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    olaylar.forEach((o) => window.addEventListener(o, hareket, { passive: true }));
    const bak = () => {
      const e = etkin();
      if (e !== etkindi.current) { etkindi.current = e; setDuraklatildi(!e); gonder(e); } // yeniden başlarken ara süre sayılmaz
      else if (e && Date.now() - sonGonderim.current >= ARALIK_MS) gonder();
    };
    const t = setInterval(bak, 1000);
    document.addEventListener('visibilitychange', bak);
    const kapanis = () => navigator.sendBeacon?.(`/api/dersler/${ders.id}/ilerleme`, new Blob([JSON.stringify({ gorulen: [...bekleyen.current], basla: !etkindi.current })], { type: 'application/json' }));
    window.addEventListener('pagehide', kapanis);
    return () => {
      olaylar.forEach((o) => window.removeEventListener(o, hareket));
      clearInterval(t); document.removeEventListener('visibilitychange', bak); window.removeEventListener('pagehide', kapanis);
      if (etkindi.current) gonder();
    };
  }, [ders.id, etkin, gonder]);
  return { isaretle, gonder, gorulen, oynuyor, etkin, duraklatildi };
}

// Sayfa ya da adım için geri sayım: yalnız etkin saniyeler sayılır. Süre dolunca birim bildirilir.
export function useBirimSuresi(ilerleme, birim, gerekenSn, hazir = true) {
  const [kalan, setKalan] = useState(0);
  const { isaretle, gonder, gorulen, etkin } = ilerleme;
  useEffect(() => {
    if (!birim || gorulen.current.has(birim)) { setKalan(0); return undefined; }
    let sayilan = 0; let tekrar = 0;
    setKalan(gerekenSn);
    const t = setInterval(async () => {
      if (gorulen.current.has(birim)) { setKalan(0); clearInterval(t); return; }
      if (!etkin()) return;
      sayilan += 1;
      const k = gerekenSn - sayilan;
      setKalan(Math.max(1, k));
      if (k <= 0 && hazir && --tekrar <= 0) {
        tekrar = 4; isaretle(birim);
        const r = await gonder();
        if (r && !r.red.includes(birim)) { setKalan(0); clearInterval(t); }
      }
    }, 1000);
    return () => clearInterval(t);
  }, [birim, gerekenSn, hazir, isaretle, gonder, gorulen, etkin]);
  return kalan;
}

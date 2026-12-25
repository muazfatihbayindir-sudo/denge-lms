export async function api(yol, yontem = 'GET', govde) {
  const r = await fetch(`/api${yol}`, {
    method: yontem,
    headers: govde ? { 'Content-Type': 'application/json' } : undefined,
    body: govde ? JSON.stringify(govde) : undefined,
  });
  const veri = await r.json().catch(() => ({}));
  if (r.status === 401 && yol !== '/giris' && yol !== '/ben') window.dispatchEvent(new Event('oturum-bitti'));
  if (!r.ok) throw new Error(veri.hata || 'Sunucuya ulaşılamadı.');
  return veri;
}

// Dosya yükleme; ilerleme(0..1) yükleme sürerken çağrılır.
export function dosyaGonder(yol, form, ilerleme) {
  return new Promise((coz, reddet) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api${yol}`);
    x.upload.onprogress = (e) => e.lengthComputable && ilerleme?.(e.loaded / e.total);
    x.onerror = () => reddet(new Error('Yükleme sırasında bağlantı koptu.'));
    x.onload = () => {
      let veri = {};
      try { veri = JSON.parse(x.responseText); } catch { /* boş */ }
      if (x.status >= 200 && x.status < 300) coz(veri);
      else reddet(new Error(veri.hata || 'Dosya yüklenemedi.'));
    };
    x.send(form);
  });
}

export const git = (yol) => { window.location.hash = yol; };

export function sureYaz(sn) {
  if (!sn) return '';
  const dk = Math.floor(sn / 60);
  return dk ? `${dk} dk${sn % 60 ? ` ${sn % 60} sn` : ''}` : `${sn} sn`;
}
export const dkYaz = (sn) => (!sn ? '0 dk' : sn < 60 ? `${Math.round(sn)} sn` : `${Math.round(sn / 60)} dk`);
export const anYaz = (iso) => (iso ? new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export function tarihYaz(t) {
  if (!t) return '';
  const [y, a, g] = t.split('-');
  return `${g}.${a}.${y}`;
}
export const bugun = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const TUR = { video: 'Video', slayt: 'Slayt', pdf: 'PDF', soru: 'Sorular', etkilesim: 'Etkileşimli ders' };
export const ALAN = { ORT: 'Ortak', ISG: 'İş güvenliği', GUV: 'Güvenlik sistemleri', ELK: 'Elektronik', BAR: 'Bariyer', TEL: 'Telsiz', MOB: 'Mobilite', SAT: 'Satış', HIZ: 'Müşteri hizmeti', DEP: 'Depo ve lojistik', FIN: 'Finans', IDR: 'İdari', LID: 'Liderlik', BIL: 'Dijital beceriler', KAL: 'Kalite' };
export const SEVIYE = { 1: 'Giriş', 2: 'Orta', 3: 'İleri' };
export const SIRKET = { E: 'Denge Elektronik', T: 'Denge Telekom', M: 'Denge Mobilite', S: 'Setra OKTH', B: 'Set Bariyer' };
export const GRUP = { SAH: 'Saha teknisyeni', LAB: 'Laboratuvar', TLS: 'Telsiz', SRV: 'Servis', SAT: 'Satış', DES: 'Satış destek', DEP: 'Depo', FIN: 'Finans', IDR: 'İdari işler', BIL: 'Bilişim', LID: 'Ekip lideri', YON: 'Yönetici', GEN: 'Herkes' };

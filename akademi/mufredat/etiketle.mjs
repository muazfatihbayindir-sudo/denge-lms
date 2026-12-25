// Sitedeki 13 elektronik modülüne müfredat kodu, alan, seviye, şirket ve görev etiketlerini yazar; içeriğe ve ilerlemeye dokunmaz.
import fs from 'node:fs'; import { meta } from '../paket/derle.mjs';
const kok = new URL('../../', import.meta.url).pathname; const gf = `${kok}veri-ornek/GIRIS.txt`; const g = fs.existsSync(gf) ? fs.readFileSync(gf, 'utf8') : '';
const adres = process.env.LMS_ADRES || 'http://localhost:3111'; let cerez = '';
const api = async (yol, yontem = 'GET', b) => { const r = await fetch(`${adres}/api${yol}`, { method: yontem, headers: { cookie: cerez, origin: adres, 'content-type': 'application/json' }, body: b && JSON.stringify(b) }); const c = r.headers.get('set-cookie'); if (c) cerez = c.split(';')[0]; const v = await r.json(); if (!r.ok) throw new Error(v.hata); return v; };
await api('/giris', 'POST', { eposta: process.env.LMS_EPOSTA || g.match(/Yönetici:\s*(\S+)/)?.[1], sifre: process.env.LMS_SIFRE || g.match(/Şifre[^:]*:\s*(\S+)/)?.[1] });
for (const e of await api('/yonetim/egitimler')) {
  const no = e.baslik.match(/^Modül (\d+):/)?.[1]; if (!no || e.kod) continue;
  const kod = `ELK-${no.padStart(2, '0')}`; const { ad, yetkinlik, kazanimlar, kaynaklar, ...m } = meta(kod, {}); const t = await api(`/yonetim/egitimler/${e.id}`);
  await api(`/yonetim/egitimler/${e.id}`, 'PUT', { baslik: t.baslik, aciklama: t.aciklama, baraj: t.baraj, yayinda: t.yayinda, herkeseAcik: t.herkeseAcik, kod, meta: m }); console.log(kod, t.baslik);
}

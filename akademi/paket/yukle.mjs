// node yukle.mjs KOD... : üretilen eğitimi siteye ekler. Adres ve hesap: LMS_ADRES, LMS_KULLANICI, LMS_SIFRE; verilmezse yerel örnek site.
// Aynı kodlu eğitim varsa atlar; --yenile verilirse, kimse başlamamışsa silip yeniden ekler. LMS_DEPARTMAN: atanacak departman (boşsa atama yapılmaz).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { CIK, YER, kodlar } from './derle.mjs';
const gf = path.join(YER, '../../veri-ornek/GIRIS.txt'); const g = fs.existsSync(gf) ? fs.readFileSync(gf, 'utf8') : '';
const adres = process.env.LMS_ADRES || 'http://localhost:3111'; const kullaniciAdi = process.env.LMS_KULLANICI || g.match(/Yönetici:\s*(\S+)/)?.[1]; const sifre = process.env.LMS_SIFRE || g.match(/Şifre[^:]*:\s*(\S+)/)?.[1];
let cerez = ''; const api = async (yol, yontem = 'GET', govde) => { const f = govde instanceof FormData; const r = await fetch(`${adres}/api${yol}`, { method: yontem, headers: { cookie: cerez, origin: adres, ...(govde && !f ? { 'content-type': 'application/json' } : {}) }, body: f ? govde : govde && JSON.stringify(govde) }); const c = r.headers.get('set-cookie'); if (c) cerez = c.split(';')[0]; const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${yontem} ${yol}: ${v.hata || r.status}`); return v; };
const kar = (n) => { const s = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [s[i], s[j]] = [s[j], s[i]]; } return s; };
const sik = (q) => { const s = kar(q.o.length); return { metin: q.s, secenekler: s.map((i) => q.o[i]), dogru: s.indexOf(0), aciklama: q.a }; };
const kelime = (a) => JSON.stringify([a.s, a.o, a.c, a.g?.t === 'svg' ? '' : a.g]).split(/[\s,]+/).filter((x) => x.length > 2).length;
// En az süre (saniye): anlatımda ses kadar; soruda okuma süresi (saniyede 3 kelime) + türüne göre düşünme payı.
const DUSUN = { tek: 8, coklu: 12, sirala: 15, esle: 15, hesap: 30, yaz: 60 };
export const adimSn = (a, uz) => (a.t === 'anlat' ? Math.ceil(uz) : Math.round(kelime(a) / 3) + DUSUN[a.t]);
export function sureHesap(d, plan) {
  const topla = (f) => d.dersler.reduce((t, x, n) => t + x.adimlar.reduce((u, a, i) => u + f(a, adimSn(a, plan.dersler[n][i]?.[1] || 0)), 0), 0);
  const en = plan.sure + topla((a, sn) => sn) + 45;
  // Tahmini süre: sorularda en az sürenin 1,6 katı, video soruları 30 sn, sınavda 12 soru × 50 sn, föy 2 dk.
  const plani = plan.sure + topla((a, sn) => (a.t === 'anlat' ? sn + 3 : sn * 1.6)) + d.video.sorular.length * 30 + 12 * 50 + 120;
  return { en: Math.round(en), planDk: Math.round(plani / 300) * 5 };
}
if (process.argv[1].endsWith('yukle.mjs')) {
  const arg = process.argv.slice(2); const yenile = arg.includes('--yenile'); const sec = kodlar(arg.filter((x) => !x.startsWith('--')));
  await api('/giris', 'POST', { kullaniciAdi, sifre }); const dep = process.env.LMS_DEPARTMAN; const depId = dep ? (await api('/yonetim/departmanlar')).find((x) => x.ad === dep)?.id : null; if (dep && !depId) throw new Error(`Departman yok: ${dep}`);
  const ben = (await api('/yonetim/personel')).find((k) => k.kullaniciAdi === kullaniciAdi)?.id;
  for (const kod of sec) {
    const kl = path.join(CIK, kod); const d = JSON.parse(fs.readFileSync(path.join(kl, 'icerik.json'))); const plan = JSON.parse(fs.readFileSync(path.join(kl, 'plan.json')));
    const eski = (await api('/yonetim/egitimler')).find((e) => e.kod === kod);
    if (eski) { if (!yenile) { console.log(kod, 'zaten var, atlandı'); continue; } const e = await api(`/yonetim/egitimler/${eski.id}`); if (e.rapor.some((x) => x.basladi) && !arg.includes('--ilerlemeyi-sil')) { console.log(kod, 'başlayan var, dokunulmadı'); continue; } await api(`/yonetim/egitimler/${eski.id}`, 'DELETE'); }
    const { ad, ...m } = d.meta; const sure = sureHesap(d, plan);
    const { id } = await api('/yonetim/egitimler', 'POST', { baslik: ad, aciklama: d.aciklama, baraj: 70, yayinda: false, kod, meta: { ...m, dakika: sure.planDk }, sinavAdet: 12, sinavHak: 3 });
    const yuk = async (baslik, tur, dosya, ek = {}) => { const f = new FormData(); f.set('baslik', baslik); f.set('tur', tur); for (const [a, b] of Object.entries(ek)) f.set(a, b); f.set('dosya', await fs.openAsBlob(path.join(kl, dosya)), dosya); return (await api(`/yonetim/egitimler/${id}/dersler`, 'POST', f)).id; };
    const vid = await yuk('Konu videosu', 'video', 'video.mp4', { sure: String(Math.round(plan.sure)) });
    for (const q of d.video.sorular) await api(`/yonetim/egitimler/${id}/sorular`, 'POST', { ...sik(q), dersId: vid, konum: Math.floor(plan.sahneler[q.sahne - 1].son) });
    for (const [n, x] of d.dersler.entries()) await yuk(x.baslik, 'etkilesim', `ders-${n + 1}.m4a`, { icerik: JSON.stringify({ adimlar: x.adimlar.map((a, i) => { const p = plan.dersler[n][i]; return { ...a, sn: adimSn(a, p?.[1]), ...(p ? { bas: p[0], uz: p[1] } : {}) }; }) }) });
    await yuk('Uygulama föyü ve gözlem listesi', 'pdf', 'foy.pdf');
    for (const q of d.sinav) await api(`/yonetim/egitimler/${id}/sorular`, 'POST', { ...sik(q), kazanim: q.k });
    await api(`/yonetim/egitimler/${id}`, 'PUT', { baslik: ad, aciklama: d.aciklama, baraj: 70, yayinda: true });
    for (const a of [...(depId ? [{ departmanId: depId }] : []), ...(ben ? [{ kisiId: ben }] : [])]) await api(`/yonetim/egitimler/${id}/atamalar`, 'POST', a);
    console.log(kod, 'eklendi', JSON.stringify({ video: Math.round(plan.sure), enAzDk: +(sure.en / 60).toFixed(1), planDk: sure.planDk }));
  }
}

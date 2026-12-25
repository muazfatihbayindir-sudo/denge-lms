// node derle.mjs [KOD...] : icerik/KOD.mjs dosyalarını denetler, ölçer ve cikti/paket/KOD/icerik.json olarak yazar.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { icerikDenetle, SORULU } from '../../server/adim.js'; import { gorselHtml, GORSEL_TUR } from '../../web/src/gorsel.js';
export const YER = path.dirname(fileURLToPath(import.meta.url)); export const CIK = path.join(YER, '../cikti/paket');
const kelime = (s) => String(s).split(/\s+/).filter(Boolean).length;
const mufredat = Object.fromEntries(fs.readFileSync(path.join(YER, '../mufredat/egitimler.txt'), 'utf8').split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('|')).map((a) => [a[0], a]));
const ac = (s, hepsi) => (s === '*' ? hepsi : s.split(','));
export async function oku(kod) { return (await import(path.join(YER, 'icerik', `${kod}.mjs`) + `?${Date.now()}`)).default; }
export const kodlar = (secim) => (secim.length ? secim : fs.readdirSync(path.join(YER, 'icerik')).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4)).sort());

// Doğru şık hep ilk yazılır; en uzun şıkkın doğru olma oranı ve uzunluk dengesi burada ölçülür.
function sikOlc(sorular) {
  const uz = (o) => o.map((x) => x.length);
  const enUzun = sorular.filter((q) => uz(q.o)[0] === Math.max(...uz(q.o)) && uz(q.o).filter((x) => x === uz(q.o)[0]).length === 1);
  const dengesiz = sorular.filter((q) => { const u = uz(q.o); const y = u.slice(1).reduce((a, b) => a + b, 0) / (u.length - 1); return u[0] > y * 1.35 + 6 || u[0] < y * 0.6 - 6; });
  return { oran: Math.round((enUzun.length / sorular.length) * 100), dengesiz };
}
export function denetle(kod, d) {
  const h = []; const m = mufredat[kod]; if (!m) h.push('müfredatta yok');
  const v = d.video; const gorselSor = (g, yer) => { if (g && (!GORSEL_TUR.includes(g.t) || (() => { try { return !gorselHtml(g) || /undefined|NaN/.test(gorselHtml(g)); } catch { return true; } })())) h.push(`${yer}: görsel bozuk`); };
  if (!(d.kazanimlar?.length >= 4 && d.kazanimlar.length <= 6)) h.push('4-6 kazanım olmalı');
  if (!d.yetkinlik?.length || !d.aciklama || !(d.gozlem?.length >= 6) || !(d.gorev?.length >= 3) || !d.kaynaklar?.length) h.push('yetkinlik, açıklama, gözlem (6+), görev (3+) ya da kaynak eksik');
  const satirlar = v.sahneler.flatMap((s) => s.k.map((x) => (typeof x === 'string' ? x : x[1]))); const vk = kelime(satirlar.join(' '));
  if (vk < 430) h.push(`video metni kısa: ${vk} kelime (en az 430)`);
  v.sahneler.forEach((s, i) => { gorselSor(s.g, `video sahne ${i + 1}`); if (!s.b || !s.g || s.k.length < 2) h.push(`video sahne ${i + 1}: başlık, görsel ya da en az 2 cümle eksik`); s.k.forEach((x) => { const t = typeof x === 'string' ? x : x[1]; if (t.length > 230) h.push(`video sahne ${i + 1}: satır çok uzun (${t.length}): ${t.slice(0, 40)}`); }); });
  if (!(v.sorular?.length >= 3)) h.push('video içi en az 3 soru olmalı'); v.sorular.forEach((q) => { if (!(q.sahne >= 1 && q.sahne <= v.sahneler.length) || !q.a) h.push(`video sorusu eksik: ${q.s}`); });
  if (d.dersler.length !== 3) h.push('3 etkileşimli ders olmalı'); const adim = d.dersler.flatMap((x) => x.adimlar);
  d.dersler.forEach((x, i) => { const s = icerikDenetle(x); if (s) h.push(`ders ${i + 1}: ${s}`); x.adimlar.forEach((a, j) => { gorselSor(a.g, `ders ${i + 1} adım ${j + 1}`); if (a.o && new Set(a.o).size !== a.o.length) h.push(`ders ${i + 1} adım ${j + 1}: aynı seçenek`); }); });
  const sorulu = adim.filter((a) => SORULU.includes(a.t)); const tur = new Set(sorulu.map((a) => a.t)); if (sorulu.length < 15) h.push(`etkileşim az: ${sorulu.length} (en az 15)`); if (tur.size < 4) h.push('en az 4 farklı etkileşim türü olmalı');
  if (adim.length - sorulu.length < 7) h.push('en az 7 anlatım kartı olmalı');
  if (d.sinav.length < 20) h.push(`sınav havuzu az: ${d.sinav.length}`); d.sinav.forEach((q, i) => { if (q.o?.length !== 4 || new Set(q.o).size !== 4 || !q.a || !(q.k >= 1 && q.k <= d.kazanimlar.length)) h.push(`sınav ${i + 1}: 4 farklı şık, açıklama ve kazanım gerekli`); });
  d.kazanimlar.forEach((_, i) => { const n = d.sinav.filter((q) => q.k === i + 1).length; if (n < 3) h.push(`kazanım ${i + 1} için ${n} sınav sorusu var (en az 3)`); });
  const tum = [...v.sorular, ...sorulu.filter((a) => a.t === 'tek'), ...d.sinav]; const met = tum.map((q) => q.s); met.forEach((s, i) => { if (met.indexOf(s) !== i) h.push(`aynı soru iki kez: ${s.slice(0, 50)}`); });
  const o = sikOlc(tum); if (o.oran > 35) h.push(`doğru şık soruların %${o.oran}'inde en uzun (en çok %35)`); o.dengesiz.forEach((q) => h.push(`şık uzunluğu dengesiz: ${q.s.slice(0, 60)} [${q.o.map((x) => x.length)}]`));
  const metin = JSON.stringify(d); if (/—|–/.test(metin.replace(/<svg.*?<\/svg>/g, ''))) h.push('uzun çizgi kullanılmış');
  return { h, ozet: { vk, sorulu: sorulu.length, anlat: adim.length - sorulu.length, tur: [...tur].join(','), sinav: d.sinav.length, enUzun: o.oran } };
}
export function meta(kod, d) { const [, ad, alan, seviye, sir, gr] = mufredat[kod]; return { ad: d.ad || ad, alan, seviye: Number(seviye), sirketler: ac(sir, ['E', 'T', 'M', 'S', 'B']), gruplar: ac(gr, ['SAH', 'LAB', 'TLS', 'SRV', 'SAT', 'DES', 'DEP', 'FIN', 'IDR', 'BIL', 'LID', 'YON', 'GEN']), yetkinlik: d.yetkinlik, kazanimlar: d.kazanimlar, kaynaklar: d.kaynaklar }; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let kotu = 0;
  for (const kod of kodlar(process.argv.slice(2))) { let r; try { const d = await oku(kod); r = denetle(kod, d); if (!r.h.length) { fs.mkdirSync(path.join(CIK, kod), { recursive: true }); fs.writeFileSync(path.join(CIK, kod, 'icerik.json'), JSON.stringify({ kod, meta: meta(kod, d), ...d })); } } catch (e) { r = { h: [e.message], ozet: {} }; }
    kotu += r.h.length; console.log(kod, r.h.length ? 'SORUNLU' : 'tamam', JSON.stringify(r.ozet)); r.h.slice(0, 25).forEach((x) => console.log('  -', x)); }
  process.exit(kotu ? 1 : 0);
}

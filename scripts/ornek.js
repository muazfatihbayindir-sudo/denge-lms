// Örnek veriyle ayrı bir klasörde (veri-ornek) deneme sunucusu açar. Gerçek veriye (veri/) dokunmaz.
// Kullanım: npm run ornek   → http://localhost:3111   Giriş bilgileri: veri-ornek/GIRIS.txt
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';

const kok = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dataDir = path.join(kok, 'veri-ornek');
const port = 3111;
const yeni = !fs.existsSync(path.join(dataDir, 'lms.db'));
const { app } = createApp({ dataDir, guvenliCerez: false });
const sunucu = app.listen(port);

function pdf(sayfalar) {
  const n = ['<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${sayfalar.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${sayfalar.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  sayfalar.forEach(([baslik, ...satirlar], i) => {
    const akis = `0.09 0.25 0.55 rg 0 470 960 70 re f 1 1 1 rg BT /F1 30 Tf 50 492 Td (${baslik}) Tj ET 0.1 0.12 0.18 rg `
      + satirlar.map((s, j) => `BT /F1 24 Tf 70 ${380 - j * 60} Td (-  ${s}) Tj ET`).join(' ');
    n.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`);
    n.push(`<< /Length ${akis.length} >>\nstream\n${akis}\nendstream`);
  });
  let g = '%PDF-1.4\n'; const k = [];
  n.forEach((x, i) => { k.push(g.length); g += `${i + 1} 0 obj\n${x}\nendobj\n`; });
  const xref = g.length;
  g += `xref\n0 ${n.length + 1}\n0000000000 65535 f \n${k.map((x) => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}`;
  g += `trailer\n<< /Size ${n.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(g, 'latin1');
}

if (yeni) {
  const adres = `http://localhost:${port}/api`;
  let cerez = '';
  const iste = async (yontem, yol, govde, form) => {
    const r = await fetch(adres + yol, { method: yontem, headers: { cookie: cerez, ...(govde ? { 'content-type': 'application/json' } : {}) }, body: form || (govde ? JSON.stringify(govde) : undefined) });
    const sc = r.headers.get('set-cookie'); if (sc) cerez = sc.split(';')[0];
    const v = await r.json(); if (!r.ok) throw new Error(`${yol}: ${v.hata}`); return v;
  };
  const sifre = 'ornek-sifre-2026';
  await iste('POST', '/kurulum', { ad: 'Örnek Yönetici', eposta: 'yonetici@ornek.test', sifre });
  const teknik = (await iste('POST', '/yonetim/departmanlar', { ad: 'Teknik Servis' })).id;
  const satis = (await iste('POST', '/yonetim/departmanlar', { ad: 'Satış' })).id;
  for (const [ad, e, d] of [['Ayşe Örnek', 'ayse', teknik], ['Mehmet Örnek', 'mehmet', teknik], ['Zeynep Örnek', 'zeynep', satis]]) {
    await iste('POST', '/yonetim/personel', { ad, eposta: `${e}@ornek.test`, sifre, departmanId: d });
  }
  const eg = (await iste('POST', '/yonetim/egitimler', { baslik: 'Örnek eğitim: Atölyede güvenli çalışma', aciklama: 'Sistemi denemek için hazırlanmış örnek içerik. Kısa bir video, altı sayfalık bir sunum ve sorular içerir.', baraj: 70, yayinda: true })).id;
  const ders = async (baslik, tur, dosya, ad) => {
    const f = new FormData(); f.set('baslik', baslik); f.set('tur', tur);
    if (dosya) f.set('dosya', new Blob([dosya]), ad);
    return (await iste('POST', `/yonetim/egitimler/${eg}/dersler`, null, f)).id;
  };
  const soru = (dersId, metin, secenekler, dogru, aciklama, konum = null) =>
    iste('POST', `/yonetim/egitimler/${eg}/sorular`, { dersId, metin, secenekler, dogru, aciklama, konum });

  let videoDers = null;
  try {
    const v = path.join(dataDir, 'ornek.mp4');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=960x540:rate=24:duration=40', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=40',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-c:a', 'aac', '-movflags', '+faststart', v]);
    videoDers = await ders('Tanıtım videosu', 'video', fs.readFileSync(v), 'tanitim.mp4');
    fs.unlinkSync(v);
    await soru(videoDers, 'Video içinde çıkan soru: Atölyeye girerken ilk yapılacak iş hangisidir?', ['Koruyucu donanımı takmak', 'Cihazı prize takmak', 'Telefonu şarja koymak'], 0, 'Koruyucu donanım takılmadan çalışma alanına girilmez.', 10);
  } catch (e) { console.log('Örnek video üretilemedi (ffmpeg yok):', e.message); }
  const slayt = await ders('Güvenlik kuralları sunumu', 'slayt', pdf([
    ['1. Calisma alani', 'Tezgah temiz ve kuru olmali', 'Kablolar yere serilmemeli'],
    ['2. Koruyucu donanim', 'Gozluk', 'Antistatik bileklik'],
    ['3. Lehimleme', 'Havalandirma acik olmali', 'Havya standinda durmali'],
    ['4. Elektrik', 'Enerji kesilmeden kapak acilmaz', 'Olcu aleti kademesi kontrol edilir'],
    ['5. Acil durum', 'Acil stop dugmesinin yeri bilinmeli', 'Yangin tupu: CO2'],
    ['6. Ozet', 'Once guvenlik', 'Suphe varsa sor'],
  ]), 'guvenlik.pdf');
  await soru(slayt, 'Lehimleme sırasında havya nerede durmalıdır?', ['Tezgahın üstünde', 'Standında', 'Elde'], 1, 'Havya kullanılmadığı her an standında durur.', 3);
  await soru(slayt, 'Elektrikli cihazın kapağı ne zaman açılır?', ['Enerji kesildikten sonra', 'Çalışırken', 'Fark etmez'], 0, '');
  const pek = await ders('Kendini dene', 'soru');
  await soru(pek, 'Elektrik yangınında hangi söndürücü kullanılır?', ['Su', 'CO2', 'Köpük'], 1, 'Elektrik yangınında su ve köpük kullanılmaz.');
  for (const [m, s, d] of [
    ['Antistatik bileklik ne işe yarar?', ['Statik elektriği boşaltır', 'Eli sıcak tutar', 'Süs amaçlıdır'], 0],
    ['Kablolar nerede durmamalıdır?', ['Kablo kanalında', 'Yerde, geçiş yolunda', 'Tezgah arkasında'], 1],
    ['Emin olmadığınız bir işte ne yaparsınız?', ['Deneyerek öğrenirim', 'Sorumluya sorarım', 'İşi bırakırım'], 1],
    ['Acil stop düğmesi için hangisi doğrudur?', ['Yerini herkes bilmelidir', 'Yalnız ustabaşı bilir', 'Kilitli tutulur'], 0],
  ]) await soru(null, m, s, d, '');
  await iste('POST', `/yonetim/egitimler/${eg}/atamalar`, { departmanId: teknik, sonTarih: '2027-01-15' });
  fs.writeFileSync(path.join(dataDir, 'GIRIS.txt'), `Örnek veri girişleri (yalnız deneme içindir)\nYönetici: yonetici@ornek.test\nPersonel: ayse@ornek.test, mehmet@ornek.test, zeynep@ornek.test\nŞifre (hepsi): ${sifre}\n`);
  console.log('Örnek veri hazır.');
}
console.log(`Örnek sunucu http://localhost:${port}  (giriş bilgileri: veri-ornek/GIRIS.txt)`);
process.on('SIGTERM', () => sunucu.close(() => process.exit(0)));

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';

// Her test dosyası kendi geçici veri klasöründe çalışır; gerçek veriye dokunmaz.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lms-test-'));
let simdi = Date.now(); // testlerde saat elle ilerletilir
const gecir = (sn) => { simdi += sn * 1000; };
const { app, db } = createApp({ dataDir, guvenliCerez: false, saat: () => simdi });
const sunucu = app.listen(0);
const kok = `http://127.0.0.1:${sunucu.address().port}`;
test.after(() => { sunucu.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function istemci() {
  let cerez = '';
  return async (yontem, yol, govde, form) => {
    const r = await fetch(kok + yol, {
      method: yontem,
      headers: { ...(cerez ? { cookie: cerez } : {}), ...(govde && !form ? { 'content-type': 'application/json' } : {}) },
      body: form || (govde ? JSON.stringify(govde) : undefined),
    });
    const sc = r.headers.get('set-cookie');
    if (sc) cerez = sc.split(';')[0];
    const tur = r.headers.get('content-type') || '';
    return { durum: r.status, veri: tur.includes('json') ? await r.json() : await r.arrayBuffer(), basliklar: r.headers };
  };
}

// Üç sayfalık en küçük geçerli PDF.
function ornekPdf(sayfa = 3) {
  const nesneler = ['<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${Array.from({ length: sayfa }, (_, i) => `${i + 3} 0 R`).join(' ')}] /Count ${sayfa} >>`];
  for (let i = 0; i < sayfa; i++) nesneler.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] >>');
  let govde = '%PDF-1.4\n';
  const konum = [];
  nesneler.forEach((n, i) => { konum.push(govde.length); govde += `${i + 1} 0 obj\n${n}\nendobj\n`; });
  const xref = govde.length;
  govde += `xref\n0 ${nesneler.length + 1}\n0000000000 65535 f \n`;
  konum.forEach((k) => { govde += `${String(k).padStart(10, '0')} 00000 n \n`; });
  govde += `trailer\n<< /Size ${nesneler.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(govde, 'latin1');
}
function dersFormu(baslik, tur, dosya, ad) {
  const f = new FormData();
  f.set('baslik', baslik); f.set('tur', tur);
  if (dosya) f.set('dosya', new Blob([dosya]), ad);
  return f;
}

const yon = istemci();
const ali = istemci();
const veli = istemci();
let egitimId; let pdfDers; let soruDers; let dersSorusu; let sinavSorulari; let satisId;

test('kurulum: ilk yönetici bir kez oluşturulur', async () => {
  assert.equal((await yon('GET', '/api/ben')).veri.kurulumGerekli, true);
  assert.equal((await yon('POST', '/api/kurulum', { ad: 'Yönetici', kullaniciAdi: 'y@denge.test', sifre: 'kisa' })).durum, 400);
  assert.equal((await yon('POST', '/api/kurulum', { ad: 'Yönetici', kullaniciAdi: 'y@denge.test', sifre: 'uzun-sifre-1' })).durum, 200);
  assert.equal((await yon('GET', '/api/ben')).veri.kullanici.role, 'yonetici');
  assert.equal((await istemci()('POST', '/api/kurulum', { ad: 'X', kullaniciAdi: 'x@denge.test', sifre: 'uzun-sifre-1' })).durum, 403);
});

test('personel ve departman; yetkisiz erişim reddedilir', async () => {
  satisId = (await yon('POST', '/api/yonetim/departmanlar', { ad: 'Satış' })).veri.id;
  assert.equal((await yon('POST', '/api/yonetim/departmanlar', { ad: 'satış' })).durum, 400);
  await yon('POST', '/api/yonetim/personel', { ad: 'Ali', kullaniciAdi: 'ali@denge.test', sifre: 'ali-sifre-1', departmanId: satisId });
  await yon('POST', '/api/yonetim/personel', { ad: 'Veli', kullaniciAdi: 'veli@denge.test', sifre: 'veli-sifre-1' });
  assert.equal((await ali('POST', '/api/giris', { kullaniciAdi: 'ali@denge.test', sifre: 'yanlis' })).durum, 401);
  assert.equal((await ali('POST', '/api/giris', { kullaniciAdi: 'ALI@denge.test', sifre: 'ali-sifre-1' })).durum, 200);
  assert.equal((await veli('POST', '/api/giris', { kullaniciAdi: 'veli@denge.test', sifre: 'veli-sifre-1' })).durum, 200);
  assert.equal((await ali('GET', '/api/yonetim/personel')).durum, 403);
  assert.equal((await istemci()('GET', '/api/egitimler')).durum, 401);
  const liste = (await yon('GET', '/api/yonetim/personel')).veri;
  assert.ok(liste.every((u) => !('password' in u)));
});

test('eğitim, ders yükleme ve sorular', async () => {
  egitimId = (await yon('POST', '/api/yonetim/egitimler', { baslik: 'İSG', aciklama: '', baraj: 70, yayinda: true })).veri.id;
  const yol = `/api/yonetim/egitimler/${egitimId}`;
  assert.equal((await yon('POST', `${yol}/dersler`, null, dersFormu('Sahte', 'pdf', Buffer.from('merhaba'), 'a.pdf'))).durum, 400);
  assert.equal((await yon('POST', `${yol}/dersler`, null, dersFormu('Uzantı', 'video', ornekPdf(), 'a.pdf'))).durum, 400);
  assert.equal((await yon('POST', `${yol}/dersler`, null, dersFormu('Sunum', 'slayt', Buffer.from('PK'), 'a.pptx'))).durum, 400);
  const yukleme = await yon('POST', `${yol}/dersler`, null, dersFormu('Kılavuz', 'pdf', ornekPdf(3), 'kılavuz.pdf'));
  assert.equal(yukleme.durum, 200, JSON.stringify(yukleme.veri));
  pdfDers = yukleme.veri.id;
  soruDers = (await yon('POST', `${yol}/dersler`, null, dersFormu('Pekiştirme', 'soru'))).veri.id;
  const soru = { metin: '2+2?', secenekler: ['3', '4'], dogru: 1, aciklama: 'Dört.' };
  dersSorusu = (await yon('POST', `${yol}/sorular`, { ...soru, dersId: soruDers })).veri.id;
  assert.equal((await yon('POST', `${yol}/sorular`, { ...soru, dogru: 5 })).durum, 400);
  for (let i = 0; i < 4; i++) await yon('POST', `${yol}/sorular`, soru);
  const e = (await yon('GET', yol)).veri;
  assert.equal(e.dersler[0].olcu, 3);
  assert.equal(e.dersler[0].dosyaAdi, 'kılavuz.pdf');
  sinavSorulari = e.sinavSorulari.map((q) => q.id);
  assert.equal(sinavSorulari.length, 4);
  // Yüklenemeyen dosyalar diskte kalmaz.
  assert.equal(fs.readdirSync(path.join(dataDir, 'dosyalar')).length, 1);
});

test('atama: yalnız atanan görür', async () => {
  assert.equal((await ali('GET', '/api/egitimler')).veri.length, 0);
  assert.equal((await ali('GET', `/api/egitimler/${egitimId}`)).durum, 404);
  assert.equal((await ali('GET', `/api/dosya/${pdfDers}`)).durum, 404);
  const yol = `/api/yonetim/egitimler/${egitimId}/atamalar`;
  assert.equal((await yon('POST', yol, { departmanId: satisId, sonTarih: '2020-01-01' })).durum, 200);
  assert.equal((await yon('POST', yol, { departmanId: satisId })).durum, 400);
  const liste = (await ali('GET', '/api/egitimler')).veri;
  assert.equal(liste.length, 1);
  assert.equal(liste[0].sonTarih, '2020-01-01');
  assert.equal((await veli('GET', '/api/egitimler')).veri.length, 0);
  assert.equal((await veli('GET', `/api/dersler/${pdfDers}`)).durum, 404);
});

test('ilerleme: içerik, ders soruları, sınav barajı', async () => {
  const dosya = await ali('GET', `/api/dosya/${pdfDers}`);
  assert.equal(dosya.durum, 200);
  assert.equal(dosya.basliklar.get('content-type'), 'application/pdf');

  // Sınav dersler bitmeden açılmaz.
  assert.equal((await ali('GET', `/api/egitimler/${egitimId}/sinav`)).durum, 403);
  assert.equal((await ali('POST', `/api/egitimler/${egitimId}/sinav`, { yanitlar: {} })).durum, 403);

  const ilerle = async (gorulen) => (await ali('POST', `/api/dersler/${pdfDers}/ilerleme`, { gorulen })).veri;
  await ali('GET', `/api/dersler/${pdfDers}`);
  // Bütün sayfaları bir anda göndermek işe yaramaz: sayfa başına en az 10 saniye gerekir.
  let r = { veri: await ilerle([1, 2, 3]) };
  assert.deepEqual([r.veri.yuzde, r.veri.red, r.veri.bekle], [0, [1, 2, 3], 4]);
  // Uzun ara etkin süre sayılmaz: bir saat sonra gelen bildirim en çok 20 saniye yazar.
  gecir(3600);
  r = { veri: await ilerle([1, 2, 2, 0, 99, 'x']) };
  assert.deepEqual([r.veri.yuzde, r.veri.tamam, r.veri.etkinSn], [67, false, 20]);
  assert.equal((await ilerle([3])).yuzde, 67);
  gecir(10);
  r = { veri: await ilerle([3]) };
  assert.deepEqual([r.veri.yuzde, r.veri.tamam, r.veri.etkinSn], [100, true, 30]);

  // Dosyayı değiştirmek dersi ve görülen sayfaları korur, yüzdeyi yeni sayfa sayısına göre hesaplar.
  const degistir = async (n) => {
    const f = dersFormu('Kılavuz', 'pdf', ornekPdf(n), 'yeni.pdf'); f.set('degistir', String(pdfDers));
    assert.deepEqual((await yon('POST', `/api/yonetim/egitimler/${egitimId}/dersler`, null, f)).veri, { id: pdfDers });
    return (await ali('GET', `/api/dersler/${pdfDers}`)).veri;
  };
  let yeni = await degistir(4);
  assert.deepEqual([yeni.olcu, yeni.gorulen, yeni.durum.yuzde], [4, [1, 2, 3], 75]);
  yeni = await degistir(3);
  assert.deepEqual([yeni.olcu, yeni.durum.tamam], [3, true]);

  // Soru: doğru yanıt istemciye gönderilmez; yanlışta açıklama da gelmez.
  const ders = (await ali('GET', `/api/dersler/${soruDers}`)).veri;
  assert.ok(!('dogru' in ders.sorular[0]));
  assert.equal(ders.sorular[0].aciklama, '');
  r = await ali('POST', `/api/sorular/${dersSorusu}/yanit`, { secim: 0 });
  assert.deepEqual([r.veri.dogru, r.veri.aciklama, r.veri.tamam], [false, '', false]);
  r = await ali('POST', `/api/sorular/${dersSorusu}/yanit`, { secim: 1 });
  assert.deepEqual([r.veri.dogru, r.veri.aciklama, r.veri.tamam], [true, 'Dört.', true]);
  // Sonradan yanlış işaretlemek çözülmüş soruyu bozmaz.
  await ali('POST', `/api/sorular/${dersSorusu}/yanit`, { secim: 0 });
  assert.equal((await ali('GET', `/api/dersler/${soruDers}`)).veri.durum.tamam, true);
  // Sınav sorusu ders sorusu yolundan yanıtlanamaz.
  assert.equal((await ali('POST', `/api/sorular/${sinavSorulari[0]}/yanit`, { secim: 1 })).durum, 404);

  // Dersler tamam ama sınav verilmedi: 2 ders + sınav = 3 birimin 2'si.
  let e = (await ali('GET', `/api/egitimler/${egitimId}`)).veri;
  assert.deepEqual([e.yuzde, e.tamam, e.derslerTamam], [67, false, true]);

  const sinav = (await ali('GET', `/api/egitimler/${egitimId}/sinav`)).veri;
  assert.equal(sinav.sorular.length, 4);
  assert.ok(sinav.sorular.every((q) => !('dogru' in q) && !('correct' in q)));

  // 4'te 2 doğru = 50, baraj 70: kalır.
  // Şıklar karışık geldiği için doğru şık metninden bulunur.
  const sinavAc = async () => (await ali('GET', `/api/egitimler/${egitimId}/sinav`)).veri;
  const yanit = async (n) => {
    const sr = (await sinavAc()).sorular;
    return Object.fromEntries(sinavSorulari.map((id, i) => [id, sr.find((q) => q.id === id).secenekler.indexOf(i < n ? '4' : '3')]));
  };
  // Sayfa yenilemek soruları ve şık sırasını değiştirmez.
  assert.deepEqual((await sinavAc()).sorular, sinav.sorular);
  gecir(90);
  r = await ali('POST', `/api/egitimler/${egitimId}/sinav`, { yanitlar: await yanit(2) });
  assert.deepEqual([r.veri.puan, r.veri.gecti, r.veri.sureSn], [50, false, 90]);
  // Açık sınav yokken yanıt gönderilemez.
  assert.equal((await ali('POST', `/api/egitimler/${egitimId}/sinav`, { yanitlar: {} })).durum, 409);
  assert.equal((await ali('GET', `/api/egitimler/${egitimId}`)).veri.tamam, false);
  // Baraj aşılsa da kritik soru yanlışsa geçilmez; öğrenciye hangi sorunun kritik olduğu sınavdan önce verilmez.
  const son = (await yon('GET', `/api/yonetim/egitimler/${egitimId}`)).veri.sinavSorulari.find((q) => q.id === sinavSorulari[3]);
  assert.equal((await yon('PUT', `/api/yonetim/sorular/${son.id}`, { ...son, kritik: true })).durum, 200);
  const kr = (await ali('GET', `/api/egitimler/${egitimId}/sinav`)).veri;
  assert.equal(kr.kritik, 1);
  assert.ok(kr.sorular.every((q) => !('kritik' in q)));
  r = await ali('POST', `/api/egitimler/${egitimId}/sinav`, { yanitlar: await yanit(3) });
  assert.deepEqual([r.veri.puan, r.veri.gecti, r.veri.kritikYanlis], [75, false, 1]);
  await yon('PUT', `/api/yonetim/sorular/${son.id}`, { ...son, kritik: false });
  // 4'te 3 doğru = 75: geçer, eğitim tamamlanır.
  r = await ali('POST', `/api/egitimler/${egitimId}/sinav`, { yanitlar: await yanit(3) });
  assert.deepEqual([r.veri.puan, r.veri.gecti], [75, true]);
  e = (await ali('GET', `/api/egitimler/${egitimId}`)).veri;
  assert.deepEqual([e.yuzde, e.tamam, e.sinav.enIyi, e.sinav.deneme], [100, true, 75, 3]);
  // Ana sayfa: günlük süre, derslerde ve sınavda ölçülen süreyle aynıdır.
  const { gunler } = (await ali('GET', '/api/panel')).veri;
  const liste = (await ali('GET', '/api/egitimler')).veri.find((x) => x.id === egitimId);
  assert.equal(gunler.length, 7);
  assert.ok(liste.etkinSn > 0);
  assert.ok(Math.abs(gunler.reduce((t, g) => t + g.sn, 0) - liste.etkinSn) <= 2);
  assert.equal(liste.bitenDers, liste.dersSayisi);
});

test('rapor ve taslak eğitim', async () => {
  const yol = `/api/yonetim/egitimler/${egitimId}`;
  await yon('POST', `${yol}/atamalar`, { kisiId: (await yon('GET', '/api/yonetim/personel')).veri.find((u) => u.ad === 'Veli').id, sonTarih: '2020-01-01' });
  const r = (await yon('GET', yol)).veri.rapor;
  assert.deepEqual(r.map((x) => [x.ad, x.yuzde, x.tamam, x.gecikti]), [['Ali', 100, true, false], ['Veli', 0, false, true]]);
  const ozet = (await yon('GET', '/api/yonetim/egitimler')).veri[0];
  assert.deepEqual([r[0].icerikSn, r[0].sinavSn, r[0].asgariSn, !!r[0].bitti], [30, 90, 30, true]);
  const kisi = (await yon('GET', `${yol}/kisi/${r[0].id}`)).veri;
  assert.deepEqual([kisi.denemeler.length, kisi.dersler[0].etkinSn, !!kisi.dersler[0].bitis], [3, 30, true]);
  assert.deepEqual([ozet.hedef, ozet.tamamlayan, ozet.geciken, ozet.ortalama], [2, 1, 1, 50]);

  // Yayından kaldırılan eğitim personele görünmez.
  await yon('PUT', yol, { baslik: 'İSG', aciklama: '', baraj: 70, yayinda: false });
  assert.equal((await ali('GET', '/api/egitimler')).veri.length, 0);
  assert.equal((await ali('GET', `/api/dosya/${pdfDers}`)).durum, 404);
});

test('etkileşimli ders, soru havuzu ve sınav hakkı', async () => {
  const meta = { alan: 'SAT', seviye: 1, kazanimlar: ['Bir', 'İki'] };
  const id = (await yon('POST', '/api/yonetim/egitimler', { baslik: 'Etkileşim', aciklama: '', baraj: 70, yayinda: true, herkeseAcik: true, kod: 'SAT-03', meta, sinavAdet: 4, sinavHak: 2 })).veri.id;
  const yol = `/api/yonetim/egitimler/${id}`;
  const adimlar = [
    { t: 'anlat', b: 'Giriş', m: ['Metin'], sn: 12 },
    { t: 'tek', s: 'Hangisi?', o: ['doğru', 'b', 'c'], y: ['iyi', 'kötü', 'kötü'], sn: 5 },
    { t: 'sirala', s: 'Sırala', o: ['1', '2', '3'], a: 'Tamam', sn: 5 },
    { t: 'hesap', s: '10 x 2', d: 20, tol: 0.5, birim: 'TL', a: 'Tamam', sn: 5 },
  ];
  const form = (ic) => { const f = dersFormu('Alıştırma', 'etkilesim'); f.set('icerik', JSON.stringify(ic)); return f; };
  assert.equal((await yon('POST', `${yol}/dersler`, null, form({ adimlar: [{ t: 'tek', s: 'x', o: ['a', 'b'] }] }))).durum, 400);
  const ders = (await yon('POST', `${yol}/dersler`, null, form({ adimlar }))).veri.id;
  for (let i = 0; i < 8; i++) assert.equal((await yon('POST', `${yol}/sorular`, { metin: `S${i}`, secenekler: ['d', 'y1', 'y2'], dogru: 0, aciklama: '', kazanim: (i % 2) + 1 })).durum, 200);

  const oku = async () => (await ali('GET', `/api/dersler/${ders}`)).veri;
  const ilerle = async (gorulen) => (await ali('POST', `/api/dersler/${ders}/ilerleme`, { gorulen })).veri;
  const yap = async (no, yanit) => (await ali('POST', `/api/dersler/${ders}/adim`, { no, yanit }));
  const bitir = async () => {
    const d = await oku();
    // Cevap anahtarı ve geri bildirimler gönderilmez.
    assert.ok(!JSON.stringify(d.adimlar).match(/iyi|kötü|"d":|Tamam/));
    assert.equal((await yap(3, [0, 1, 2])).durum, 400);
    gecir(15); assert.deepEqual((await ilerle([1])).red, []);
    gecir(6); assert.deepEqual((await ilerle([2])).red, [2]); // soru çözülmeden geçilmez
    const s = d.adimlar[1].o;
    assert.deepEqual((await yap(2, s.indexOf('b'))).veri, { dogru: false, geri: 'kötü' });
    assert.deepEqual((await yap(2, s.indexOf('doğru'))).veri, { dogru: true, geri: 'iyi' });
    await ilerle([2]);
    assert.equal((await yap(3, ['1', '2', '3'].map((x) => d.adimlar[2].o.indexOf(x)))).veri.dogru, true);
    gecir(6); await ilerle([3]);
    assert.equal((await yap(4, 25)).veri.dogru, false);
    assert.equal((await yap(4, 20.4)).veri.dogru, true);
    gecir(6); return ilerle([4]);
  };
  assert.equal((await bitir()).tamam, true);

  // 8 soruluk havuzdan 4 soru, iki kazanıma eşit.
  const sinav = async (dogru) => {
    const v = (await ali('GET', `/api/egitimler/${id}/sinav`)).veri;
    assert.equal(v.sorular.length, 4);
    return (await ali('POST', `/api/egitimler/${id}/sinav`, { yanitlar: Object.fromEntries(v.sorular.map((q) => [q.id, q.secenekler.indexOf(dogru ? 'd' : 'y1')])) })).veri;
  };
  let r = await sinav(false);
  assert.deepEqual([r.puan, r.kalanHak, r.basaDondu, r.kazanimlar.map((k) => k.toplam)], [0, 1, false, [2, 2]]);
  // Haklar bitince eğitim baştan alınır ama geçen süre kayıtta kalır.
  r = await sinav(false);
  assert.deepEqual([r.kalanHak, r.basaDondu], [0, true]);
  let e = (await ali('GET', `/api/egitimler/${id}`)).veri;
  assert.deepEqual([e.yuzde, e.sinav.kalanHak, e.etkinSn], [0, 2, 33]);
  assert.equal((await ilerle([1])).yuzde, 0);
  assert.equal((await ali('GET', `/api/egitimler/${id}/sinav`)).durum, 403);
  await bitir();
  r = await sinav(true);
  assert.deepEqual([r.puan, r.gecti], [100, true]);
  e = (await ali('GET', '/api/egitimler')).veri.find((x) => x.id === id);
  assert.deepEqual([e.yuzde, e.kod, e.alan, e.seviye], [100, 'SAT-03', 'SAT', 1]);
  await yon('DELETE', yol);
});

test('güvenlik: başka kaynaktan istek, pasif kullanıcı, silme', async () => {
  const r = await fetch(`${kok}/api/cikis`, { method: 'POST', headers: { origin: 'https://kotu.example' } });
  assert.equal(r.status, 403);

  const veliKayit = (await yon('GET', '/api/yonetim/personel')).veri.find((u) => u.ad === 'Veli');
  await yon('PUT', `/api/yonetim/personel/${veliKayit.id}`, { ...veliKayit, aktif: false });
  assert.equal((await veli('GET', '/api/egitimler')).durum, 401);
  assert.equal((await veli('POST', '/api/giris', { kullaniciAdi: 'veli@denge.test', sifre: 'veli-sifre-1' })).durum, 401);

  const ben = (await yon('GET', '/api/ben')).veri.kullanici;
  assert.equal((await yon('PUT', `/api/yonetim/personel/${ben.id}`, { ad: 'Y', kullaniciAdi: ben.username, rol: 'personel', aktif: true })).durum, 400);

  await yon('DELETE', `/api/yonetim/egitimler/${egitimId}`);
  await new Promise((c) => setTimeout(c, 50));
  assert.equal(fs.readdirSync(path.join(dataDir, 'dosyalar')).length, 0);
});

// Kullanıcı adıyla giriş ve Excel'den toplu ekleme. Geçici veri klasöründe çalışır.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';
import { adOner, xlsxOku } from '../server/excel.js';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lms-kisi-'));
const { app, db } = createApp({ dataDir, guvenliCerez: false });
const sunucu = app.listen(0);
const kok = `http://127.0.0.1:${sunucu.address().port}/api`;
test.after(() => { sunucu.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });
const oku = (ad) => fs.readFileSync(new URL(ad, import.meta.url));
let cerez = '';
async function iste(yol, govde, c = cerez) {
  const form = govde instanceof FormData;
  const r = await fetch(kok + yol, { method: govde ? 'POST' : 'GET', headers: { cookie: c, ...(govde && !form ? { 'content-type': 'application/json' } : {}) }, body: form ? govde : govde && JSON.stringify(govde) });
  return { durum: r.status, veri: await r.json(), cerez: r.headers.get('set-cookie')?.split(';')[0] };
}
const excel = (icerik, onay) => { const f = new FormData(); if (onay) f.set('onay', '1'); f.set('dosya', new Blob([icerik]), 'k.xlsx'); return iste('/yonetim/personel/excel', f); };
const liste = oku('kisiler.xlsx');

test('kullanıcı adı kuralı ve giriş', async () => {
  assert.equal((await iste('/kurulum', { ad: 'Yönetici', kullaniciAdi: 'boşluk var', sifre: 'uzun-sifre-1' })).durum, 400);
  const k = await iste('/kurulum', { ad: 'Yönetici', kullaniciAdi: 'Muaz.B', sifre: 'uzun-sifre-1' });
  assert.equal(k.durum, 200); cerez = k.cerez;
  assert.equal((await iste('/giris', { kullaniciAdi: ' MUAZ.B ', sifre: 'uzun-sifre-1' })).durum, 200);
  assert.equal((await iste('/giris', { kullaniciAdi: 'muaz.b', sifre: 'yanlis' })).durum, 401);
  // Önceki sürümde e-postayla açılmış hesap, adı değişene kadar aynı yazıyla girer.
  db.run("INSERT INTO users (name, email, password) SELECT 'Eski', 'eski@denge.test', password FROM users WHERE email = 'muaz.b'");
  assert.equal((await iste('/giris', { kullaniciAdi: 'eski@denge.test', sifre: 'uzun-sifre-1' })).durum, 200);
});

test('addan kullanıcı adı üretme', () => {
  assert.equal(adOner('Ayşe Nur Yılmaz'), 'ayse.yilmaz');
  assert.equal(adOner('İSMAİL ÇAĞRI ÖĞÜT'), 'ismail.ogut');
  assert.equal(adOner('IŞIK ŞÜKRÜ'), 'isik.sukru');
});

test('önizleme hiçbir şey eklemez, hataları satır satır söyler', async () => {
  const { durum, veri } = await excel(liste);
  assert.equal(durum, 200);
  assert.deepEqual(veri.kisiler.map((k) => [k.satir, k.durum, k.kullaniciAdi, k.departman, k.rol, k.sifreVar]), [
    [2, 'yeni', 'ayse.yilmaz', 'Satış', 'personel', false],
    [3, 'yeni', 'ali', 'Satış', 'personel', false],
    [4, 'yeni', 'sukru', 'Teknik Servis', 'yonetici', true],
    [5, 'yeni', 'ayse.yilmaz2', 'Teknik Servis', 'personel', true],
    [6, 'hata', 'kötü ad', 'Satış', 'personel', false],
    [7, 'hata', 'kisa.sifre', 'Satış', 'personel', true],
    [8, 'hata', 'x.y', 'Satış', 'personel', false],
    [9, 'hata', '', 'Teknik Servis', 'personel', false],
    [10, 'hata', '', 'Satış', 'personel', false]]);
  assert.deepEqual(veri.yeniDepartmanlar, ['Satış', 'Teknik Servis']);
  assert.ok(!JSON.stringify(veri).includes('parola & 12'));
  assert.equal((await iste('/yonetim/personel')).veri.length, 2);
});

test('onaylanınca ekler; ikinci yükleme kimseyi değiştirmez', async () => {
  const { durum, veri } = await excel(liste, true);
  assert.equal(durum, 200);
  assert.equal(veri.eklenen.length, 4);
  const ayse = veri.eklenen.find((k) => k.kullaniciAdi === 'ayse.yilmaz');
  assert.match(ayse.sifre, /^[a-z2-9]{10}$/);
  assert.equal((await iste('/giris', { kullaniciAdi: 'ayse.yilmaz', sifre: ayse.sifre })).durum, 200);
  assert.equal((await iste('/giris', { kullaniciAdi: 'sukru', sifre: 'parola & 12' })).durum, 200);
  assert.equal((await iste('/giris', { kullaniciAdi: 'ayse.yilmaz2', sifre: '1234567890' })).durum, 200);
  assert.equal((await iste('/yonetim/departmanlar')).veri.length, 2);
  const yine = await excel(liste);
  assert.deepEqual(yine.veri.kisiler.slice(0, 4).map((k) => k.durum), ['var', 'var', 'var', 'var']);
  assert.equal((await excel(liste, true)).durum, 400);
  assert.equal((await iste('/yonetim/personel')).veri.length, 6);
});

test('bozuk dosya, boş şablon ve yetkisiz kişi', async () => {
  assert.equal((await excel(Buffer.from('bu bir excel değil'))).durum, 400);
  const sablon = oku('../web/public/sablon/denge-akademi-kullanici-listesi.xlsx');
  assert.deepEqual(xlsxOku(sablon, 'Kişiler')[0].hucre, ['Ad soyad', 'Kullanıcı adı', 'Şifre', 'Departman', 'Yetki']);
  assert.match((await excel(sablon)).veri.hata, /kişi yok/);
  const c = (await iste('/giris', { kullaniciAdi: 'ayse.yilmaz2', sifre: '1234567890' })).cerez;
  const f = new FormData(); f.set('dosya', new Blob([liste]), 'k.xlsx');
  assert.equal((await iste('/yonetim/personel/excel', f, c)).durum, 403);
});

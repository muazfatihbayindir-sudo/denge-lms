// Küçük .xlsx okuyucu ve toplu kullanıcı listesi. Ek paket gerektirmez: .xlsx, içinde XML dosyaları olan bir ZIP'tir.
import crypto from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const EN_BUYUK_PARCA = 30 * 1024 * 1024;
export const EN_COK_SATIR = 1000;

function zipOku(b) {
  let son = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (b.readUInt32LE(i) === 0x06054b50) { son = i; break; }
  if (son < 0) throw new Error('zip');
  const parca = new Map();
  let p = b.readUInt32LE(son + 16);
  for (let n = b.readUInt16LE(son + 10); n > 0; n--) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('zip');
    const adBoy = b.readUInt16LE(p + 28);
    parca.set(b.toString('utf8', p + 46, p + 46 + adBoy), { yontem: b.readUInt16LE(p + 10), boy: b.readUInt32LE(p + 20), yer: b.readUInt32LE(p + 42) });
    p += 46 + adBoy + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return (ad) => {
    const k = parca.get(ad);
    if (!k) return null;
    const bas = k.yer + 30 + b.readUInt16LE(k.yer + 26) + b.readUInt16LE(k.yer + 28);
    const ham = b.subarray(bas, bas + k.boy);
    return (k.yontem === 0 ? ham : inflateRawSync(ham, { maxOutputLength: EN_BUYUK_PARCA })).toString('utf8');
  };
}

const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const coz = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (t, k) =>
  k[0] === '#' ? String.fromCodePoint(k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : Number(k.slice(1))) : VARLIK[k] ?? t);
const yazilar = (x) => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => coz(m[1])).join('');
const oznitelik = (e, ad) => { const m = new RegExp(`(?:^|\\s)${ad}="([^"]*)"`).exec(e); return m ? coz(m[1]) : null; };
const sutunNo = (r) => [...r.replace(/\d+/g, '')].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0) - 1;

// Adı `sayfa` olan sayfayı, yoksa ilk sayfayı okur: [{ no, hucre: [metin, …] }, …]
export function xlsxOku(tampon, sayfa) {
  const oku = zipOku(tampon);
  const sayfalar = [...oku('xl/workbook.xml').matchAll(/<sheet\s([^>]*?)\/?>/g)].map((m) => ({ ad: oznitelik(m[1], 'name'), id: oznitelik(m[1], 'r:id') }));
  const secili = sayfalar.find((s) => s.ad === sayfa) || sayfalar[0];
  const hedef = [...oku('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s([^>]*?)\/?>/g)].find((m) => oznitelik(m[1], 'Id') === secili.id);
  const yol = oznitelik(hedef[1], 'Target');
  const xml = oku(yol.startsWith('/') ? yol.slice(1) : `xl/${yol}`);
  const ortak = [...(oku('xl/sharedStrings.xml') || '').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map((m) => yazilar(m[1]));
  const satirlar = [];
  let sira = 0;
  for (const m of xml.matchAll(/<row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    sira = Number(oznitelik(m[1] || '', 'r')) || sira + 1;
    const hucre = [];
    for (const h of (m[2] || '').matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const r = oznitelik(h[1] || '', 'r');
      const i = r ? sutunNo(r) : hucre.length;
      if (i > 200) continue;
      const tur = oznitelik(h[1] || '', 't');
      const ic = h[2] || '';
      const deger = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(ic)?.[1] ?? '';
      hucre[i] = (tur === 's' ? ortak[Number(deger)] ?? '' : tur === 'inlineStr' ? yazilar(ic) : coz(deger)).trim();
    }
    satirlar.push({ no: sira, hucre: Array.from(hucre, (x) => x ?? '') });
  }
  return satirlar;
}

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
export const kucuk = (s) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const sade = (s) => kucuk(s).replace(/[çğıöşüâîû]/g, (h) => HARF[h]).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// "Ayşe Nur Yılmaz" → ayse.yilmaz
export function adOner(ad) {
  const k = sade(ad).replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean);
  return (k.length > 1 ? `${k[0]}.${k.at(-1)}` : k[0] || '').slice(0, 36);
}
// Birbirine karışan harf ve rakamlar (0/o, 1/l/i) kullanılmaz.
export const sifreUret = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[crypto.randomInt(31)]).join('');

const BASLIK = { 'ad soyad': 'ad', 'adi soyadi': 'ad', 'kullanici adi': 'kullaniciAdi', sifre: 'sifre', departman: 'departman', yetki: 'yetki' };

// Dosyayı satır satır denetler. Sonuç: { kisiler: [{ satir, ad, kullaniciAdi, sifre, departman, rol, durum: 'yeni'|'var'|'hata', neden }], yeniDepartmanlar }
export function listeyiDenetle(tampon, { kullanicilar, departmanlar, adKural }) {
  let satirlar;
  try { satirlar = xlsxOku(tampon, 'Kişiler'); } catch { throw new Error('Dosya okunamadı. Şablonu Excel’de .xlsx olarak kaydedip yeniden seçin.'); }
  let sutun = null;
  let bas = -1;
  satirlar.slice(0, 20).some((s, i) => {
    const b = {};
    s.hucre.forEach((h, j) => { const a = BASLIK[sade(h).replace(/[^a-z ]/g, '').trim()]; if (a && b[a] === undefined) b[a] = j; });
    if (b.ad === undefined || b.departman === undefined) return false;
    sutun = b; bas = i; return true;
  });
  if (!sutun) throw new Error('Başlık satırı bulunamadı. "Ad soyad" ve "Departman" sütunları olmalı; şablondaki başlıkları değiştirmeyin.');
  const dolu = satirlar.slice(bas + 1).filter((s) => Object.values(sutun).some((j) => s.hucre[j]));
  if (!dolu.length) throw new Error('Listede kişi yok. Kişileri başlığın altındaki satırlara yazın.');
  if (dolu.length > EN_COK_SATIR) throw new Error(`Bir dosyada en çok ${EN_COK_SATIR} kişi olabilir.`);

  const alinan = new Set(kullanicilar.map((k) => k.kullaniciAdi.toLowerCase()));
  const kimlik = (ad, dep) => `${kucuk(ad)}|${kucuk(dep || '')}`;
  const kayitli = new Map(kullanicilar.map((k) => [kimlik(k.ad, k.departman), k.kullaniciAdi]));
  const depAd = new Map(departmanlar.map((d) => [kucuk(d), d]));
  const yeniDepartmanlar = [];
  const dosyada = new Map();
  const elleAdlar = new Set(dolu.map((s) => (s.hucre[sutun.kullaniciAdi] || '').toLowerCase()).filter(Boolean));

  const kisiler = dolu.map((s) => {
    const al = (k) => (sutun[k] === undefined ? '' : s.hucre[sutun[k]] || '').replace(/\s+/g, ' ').trim();
    const k = { satir: s.no, ad: al('ad'), kullaniciAdi: al('kullaniciAdi'), sifre: sutun.sifre === undefined ? '' : s.hucre[sutun.sifre] || '', departman: al('departman'), rol: 'personel', durum: 'yeni' };
    const hata = (neden) => ({ ...k, durum: 'hata', neden });
    if (!k.ad) return hata('Ad soyad boş.');
    if (k.ad.length > 100) return hata('Ad soyad çok uzun.');
    if (k.departman.length > 80) return hata('Departman adı çok uzun.');
    const yetki = sade(al('yetki'));
    if (yetki === 'yonetici') k.rol = 'yonetici';
    else if (yetki && yetki !== 'personel') return hata('Yetki "Personel" ya da "Yönetici" olmalı.');
    k.departman = depAd.get(kucuk(k.departman)) || k.departman;
    const kim = kimlik(k.ad, k.departman);
    if (k.kullaniciAdi) {
      try { k.kullaniciAdi = adKural(k.kullaniciAdi); } catch (e) { return hata(e.message); }
      if (dosyada.has(k.kullaniciAdi)) return hata(`Kullanıcı adı ${dosyada.get(k.kullaniciAdi)}. satırda da var.`);
      if (alinan.has(k.kullaniciAdi)) {
        const ayni = kullanicilar.find((x) => x.kullaniciAdi.toLowerCase() === k.kullaniciAdi);
        return kucuk(ayni.ad) === kucuk(k.ad) ? { ...k, durum: 'var', neden: 'Zaten kayıtlı.' } : hata(`Bu kullanıcı adı ${ayni.ad} adına kayıtlı.`);
      }
    } else {
      if (kayitli.has(kim)) return { ...k, kullaniciAdi: kayitli.get(kim), durum: 'var', neden: 'Zaten kayıtlı.' };
      if (dosyada.has(kim)) return hata(`Aynı ad ve departman ${dosyada.get(kim)}. satırda da var. İki ayrı kişiyse kullanıcı adlarını yazın.`);
      const kok = adOner(k.ad);
      if (kok.length < 3) return hata('Bu addan kullanıcı adı üretilemedi; elle yazın.');
      let a = kok;
      for (let n = 2; alinan.has(a) || dosyada.has(a) || elleAdlar.has(a); n++) a = `${kok}${n}`;
      k.kullaniciAdi = a;
    }
    if (k.sifre && k.sifre.length < 8) return hata('Şifre en az 8 karakter olmalı.');
    if (k.sifre.length > 200) return hata('Şifre çok uzun.');
    dosyada.set(k.kullaniciAdi, s.no); dosyada.set(kim, s.no);
    if (k.departman && !depAd.has(kucuk(k.departman))) { depAd.set(kucuk(k.departman), k.departman); yeniDepartmanlar.push(k.departman); }
    return k;
  });
  return { kisiler, yeniDepartmanlar };
}

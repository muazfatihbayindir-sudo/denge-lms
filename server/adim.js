// Etkileşimli ders adımları: denetim, karıştırma ve yanıt değerlendirme.
// Yazımda doğru yanıt hep başta durur; kişiye giderken sabit bir sırayla karıştırılır, cevap anahtarı gönderilmez.
//   anlat  {t, b, m:[], g?, bas?, sn}          anlatım (g: görsel, bas/sn: ses dosyasındaki yeri)
//   tek    {t, s, o:[], y:[], g?}               ilk seçenek doğru; y: her seçeneğin geri bildirimi
//   coklu  {t, s, o:[], d, a}                   ilk d seçenek doğru
//   sirala {t, s, o:[], a}                      yazılış sırası doğru sıra
//   esle   {t, s, c:[[sol, sağ]], a}
//   hesap  {t, s, d, tol, birim, a}
//   yaz    {t, s, min, a}                       açık uçlu; a: örnek yanıt
import crypto from 'node:crypto';

export const SORULU = ['tek', 'coklu', 'sirala', 'esle', 'hesap', 'yaz'];

export function icerikDenetle(ic) {
  if (!ic || !Array.isArray(ic.adimlar) || !ic.adimlar.length || ic.adimlar.length > 100) return 'Adım listesi boş ya da çok uzun.';
  for (const [i, a] of ic.adimlar.entries()) {
    const yer = `${i + 1}. adım`;
    const metinler = (x, en) => Array.isArray(x) && x.length >= en && x.every((s) => typeof s === 'string' && s.trim());
    if (a.t === 'anlat') { if (!a.b || !metinler(a.m, 1)) return `${yer}: başlık ya da metin eksik.`; continue; }
    if (!SORULU.includes(a.t)) return `${yer}: tür geçersiz.`;
    if (typeof a.s !== 'string' || !a.s.trim()) return `${yer}: soru metni eksik.`;
    if (['tek', 'coklu', 'sirala'].includes(a.t) && !metinler(a.o, 2)) return `${yer}: seçenekler eksik.`;
    if (a.t === 'tek' && (!metinler(a.y, 2) || a.y.length !== a.o.length)) return `${yer}: her seçeneğin geri bildirimi olmalı.`;
    if (a.t === 'coklu' && !(Number.isInteger(a.d) && a.d >= 1 && a.d < a.o.length)) return `${yer}: doğru sayısı geçersiz.`;
    if (a.t === 'esle' && !(Array.isArray(a.c) && a.c.length >= 2 && a.c.every((x) => metinler(x, 2)))) return `${yer}: eşleşmeler eksik.`;
    if (a.t === 'hesap' && !Number.isFinite(a.d)) return `${yer}: sonuç eksik.`;
    if (a.t !== 'tek' && !a.a) return `${yer}: açıklama eksik.`;
  }
  return null;
}

// Aynı kişi ve adım için hep aynı karışım; doğru sıranın kendisi gelirse bir kaydırılır.
export function karisim(n, ...anahtar) {
  const sira = [...Array(n).keys()];
  const h = crypto.createHash('sha256').update(anahtar.join(':')).digest();
  for (let i = n - 1; i > 0; i--) {
    const j = h.readUInt16BE((i * 2) % 30) % (i + 1);
    [sira[i], sira[j]] = [sira[j], sira[i]];
  }
  if (n > 1 && sira.every((x, i) => x === i)) sira.push(sira.shift());
  return sira;
}
const sirasi = (a, no, kisi, ders) => karisim((a.o || a.c || []).length, ders, no, kisi);

// Kişiye gönderilecek hâl: yanıtlar ve geri bildirimler çıkarılmış.
export function adimAcik(a, no, kisi, ders) {
  if (a.t === 'anlat') return a;
  const p = sirasi(a, no, kisi, ders);
  const { t, s, g, birim, min } = a;
  const o = { t, s, g, birim, min };
  if (a.o) o.o = p.map((i) => a.o[i]);
  if (t === 'coklu') o.adet = a.d;
  if (t === 'esle') { o.sol = a.c.map((x) => x[0]); o.sag = p.map((i) => a.c[i][1]); }
  return o;
}

export function adimDegerlendir(a, no, kisi, ders, yanit) {
  const p = sirasi(a, no, kisi, ders);
  const liste = Array.isArray(yanit) ? yanit : [];
  if (a.t === 'tek') {
    const i = p[yanit];
    return i === undefined ? null : { dogru: i === 0, geri: a.y[i] };
  }
  if (a.t === 'coklu') {
    const sec = new Set(liste.map((x) => p[x]));
    const isabet = [...sec].filter((x) => x < a.d).length;
    const dogru = sec.size === a.d && isabet === a.d;
    return { dogru, geri: dogru ? a.a : `${a.d} doğru seçenekten ${isabet} tanesini buldunuz${sec.size > isabet ? `, ${sec.size - isabet} fazla seçim var` : ''}.` };
  }
  if (a.t === 'sirala' || a.t === 'esle') {
    const n = p.length;
    if (liste.length !== n) return null;
    const yer = liste.map((x, i) => p[x] === i);
    const dogru = yer.every(Boolean);
    return { dogru, yer, geri: dogru ? a.a : `${n} öğeden ${yer.filter(Boolean).length} tanesi yerinde. Yanlış olanları düzeltin.` };
  }
  if (a.t === 'hesap') {
    const x = typeof yanit === 'number' ? yanit : NaN;
    if (!Number.isFinite(x)) return null;
    const dogru = Math.abs(x - a.d) <= (a.tol ?? 0) + 1e-9;
    return { dogru, geri: dogru ? a.a : 'Sonuç tutmuyor. Verilen sayıları ve işlem sırasını yeniden kontrol edin.' };
  }
  const m = typeof yanit === 'string' ? yanit.trim().slice(0, 3000) : '';
  const dogru = m.length >= (a.min || 60);
  return { dogru, geri: dogru ? a.a : `Biraz daha ayrıntı yazın (en az ${a.min || 60} karakter).` };
}

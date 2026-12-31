import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { courseState, lessonState, icerikYuzdesi, birimSayisi, birimSn, asgariSn, jsonOku, NABIZ_EN_COK, SURE_PAYI } from './ilerleme.js';
import { listeyiDenetle, sifreUret, kucuk } from './excel.js';
import { icerikDenetle, adimAcik, adimDegerlendir, karisim, SORULU } from './adim.js';

const calistir = promisify(execFile);
const scrypt = promisify(crypto.scrypt);
const KOK = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CEREZ = 'lms_oturum';
const OTURUM_MS = 12 * 60 * 60 * 1000;
const EN_BUYUK_DOSYA = 2 * 1024 * 1024 * 1024;
const UZANTI = {
  video: ['.mp4', '.m4v', '.webm'],
  slayt: ['.pdf', '.pptx', '.ppt', '.odp'],
  pdf: ['.pdf'],
  etkilesim: ['.m4a', '.mp3'],
};
const MIME = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg' };

class Hata extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ---- yardımcılar ----
const sifrele = (pw, tuz = crypto.randomBytes(16).toString('hex')) =>
  `${tuz}:${crypto.scryptSync(pw, tuz, 64).toString('hex')}`;
function sifreDogru(pw, kayit) {
  const [tuz, h] = String(kayit).split(':');
  if (!tuz || !h) return false;
  const a = Buffer.from(h, 'hex');
  const b = crypto.scryptSync(pw, tuz, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function metin(v, ad, { max = 200, bos = false } = {}) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s && !bos) throw new Hata(400, `${ad} boş olamaz.`);
  if (s.length > max) throw new Hata(400, `${ad} en çok ${max} karakter olabilir.`);
  return s;
}
function tam(v, ad, { min = 0, max = Number.MAX_SAFE_INTEGER, bos = false } = {}) {
  if ((v === null || v === undefined || v === '') && bos) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Hata(400, `${ad} geçersiz.`);
  return n;
}
function tarih(v) {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new Hata(400, 'Son tarih geçersiz.');
  return v;
}
function kullaniciAdiKural(v) {
  const s = metin(v, 'Kullanıcı adı', { max: 120 }).toLowerCase();
  if (!/^[a-z0-9._@-]{3,}$/.test(s)) throw new Hata(400, 'Kullanıcı adı en az 3 karakter olmalı; yalnız harf (ç, ğ, ı, ö, ş, ü olmadan), rakam, nokta, tire ve alt çizgi kullanın.');
  return s;
}
function sifreKural(v) {
  if (typeof v !== 'string' || v.length < 8 || v.length > 200) throw new Hata(400, 'Şifre en az 8 karakter olmalı.');
  return v;
}

async function sofficeYolu() {
  for (const p of ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice', '/usr/local/bin/soffice', '/opt/homebrew/bin/soffice']) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}
// Her sayfanın en az açık kalacağı süre: rahat okuma süresinin yarısı, 10-90 saniye arasında.
async function pdfSureleri(dosya) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const veri = new Uint8Array(await fs.promises.readFile(dosya));
  const gorev = getDocument({ data: veri, useSystemFonts: true, verbosity: 0 });
  try {
    const belge = await gorev.promise;
    const sureler = [];
    for (let i = 1; i <= belge.numPages; i++) {
      const t = await (await belge.getPage(i)).getTextContent();
      const kelime = t.items.map((x) => x.str).join(' ').split(/\s+/).filter((x) => x.length > 1).length;
      sureler.push(Math.max(10, Math.min(90, Math.round(kelime / 6))));
    }
    return sureler;
  } finally { await gorev.destroy(); }
}
async function videoSuresi(dosya) {
  try {
    const { stdout } = await calistir('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dosya], { timeout: 30000 });
    const s = Math.round(parseFloat(stdout));
    return s > 0 ? s : null;
  } catch { return null; }
}
async function basBayt(dosya, n = 12) {
  const fh = await fs.promises.open(dosya, 'r');
  try { const { buffer } = await fh.read(Buffer.alloc(n), 0, n, 0); return buffer; } finally { await fh.close(); }
}

export function createApp({ dataDir = process.env.LMS_VERI || path.join(KOK, 'veri'), guvenliCerez = process.env.NODE_ENV === 'production', saat = Date.now } = {}) {
  const db = openDb(dataDir);
  const dosyaDizini = path.join(dataDir, 'dosyalar');
  const app = express();
  // Eski belgelerin sayfa süreleri arka planda hesaplanır.
  (async () => {
    for (const l of db.all("SELECT id, file FROM lessons WHERE type IN ('slayt','pdf') AND sureler IS NULL AND file IS NOT NULL")) {
      try { db.run('UPDATE lessons SET sureler = ? WHERE id = ?', JSON.stringify(await pdfSureleri(path.join(dosyaDizini, l.file))), l.id); } catch { /* varsayılan süre kullanılır */ }
    }
  })();
  app.disable('x-powered-by');
  // Docker içinde istek köprü ağından gelir; orada LMS_PROXY='loopback, uniquelocal' verilir.
  app.set('trust proxy', process.env.LMS_PROXY || 'loopback');
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin' });
    // Başka siteden gelen değiştirici istekleri reddet.
    const origin = req.headers.origin;
    if (!['GET', 'HEAD'].includes(req.method) && origin) {
      let host = null;
      try { host = new URL(origin).host; } catch { /* geçersiz */ }
      if (host !== req.headers.host) return res.status(403).json({ hata: 'İstek reddedildi.' });
    }
    next();
  });

  // ---- oturum ----
  const yukle = multer({
    storage: multer.diskStorage({
      destination: dosyaDizini,
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
    }),
    limits: { fileSize: EN_BUYUK_DOSYA, files: 1 },
  });

  function cerezOku(req) {
    const h = req.headers.cookie || '';
    for (const parca of h.split(';')) {
      const [k, ...v] = parca.trim().split('=');
      if (k === CEREZ) return v.join('=');
    }
    return null;
  }
  function oturumAc(res, userId) {
    const token = crypto.randomBytes(32).toString('hex');
    db.run('DELETE FROM sessions WHERE expires_at < ?', Date.now());
    db.run('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', sha(token), userId, Date.now() + OTURUM_MS);
    res.cookie(CEREZ, token, { httpOnly: true, sameSite: 'lax', secure: guvenliCerez, maxAge: OTURUM_MS, path: '/' });
  }
  app.use((req, res, next) => {
    const token = cerezOku(req);
    if (token) {
      const u = db.get(
        `SELECT u.id, u.name, u.email AS username, u.role, u.department_id FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`, sha(token), Date.now());
      if (u) req.user = u;
    }
    next();
  });
  const giris = (req, res, next) => (req.user ? next() : next(new Hata(401, 'Oturum açmanız gerekiyor.')));
  const yonetici = (req, res, next) =>
    !req.user ? next(new Hata(401, 'Oturum açmanız gerekiyor.')) : req.user.role !== 'yonetici' ? next(new Hata(403, 'Bu işlem için yetkiniz yok.')) : next();

  // Giriş denemesi sınırı (bellekte): 15 dakikada 8 hatalı deneme.
  const denemeler = new Map();
  function denemeKontrol(anahtar) {
    const k = denemeler.get(anahtar);
    if (k && k.bitis > Date.now() && k.n >= 8) throw new Hata(429, 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.');
  }
  function denemeYaz(anahtar) {
    const k = denemeler.get(anahtar);
    if (!k || k.bitis < Date.now()) denemeler.set(anahtar, { n: 1, bitis: Date.now() + 15 * 60 * 1000 });
    else k.n += 1;
  }

  const kullaniciSayisi = () => db.get('SELECT COUNT(*) AS n FROM users').n;

  app.get('/api/ben', (req, res) => {
    res.json({ kullanici: req.user || null, kurulumGerekli: kullaniciSayisi() === 0 });
  });
  app.post('/api/kurulum', (req, res) => {
    if (kullaniciSayisi() > 0) throw new Hata(403, 'Kurulum zaten yapılmış.');
    const r = db.run("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'yonetici')",
      metin(req.body.ad, 'Ad soyad', { max: 100 }), kullaniciAdiKural(req.body.kullaniciAdi), sifrele(sifreKural(req.body.sifre)));
    oturumAc(res, Number(r.lastInsertRowid));
    res.json({ tamam: true });
  });
  app.post('/api/giris', (req, res) => {
    const e = String(req.body.kullaniciAdi || '').trim().toLowerCase();
    const anahtar = `${req.ip}|${e}`;
    denemeKontrol(anahtar);
    const u = db.get('SELECT id, password, active FROM users WHERE email = ?', e);
    if (!u || !u.active || !sifreDogru(String(req.body.sifre || ''), u.password)) {
      denemeYaz(anahtar);
      throw new Hata(401, 'Kullanıcı adı veya şifre hatalı.');
    }
    denemeler.delete(anahtar);
    oturumAc(res, u.id);
    res.json({ tamam: true });
  });
  app.post('/api/cikis', (req, res) => {
    const token = cerezOku(req);
    if (token) db.run('DELETE FROM sessions WHERE token_hash = ?', sha(token));
    res.clearCookie(CEREZ, { path: '/' });
    res.json({ tamam: true });
  });
  app.post('/api/sifre', giris, (req, res) => {
    const u = db.get('SELECT password FROM users WHERE id = ?', req.user.id);
    if (!sifreDogru(String(req.body.eski || ''), u.password)) throw new Hata(400, 'Mevcut şifre hatalı.');
    db.run('UPDATE users SET password = ? WHERE id = ?', sifrele(sifreKural(req.body.yeni)), req.user.id);
    res.json({ tamam: true });
  });

  // ---- erişim ----
  function sonTarih(user, courseId) {
    return db.get(
      `SELECT MIN(due_date) AS d FROM assignments WHERE course_id = ? AND (user_id = ? OR department_id = ?)`,
      courseId, user.id, user.department_id ?? -1).d;
  }
  function atanmis(user, course) {
    if (course.open_all) return true;
    return !!db.get('SELECT 1 AS x FROM assignments WHERE course_id = ? AND (user_id = ? OR department_id = ?) LIMIT 1',
      course.id, user.id, user.department_id ?? -1);
  }
  function egitimAl(req, id) {
    const c = db.get('SELECT * FROM courses WHERE id = ?', tam(id, 'Eğitim'));
    if (!c) throw new Hata(404, 'Eğitim bulunamadı.');
    if (req.user.role !== 'yonetici' && (!c.published || !atanmis(req.user, c))) throw new Hata(404, 'Eğitim bulunamadı.');
    return c;
  }
  function dersAl(req, id) {
    const l = db.get('SELECT * FROM lessons WHERE id = ?', tam(id, 'Ders'));
    if (!l) throw new Hata(404, 'Ders bulunamadı.');
    return { lesson: l, course: egitimAl(req, l.course_id) };
  }
  const dersOzet = (d) => ({
    id: d.lesson.id, baslik: d.lesson.title, tur: d.lesson.type, olcu: d.lesson.olcu,
    yuzde: d.pct, tamam: d.done, soru: d.soru, asgariSn: asgariSn(d.lesson), etkinSn: Math.round(d.sure),
  });

  const metaOzet = (c) => { const m = jsonOku(c.meta, {}); return { kod: c.kod, alan: m.alan || null, seviye: m.seviye || null, sirketler: m.sirketler || [], gruplar: m.gruplar || [], planDk: m.dakika || null }; };

  // ---- süre ve bitiş kayıtları ----
  const zaman = () => new Date(saat()).toISOString();
  // Etkin süreyi sunucu ölçer: aynı derste art arda gelen iki bildirimin arası, en çok NABIZ_EN_COK saniye.
  const gunAdi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  const gunlukEkle = (user, sn) => { if (sn > 0) db.run('INSERT INTO gunluk_sure (user_id, gun, sn) VALUES (?, ?, ?) ON CONFLICT (user_id, gun) DO UPDATE SET sn = sn + excluded.sn', user.id, gunAdi(saat()), sn); };
  function sureIsle(user, lesson, basla) {
    const simdi = saat();
    const n = db.get('SELECT lesson_id, ms FROM nabiz WHERE user_id = ?', user.id);
    const ek = !basla && n && n.lesson_id === lesson.id ? Math.max(0, Math.min(NABIZ_EN_COK, (simdi - n.ms) / 1000)) : 0;
    db.run('INSERT INTO nabiz (user_id, lesson_id, ms) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET lesson_id = excluded.lesson_id, ms = excluded.ms', user.id, lesson.id, simdi);
    db.run(`INSERT INTO lesson_progress (user_id, lesson_id, sure_sn, ilk) VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, lesson_id) DO UPDATE SET sure_sn = sure_sn + excluded.sure_sn, ilk = COALESCE(ilk, excluded.ilk)`,
    user.id, lesson.id, ek, zaman());
    gunlukEkle(user, ek);
  }
  function dersDurumu(user, lesson, course) {
    const s = lessonState(db, user.id, lesson);
    if (s.done) db.run('UPDATE lesson_progress SET bitis = COALESCE(bitis, ?) WHERE user_id = ? AND lesson_id = ?', zaman(), user.id, lesson.id);
    if (s.done && courseState(db, user.id, course).completed) bitir(user, course);
    return { yuzde: s.pct, tamam: s.done };
  }
  const bitir = (user, course) => db.run('INSERT OR IGNORE INTO course_progress (user_id, course_id, bitti) VALUES (?, ?, ?)', user.id, course.id, zaman());

  // ---- personel ----
  app.get('/api/egitimler', giris, (req, res) => {
    const hepsi = db.all('SELECT * FROM courses WHERE published = 1 ORDER BY created_at DESC, id DESC');
    const son = db.get('SELECT l.course_id AS id FROM nabiz n JOIN lessons l ON l.id = n.lesson_id WHERE n.user_id = ?', req.user.id)?.id;
    const liste = hepsi.filter((c) => atanmis(req.user, c)).map((c) => {
      const s = courseState(db, req.user.id, c);
      const sira = s.dersler.findIndex((d) => !d.done);
      const ders = s.dersler[sira]?.lesson;
      return {
        siradaki: ders ? { id: ders.id, baslik: ders.title, tur: ders.type, no: sira + 1 } : null, sinavHazir: s.derslerTamam && !s.completed, sonAcilan: c.id === son,
        id: c.id, baslik: c.title, aciklama: c.description, yuzde: s.pct, tamam: s.completed,
        dersSayisi: s.dersler.length, bitenDers: s.dersler.filter((d) => d.done).length, sonTarih: sonTarih(req.user, c.id), ...metaOzet(c), asgariSn: s.asgariSn, etkinSn: Math.round(s.icerikSn + s.sinav.sureSn),
        turler: [...new Set(s.dersler.map((d) => d.lesson.type))],
      };
    });
    res.json(liste);
  });

  // Ana sayfadaki grafik: son yedi günün çalışma süresi.
  app.get('/api/panel', giris, (req, res) => {
    const gunler = Array.from({ length: 7 }, (_, i) => gunAdi(saat() - (6 - i) * 86400000));
    const kayit = new Map(db.all('SELECT gun, sn FROM gunluk_sure WHERE user_id = ? AND gun >= ?', req.user.id, gunler[0]).map((x) => [x.gun, x.sn]));
    res.json({ gunler: gunler.map((gun) => ({ gun, sn: Math.round(kayit.get(gun) || 0) })) });
  });

  app.get('/api/egitimler/:id', giris, (req, res) => {
    const c = egitimAl(req, req.params.id);
    const s = courseState(db, req.user.id, c);
    res.json({
      id: c.id, baslik: c.title, aciklama: c.description, baraj: c.pass_score, yayinda: !!c.published,
      yuzde: s.pct, tamam: s.completed, derslerTamam: s.derslerTamam, sonTarih: sonTarih(req.user, c.id),
      dersler: s.dersler.map(dersOzet), sinav: s.sinav, ...metaOzet(c), meta: jsonOku(c.meta, null),
      asgariSn: s.asgariSn, etkinSn: Math.round(s.icerikSn + s.sinav.sureSn),
    });
  });

  app.get('/api/dersler/:id', giris, (req, res) => {
    const { lesson, course } = dersAl(req, req.params.id);
    sureIsle(req.user, lesson, true);
    const p = db.get('SELECT data, sure_sn FROM lesson_progress WHERE user_id = ? AND lesson_id = ?', req.user.id, lesson.id);
    const yanitlar = Object.fromEntries(db.all('SELECT adim, dogru, yanit FROM adim_yanit WHERE user_id = ? AND lesson_id = ?', req.user.id, lesson.id).map((x) => [x.adim, x]));
    const adimlar = lesson.type === 'etkilesim' ? jsonOku(lesson.icerik, { adimlar: [] }).adimlar : null;
    const sorular = db.all(
      `SELECT q.id, q.text, q.options, q.konum, q.explanation, COALESCE(a.correct, 0) AS cozuldu
       FROM questions q LEFT JOIN question_answers a ON a.question_id = q.id AND a.user_id = ?
       WHERE q.lesson_id = ? ORDER BY q.konum IS NULL, q.konum, q.position, q.id`, req.user.id, lesson.id);
    const sira = db.all('SELECT id FROM lessons WHERE course_id = ? ORDER BY position, id', course.id).map((x) => x.id);
    const i = sira.indexOf(lesson.id);
    res.json({
      id: lesson.id, egitimId: course.id, egitim: course.title, baslik: lesson.title, tur: lesson.type, olcu: lesson.olcu,
      dosyaVar: !!lesson.file, gorulen: JSON.parse(p.data), etkinSn: Math.round(p.sure_sn), asgariSn: asgariSn(lesson),
      sureler: lesson.type === 'video' ? null : Array.from({ length: birimSayisi(lesson) }, (_, n) => birimSn(lesson, n + 1)),
      adimlar: adimlar && adimlar.map((a, n) => ({
        ...adimAcik(a, n + 1, req.user.id, lesson.id),
        cozuldu: !!yanitlar[n + 1]?.dogru, geri: yanitlar[n + 1]?.dogru ? (a.t === 'tek' ? a.y[0] : a.a) : '',
        yanit: a.t === 'yaz' ? jsonOku(yanitlar[n + 1]?.yanit, '') : undefined,
      })),
      durum: (({ pct, done }) => ({ yuzde: pct, tamam: done }))(lessonState(db, req.user.id, lesson)),
      sorular: sorular.map((q) => ({
        id: q.id, metin: q.text, secenekler: JSON.parse(q.options), konum: q.konum,
        cozuldu: !!q.cozuldu, aciklama: q.cozuldu ? q.explanation : '',
      })),
      onceki: sira[i - 1] ?? null, sonraki: sira[i + 1] ?? null,
    });
  });

  // Hem süre bildirimi hem ilerleme. Birimler sırayla ve ancak ölçülen etkin süre yettiği kadar kabul edilir.
  app.post('/api/dersler/:id/ilerleme', giris, (req, res) => {
    const { lesson, course } = dersAl(req, req.params.id);
    sureIsle(req.user, lesson, req.body.basla === true);
    const video = lesson.type === 'video';
    const toplam = lesson.type === 'soru' ? 0 : birimSayisi(lesson);
    const [alt, ust, atlama] = video ? [0, toplam - 1, 2] : [1, toplam, 1];
    const p = db.get('SELECT data, sure_sn, muaf_sn, muaf_birim FROM lesson_progress WHERE user_id = ? AND lesson_id = ?', req.user.id, lesson.id);
    const kume = new Set(JSON.parse(p.data));
    const adimlar = lesson.type === 'etkilesim' ? jsonOku(lesson.icerik, { adimlar: [] }).adimlar : null;
    const cozulen = adimlar ? new Set(db.all('SELECT adim FROM adim_yanit WHERE user_id = ? AND lesson_id = ? AND dogru = 1', req.user.id, lesson.id).map((x) => x.adim)) : null;
    let kalan = p.sure_sn + p.muaf_sn + SURE_PAYI;
    let enIleri = alt - 1;
    const muaf = new Set(jsonOku(p.muaf_birim, []));
    for (const x of kume) { if (!muaf.has(x)) kalan -= birimSn(lesson, x); if (x > enIleri) enIleri = x; }
    let bekle = 0;
    const gelen = (Array.isArray(req.body.gorulen) ? req.body.gorulen : []).slice(0, 5000)
      .filter((x) => Number.isInteger(x) && x >= alt && x <= ust && !kume.has(x)).sort((a, b) => a - b);
    for (const x of gelen) {
      if (x > enIleri + atlama) break;
      if (adimlar && SORULU.includes(adimlar[x - 1].t) && !cozulen.has(x)) break;
      const sn = birimSn(lesson, x);
      if (sn > kalan) { bekle = Math.ceil(sn - kalan); break; }
      kalan -= sn; kume.add(x); enIleri = Math.max(enIleri, x);
    }
    const gorulen = [...kume].sort((a, b) => a - b);
    db.run('UPDATE lesson_progress SET data = ?, content_pct = ? WHERE user_id = ? AND lesson_id = ?',
      JSON.stringify(gorulen), icerikYuzdesi(lesson, gorulen), req.user.id, lesson.id);
    res.json({ ...dersDurumu(req.user, lesson, course), red: gelen.filter((x) => !kume.has(x)), bekle, etkinSn: Math.round(p.sure_sn) });
  });

  app.post('/api/dersler/:id/adim', giris, (req, res) => {
    const { lesson } = dersAl(req, req.params.id);
    const no = tam(req.body.no, 'Adım', { min: 1 });
    const a = lesson.type === 'etkilesim' ? jsonOku(lesson.icerik, { adimlar: [] }).adimlar[no - 1] : null;
    if (!a || !SORULU.includes(a.t)) throw new Hata(404, 'Adım bulunamadı.');
    const gorulen = JSON.parse(db.get('SELECT data FROM lesson_progress WHERE user_id = ? AND lesson_id = ?', req.user.id, lesson.id)?.data || '[]');
    if (no > Math.max(0, ...gorulen) + 1) throw new Hata(400, 'Önce önceki adımları tamamlayın.');
    const s = adimDegerlendir(a, no, req.user.id, lesson.id, req.body.yanit);
    if (!s) throw new Hata(400, 'Yanıt eksik.');
    db.run(`INSERT INTO adim_yanit (user_id, lesson_id, adim, dogru, ilk_dogru, yanit) VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT (user_id, lesson_id, adim) DO UPDATE SET dogru = MAX(dogru, excluded.dogru), deneme = deneme + 1, yanit = excluded.yanit`,
    req.user.id, lesson.id, no, s.dogru ? 1 : 0, s.dogru ? 1 : 0, JSON.stringify(req.body.yanit ?? null).slice(0, 4000));
    res.json(s);
  });

  app.post('/api/sorular/:id/yanit', giris, (req, res) => {
    const q = db.get('SELECT * FROM questions WHERE id = ?', tam(req.params.id, 'Soru'));
    if (!q || q.lesson_id === null) throw new Hata(404, 'Soru bulunamadı.');
    const { lesson, course } = dersAl(req, q.lesson_id);
    const dogru = tam(req.body.secim, 'Seçim', { max: 10 }) === q.correct ? 1 : 0;
    db.run(
      `INSERT INTO question_answers (user_id, question_id, correct) VALUES (?, ?, ?)
       ON CONFLICT (user_id, question_id) DO UPDATE SET correct = MAX(correct, excluded.correct), attempts = attempts + 1`,
      req.user.id, q.id, dogru);
    res.json({ dogru: !!dogru, aciklama: dogru ? q.explanation : '', ...dersDurumu(req.user, lesson, course) });
  });

  app.get('/api/dosya/:id', giris, (req, res) => {
    const { lesson } = dersAl(req, req.params.id);
    if (!lesson.file) throw new Hata(404, 'Dosya bulunamadı.');
    res.sendFile(lesson.file, {
      root: dosyaDizini,
      headers: { 'Content-Type': lesson.mime, 'Content-Disposition': 'inline', 'Cache-Control': 'private, no-cache' },
    });
  });

  app.get('/api/egitimler/:id/sinav', giris, (req, res) => {
    const c = egitimAl(req, req.params.id);
    const s = courseState(db, req.user.id, c);
    if (!s.sinav.soru) throw new Hata(404, 'Bu eğitimde sınav yok.');
    if (!s.derslerTamam && req.user.role !== 'yonetici') throw new Hata(403, 'Sınava girmek için önce bütün dersleri tamamlayın.');
    // Açık sınav varsa aynı sorularla sürer; sayfayı yenilemek yeni soru çektirmez.
    let o = db.get('SELECT * FROM sinav_oturum WHERE user_id = ? AND course_id = ?', req.user.id, c.id);
    const havuz = db.all('SELECT id, text, options, critical, kazanim FROM questions WHERE course_id = ? AND lesson_id IS NULL', c.id);
    const bul = new Map(havuz.map((q) => [q.id, q]));
    if (o && !JSON.parse(o.sorular).every((x) => bul.has(x.id))) o = null;
    if (!o) {
      const secilen = soruCek(havuz, s.sinav.soru).map((q) => ({ id: q.id, sira: karistir([...JSON.parse(q.options).keys()]) }));
      o = { sorular: JSON.stringify(secilen), basladi: saat() };
      db.run('INSERT INTO sinav_oturum (user_id, course_id, sorular, basladi) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, course_id) DO UPDATE SET sorular = excluded.sorular, basladi = excluded.basladi',
        req.user.id, c.id, o.sorular, o.basladi);
    }
    const sorular = JSON.parse(o.sorular).map((x) => {
      const q = bul.get(x.id); const sec = JSON.parse(q.options);
      return { id: q.id, metin: q.text, secenekler: x.sira.map((i) => sec[i]) };
    });
    res.json({ baslik: c.title, baraj: c.pass_score, kritik: sorular.filter((q) => bul.get(q.id).critical).length, sorular, sinav: s.sinav });
  });
  function karistir(d) {
    for (let i = d.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  // Kritik soruların hepsi, kalanlar kazanımlara eşit dağıtılarak rastgele çekilir.
  function soruCek(havuz, adet) {
    const secilen = karistir(havuz.filter((q) => q.critical)).slice(0, adet);
    const grup = new Map();
    for (const q of karistir(havuz.filter((x) => !x.critical))) grup.set(q.kazanim, [...(grup.get(q.kazanim) || []), q]);
    const sayi = (k) => secilen.filter((q) => q.kazanim === k).length;
    while (secilen.length < adet) {
      const k = karistir([...grup.keys()].filter((x) => grup.get(x).length)).sort((a, b) => sayi(a) - sayi(b))[0];
      secilen.push(grup.get(k).pop());
    }
    return karistir(secilen);
  }

  app.post('/api/egitimler/:id/sinav', giris, (req, res) => {
    const c = egitimAl(req, req.params.id);
    const s = courseState(db, req.user.id, c);
    if (!s.sinav.soru) throw new Hata(404, 'Bu eğitimde sınav yok.');
    if (!s.derslerTamam && req.user.role !== 'yonetici') throw new Hata(403, 'Sınava girmek için önce bütün dersleri tamamlayın.');
    const o = db.get('SELECT * FROM sinav_oturum WHERE user_id = ? AND course_id = ?', req.user.id, c.id);
    if (!o) throw new Hata(409, 'Açık bir sınavınız yok. Sınav sayfasını yeniden açın.');
    const yanit = req.body.yanitlar && typeof req.body.yanitlar === 'object' ? req.body.yanitlar : {};
    const sonuclar = JSON.parse(o.sorular).map((x) => {
      const q = db.get('SELECT correct, critical, kazanim, explanation FROM questions WHERE id = ?', x.id);
      return q && { id: x.id, dogru: x.sira[yanit[x.id]] === q.correct, kritik: !!q.critical, kazanim: q.kazanim, aciklama: q.explanation };
    }).filter(Boolean);
    if (!sonuclar.length) throw new Hata(409, 'Sınav soruları değişti. Sınav sayfasını yeniden açın.');
    const dogru = sonuclar.filter((x) => x.dogru).length;
    const puan = Math.round((dogru / sonuclar.length) * 100);
    const kritikYanlis = sonuclar.filter((x) => x.kritik && !x.dogru).length;
    const gecti = puan >= c.pass_score && !kritikYanlis;
    const sureSn = Math.round((saat() - o.basladi) / 1000);
    const adlar = jsonOku(c.meta, {}).kazanimlar || [];
    const kazanimlar = adlar.map((ad, i) => {
      const k = sonuclar.filter((x) => x.kazanim === i + 1);
      return { ad, toplam: k.length, dogru: k.filter((x) => x.dogru).length };
    }).filter((k) => k.toplam);
    db.run('INSERT INTO exam_attempts (user_id, course_id, score, passed, sure_sn, kazanim) VALUES (?, ?, ?, ?, ?, ?)', req.user.id, c.id, puan, gecti ? 1 : 0, sureSn, JSON.stringify(kazanimlar));
    gunlukEkle(req.user, sureSn);
    db.run('DELETE FROM sinav_oturum WHERE user_id = ? AND course_id = ?', req.user.id, c.id);
    const son = courseState(db, req.user.id, c);
    if (son.completed) bitir(req.user, c);
    // Haklar bitince eğitim baştan alınır; geçen süre kayıtta kalır ama yeni tur için sayılmaz.
    const basaDondu = !gecti && !son.sinav.gecti && son.sinav.kalanHak === 0;
    if (basaDondu) {
      const ders = '(SELECT id FROM lessons WHERE course_id = ?)';
      db.run(`UPDATE lesson_progress SET data = '[]', content_pct = 0, bitis = NULL, muaf_birim = NULL, muaf_sn = -sure_sn WHERE user_id = ? AND lesson_id IN ${ders}`, req.user.id, c.id);
      db.run(`DELETE FROM adim_yanit WHERE user_id = ? AND lesson_id IN ${ders}`, req.user.id, c.id);
      db.run(`DELETE FROM question_answers WHERE user_id = ? AND question_id IN (SELECT id FROM questions WHERE lesson_id IN ${ders})`, req.user.id, c.id);
      db.run('UPDATE exam_attempts SET tur_kapandi = 1 WHERE user_id = ? AND course_id = ?', req.user.id, c.id);
    }
    res.json({
      puan, gecti, dogru, toplam: sonuclar.length, baraj: c.pass_score, kritikYanlis, sureSn, kazanimlar, basaDondu, kalanHak: son.sinav.kalanHak,
      sonuclar: sonuclar.map((x) => ({ id: x.id, dogru: x.dogru, kritik: x.kritik, aciklama: gecti ? x.aciklama : '' })),
    });
  });

  // ---- yönetim ----
  const y = express.Router();
  y.use(yonetici);

  y.get('/departmanlar', (req, res) => {
    res.json(db.all(`SELECT d.id, d.name AS ad, (SELECT COUNT(*) FROM users u WHERE u.department_id = d.id AND u.active = 1) AS kisi
                     FROM departments d ORDER BY d.name`));
  });
  y.post('/departmanlar', (req, res) => {
    const ad = metin(req.body.ad, 'Departman adı', { max: 80 });
    if (db.get('SELECT 1 AS x FROM departments WHERE name = ?', ad)) throw new Hata(400, 'Bu adda bir departman var.');
    res.json({ id: Number(db.run('INSERT INTO departments (name) VALUES (?)', ad).lastInsertRowid) });
  });
  y.delete('/departmanlar/:id', (req, res) => {
    db.run('DELETE FROM departments WHERE id = ?', tam(req.params.id, 'Departman'));
    res.json({ tamam: true });
  });

  y.get('/personel', (req, res) => {
    res.json(db.all(
      `SELECT u.id, u.name AS ad, u.email AS kullaniciAdi, u.role AS rol, u.department_id AS departmanId, d.name AS departman, u.active AS aktif
       FROM users u LEFT JOIN departments d ON d.id = u.department_id ORDER BY u.active DESC, u.name`));
  });
  const departmanId = (v) => {
    const id = tam(v, 'Departman', { bos: true });
    if (id !== null && !db.get('SELECT 1 AS x FROM departments WHERE id = ?', id)) throw new Hata(400, 'Departman bulunamadı.');
    return id;
  };
  const rol = (v) => (v === 'yonetici' ? 'yonetici' : 'personel');
  y.post('/personel', (req, res) => {
    const e = kullaniciAdiKural(req.body.kullaniciAdi);
    if (db.get('SELECT 1 AS x FROM users WHERE email = ?', e)) throw new Hata(400, 'Bu kullanıcı adı başkasında kayıtlı.');
    const r = db.run('INSERT INTO users (name, email, password, role, department_id) VALUES (?, ?, ?, ?, ?)',
      metin(req.body.ad, 'Ad soyad', { max: 100 }), e, sifrele(sifreKural(req.body.sifre)), rol(req.body.rol), departmanId(req.body.departmanId));
    res.json({ id: Number(r.lastInsertRowid) });
  });
  y.put('/personel/:id', (req, res) => {
    const id = tam(req.params.id, 'Kişi');
    const u = db.get('SELECT * FROM users WHERE id = ?', id);
    if (!u) throw new Hata(404, 'Kişi bulunamadı.');
    const yeniRol = rol(req.body.rol);
    const aktif = req.body.aktif ? 1 : 0;
    if (id === req.user.id && (yeniRol !== 'yonetici' || !aktif)) throw new Hata(400, 'Kendi yönetici yetkinizi kaldıramazsınız.');
    const e = kullaniciAdiKural(req.body.kullaniciAdi);
    if (db.get('SELECT 1 AS x FROM users WHERE email = ? AND id <> ?', e, id)) throw new Hata(400, 'Bu kullanıcı adı başkasında kayıtlı.');
    db.run('UPDATE users SET name = ?, email = ?, role = ?, department_id = ?, active = ? WHERE id = ?',
      metin(req.body.ad, 'Ad soyad', { max: 100 }), e, yeniRol, departmanId(req.body.departmanId), aktif, id);
    if (req.body.sifre) db.run('UPDATE users SET password = ? WHERE id = ?', sifrele(sifreKural(req.body.sifre)), id);
    if (!aktif || req.body.sifre) db.run('DELETE FROM sessions WHERE user_id = ?', id);
    res.json({ tamam: true });
  });

  // Excel'den toplu ekleme. onay=1 gelmedikçe yalnız denetler; kayıtlı kişilere dokunmaz, hatalı satırları atlar.
  const excelYukle = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
  y.post('/personel/excel', excelYukle.single('dosya'), async (req, res) => {
    if (!req.file) throw new Hata(400, 'Bir Excel dosyası seçin.');
    const denetle = () => {
      try {
        return listeyiDenetle(req.file.buffer, {
          kullanicilar: db.all('SELECT u.name AS ad, u.email AS kullaniciAdi, d.name AS departman FROM users u LEFT JOIN departments d ON d.id = u.department_id'),
          departmanlar: db.all('SELECT name FROM departments').map((d) => d.name),
          adKural: kullaniciAdiKural,
        });
      } catch (e) { throw new Hata(400, e.message); }
    };
    const { kisiler, yeniDepartmanlar } = denetle();
    const goster = ({ sifre, ...k }) => ({ ...k, sifreVar: !!sifre });
    if (req.body.onay !== '1') return res.json({ kisiler: kisiler.map(goster), yeniDepartmanlar });
    const yeni = kisiler.filter((k) => k.durum === 'yeni');
    if (!yeni.length) throw new Hata(400, 'Eklenecek yeni kişi yok.');
    // Şifreleme bilerek yavaştır; site bu sırada yanıt vermeye devam etsin diye sırayla ve arka planda yapılır.
    for (const k of yeni) {
      k.uretilen = k.sifre ? null : sifreUret();
      const tuz = crypto.randomBytes(16).toString('hex');
      k.kayit = `${tuz}:${(await scrypt(k.sifre || k.uretilen, tuz, 64)).toString('hex')}`;
    }
    db.raw.exec('BEGIN IMMEDIATE');
    try {
      const dep = new Map(db.all('SELECT id, name FROM departments').map((d) => [kucuk(d.name), d.id]));
      for (const k of yeni) {
        if (k.departman && !dep.has(kucuk(k.departman))) dep.set(kucuk(k.departman), Number(db.run('INSERT INTO departments (name) VALUES (?)', k.departman).lastInsertRowid));
        if (db.get('SELECT 1 AS x FROM users WHERE email = ?', k.kullaniciAdi)) throw new Hata(409, 'Liste bu sırada değişti. Dosyayı yeniden denetleyin.');
        db.run('INSERT INTO users (name, email, password, role, department_id) VALUES (?, ?, ?, ?, ?)', k.ad, k.kullaniciAdi, k.kayit, k.rol, k.departman ? dep.get(kucuk(k.departman)) : null);
      }
      db.raw.exec('COMMIT');
    } catch (e) { db.raw.exec('ROLLBACK'); throw e; }
    res.json({ eklenen: yeni.map((k) => ({ ad: k.ad, kullaniciAdi: k.kullaniciAdi, departman: k.departman, sifre: k.uretilen })) });
  });

  // Eğitimin hedef kitlesi: atananlar (kişi + departman) ya da herkes.
  function hedefKitle(c) {
    const temel = `SELECT u.id, u.name AS ad, u.department_id, d.name AS departman FROM users u
                   LEFT JOIN departments d ON d.id = u.department_id WHERE u.active = 1`;
    if (c.open_all) return db.all(`${temel} ORDER BY u.name`);
    return db.all(
      `${temel} AND (u.id IN (SELECT user_id FROM assignments WHERE course_id = ? AND user_id IS NOT NULL)
         OR u.department_id IN (SELECT department_id FROM assignments WHERE course_id = ? AND department_id IS NOT NULL))
       ORDER BY u.name`, c.id, c.id);
  }
  function sureOzet(uid, c, s) {
    const t = db.get('SELECT MIN(p.ilk) AS basladi FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ? AND l.course_id = ?', uid, c.id);
    const b = db.get('SELECT bitti FROM course_progress WHERE user_id = ? AND course_id = ?', uid, c.id);
    const i = db.get('SELECT COUNT(*) AS n, COALESCE(SUM(a.ilk_dogru), 0) AS d FROM adim_yanit a JOIN lessons l ON l.id = a.lesson_id WHERE a.user_id = ? AND l.course_id = ?', uid, c.id);
    return { basladi: t.basladi, bitti: b?.bitti || null, icerikSn: Math.round(s.icerikSn), sinavSn: s.sinav.sureSn, asgariSn: s.asgariSn, ilkDogru: i.n ? Math.round((i.d / i.n) * 100) : null };
  }
  function rapor(c) {
    const simdi = new Date(); // yerel tarih
    const bugun = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, '0')}-${String(simdi.getDate()).padStart(2, '0')}`;
    return hedefKitle(c).map((u) => {
      const s = courseState(db, u.id, c);
      const son = sonTarih(u, c.id);
      return {
        id: u.id, ad: u.ad, departman: u.departman, yuzde: s.pct, tamam: s.completed,
        sinavPuani: s.sinav.enIyi, deneme: s.sinav.deneme, sonTarih: son,
        gecikti: !s.completed && !!son && son < bugun,
        ...sureOzet(u.id, c, s),
      };
    });
  }

  y.get('/egitimler', (req, res) => {
    res.json(db.all('SELECT * FROM courses ORDER BY created_at DESC, id DESC').map((c) => {
      const r = rapor(c);
      return {
        id: c.id, baslik: c.title, yayinda: !!c.published, herkeseAcik: !!c.open_all, ...metaOzet(c),
        ders: db.get('SELECT COUNT(*) AS n FROM lessons WHERE course_id = ?', c.id).n,
        hedef: r.length, tamamlayan: r.filter((x) => x.tamam).length, geciken: r.filter((x) => x.gecikti).length,
        ortalama: r.length ? Math.round(r.reduce((a, x) => a + x.yuzde, 0) / r.length) : 0,
      };
    }));
  });
  const egitimGovde = (b) => [
    metin(b.baslik, 'Başlık', { max: 150 }), metin(b.aciklama, 'Açıklama', { max: 2000, bos: true }),
    tam(b.baraj ?? 70, 'Baraj', { min: 1, max: 100 }), b.yayinda ? 1 : 0, b.herkeseAcik ? 1 : 0,
  ];
  y.post('/egitimler', (req, res) => {
    const r = db.run('INSERT INTO courses (title, description, pass_score, published, open_all) VALUES (?, ?, ?, ?, ?)', ...egitimGovde(req.body));
    ekAlanlar(Number(r.lastInsertRowid), req.body);
    res.json({ id: Number(r.lastInsertRowid) });
  });
  const yEgitim = (id) => {
    const c = db.get('SELECT * FROM courses WHERE id = ?', tam(id, 'Eğitim'));
    if (!c) throw new Hata(404, 'Eğitim bulunamadı.');
    return c;
  };
  const soruCikti = (q) => ({ id: q.id, metin: q.text, secenekler: JSON.parse(q.options), dogru: q.correct, aciklama: q.explanation, konum: q.konum, kritik: !!q.critical, kazanim: q.kazanim });
  y.get('/egitimler/:id', (req, res) => {
    const c = yEgitim(req.params.id);
    const sorular = db.all('SELECT * FROM questions WHERE course_id = ? ORDER BY konum IS NULL, konum, position, id', c.id);
    res.json({
      id: c.id, baslik: c.title, aciklama: c.description, baraj: c.pass_score, yayinda: !!c.published, herkeseAcik: !!c.open_all, kod: c.kod, meta: jsonOku(c.meta, null), sinavAdet: c.sinav_adet, sinavHak: c.sinav_hak,
      dersler: db.all('SELECT * FROM lessons WHERE course_id = ? ORDER BY position, id', c.id).map((l) => ({
        id: l.id, baslik: l.title, tur: l.type, dosyaAdi: l.file_name, olcu: l.olcu,
        sorular: sorular.filter((q) => q.lesson_id === l.id).map(soruCikti),
      })),
      sinavSorulari: sorular.filter((q) => q.lesson_id === null).map(soruCikti),
      atamalar: db.all(
        `SELECT a.id, a.due_date AS sonTarih, d.name AS departman, u.name AS kisi FROM assignments a
         LEFT JOIN departments d ON d.id = a.department_id LEFT JOIN users u ON u.id = a.user_id
         WHERE a.course_id = ? ORDER BY a.id`, c.id),
      rapor: rapor(c),
    });
  });
  y.get('/egitimler/:id/kisi/:uid', (req, res) => {
    const c = yEgitim(req.params.id);
    const u = db.get('SELECT id, name AS ad FROM users WHERE id = ?', tam(req.params.uid, 'Kişi'));
    if (!u) throw new Hata(404, 'Kişi bulunamadı.');
    const s = courseState(db, u.id, c);
    res.json({
      ...u, ...sureOzet(u.id, c, s),
      dersler: s.dersler.map((d) => {
        const p = db.get('SELECT ilk, bitis FROM lesson_progress WHERE user_id = ? AND lesson_id = ?', u.id, d.lesson.id);
        const ic = jsonOku(d.lesson.icerik, { adimlar: [] }).adimlar;
        return {
          ...dersOzet(d), ilk: p?.ilk || null, bitis: p?.bitis || null,
          yazilanlar: db.all('SELECT adim, yanit FROM adim_yanit WHERE user_id = ? AND lesson_id = ? AND dogru = 1', u.id, d.lesson.id)
            .filter((x) => ic[x.adim - 1]?.t === 'yaz').map((x) => ({ soru: ic[x.adim - 1].s, yanit: jsonOku(x.yanit, '') })),
        };
      }),
      denemeler: db.all('SELECT score AS puan, passed AS gecti, sure_sn AS sureSn, kazanim, created_at AS tarih FROM exam_attempts WHERE user_id = ? AND course_id = ? ORDER BY id', u.id, c.id)
        .map((x) => ({ ...x, gecti: !!x.gecti, kazanim: jsonOku(x.kazanim, []) })),
    });
  });
  // Etiketler, kazanımlar ve sınav kuralı; yalnız gönderilen alanlar değişir.
  function ekAlanlar(id, b) {
    if (b.kod !== undefined) db.run('UPDATE courses SET kod = ? WHERE id = ?', metin(b.kod, 'Kod', { max: 20, bos: true }) || null, id);
    if (b.meta !== undefined) {
      const m = b.meta && typeof b.meta === 'object' ? JSON.stringify(b.meta) : null;
      if (m && m.length > 20000) throw new Hata(400, 'Eğitim bilgileri çok uzun.');
      db.run('UPDATE courses SET meta = ? WHERE id = ?', m, id);
    }
    if (b.sinavAdet !== undefined) db.run('UPDATE courses SET sinav_adet = ? WHERE id = ?', tam(b.sinavAdet, 'Sınav soru sayısı', { min: 1, max: 200, bos: true }), id);
    if (b.sinavHak !== undefined) db.run('UPDATE courses SET sinav_hak = ? WHERE id = ?', tam(b.sinavHak, 'Sınav hakkı', { min: 1, max: 20, bos: true }), id);
  }
  y.put('/egitimler/:id', (req, res) => {
    const c = yEgitim(req.params.id);
    db.run('UPDATE courses SET title = ?, description = ?, pass_score = ?, published = ?, open_all = ? WHERE id = ?', ...egitimGovde(req.body), c.id);
    ekAlanlar(c.id, req.body);
    res.json({ tamam: true });
  });
  const dosyaSil = (ad) => ad && fs.promises.unlink(path.join(dosyaDizini, path.basename(ad))).catch(() => {});
  y.delete('/egitimler/:id', (req, res) => {
    const c = yEgitim(req.params.id);
    const dosyalar = db.all('SELECT file FROM lessons WHERE course_id = ?', c.id);
    db.run('DELETE FROM courses WHERE id = ?', c.id);
    dosyalar.forEach((d) => dosyaSil(d.file));
    res.json({ tamam: true });
  });

  y.post('/egitimler/:id/dersler', yukle.single('dosya'), async (req, res) => {
    const gecici = req.file ? req.file.path : null;
    try {
      const c = yEgitim(req.params.id);
      const baslik = metin(req.body.baslik, 'Ders başlığı', { max: 150 });
      const tur = req.body.tur;
      if (!['video', 'slayt', 'pdf', 'soru', 'etkilesim'].includes(tur)) throw new Hata(400, 'Ders türü geçersiz.');
      // degistir: var olan dersin dosyasını yenile; sorular, yanıtlar ve ilerleme kalır.
      const degistir = tam(req.body.degistir, 'Ders', { bos: true });
      const eski = degistir === null ? null : db.get('SELECT * FROM lessons WHERE id = ? AND course_id = ?', degistir, c.id);
      if (degistir !== null && (!eski || eski.type !== tur || tur === 'soru')) throw new Hata(400, 'Dosyası değiştirilecek ders bulunamadı ya da türü farklı.');
      let dosya = null; let mime = null; let olcu = null; let icerik = null; let sureler = null;
      if (tur === 'etkilesim') {
        const ic = jsonOku(req.body.icerik, null);
        const sorun = icerikDenetle(ic);
        if (sorun) throw new Hata(400, sorun);
        icerik = JSON.stringify(ic); olcu = ic.adimlar.length;
        sureler = JSON.stringify(ic.adimlar.map((a) => Math.max(3, Math.min(600, Math.round(Number(a.sn) || 10)))));
        if (req.file) {
          const uz = path.extname(req.file.originalname).toLowerCase();
          if (!UZANTI.etkilesim.includes(uz)) throw new Hata(400, 'Ses dosyası m4a ya da mp3 olmalı.');
          dosya = path.basename(req.file.path); mime = MIME[uz];
        }
      } else if (tur !== 'soru') {
        if (!req.file) throw new Hata(400, 'Dosya seçilmedi.');
        let uz = path.extname(req.file.originalname).toLowerCase();
        if (!UZANTI[tur].includes(uz)) throw new Hata(400, `Bu ders türü için ${UZANTI[tur].join(', ')} dosyaları yüklenebilir.`);
        let yol = req.file.path;
        if (tur === 'slayt' && uz !== '.pdf') {
          const soffice = await sofficeYolu();
          if (!soffice) throw new Hata(400, 'Bu sunucuda PowerPoint dönüştürücü (LibreOffice) kurulu değil. Sunumu PowerPoint\'te "PDF olarak dışa aktar" ile kaydedip PDF dosyasını yükleyin.');
          await calistir(soffice, ['--headless', '--convert-to', 'pdf', '--outdir', dosyaDizini, yol], { timeout: 180000 });
          const pdf = yol.slice(0, -uz.length) + '.pdf';
          await fs.promises.unlink(yol).catch(() => {});
          if (!fs.existsSync(pdf)) throw new Hata(400, 'Sunum PDF\'e dönüştürülemedi.');
          yol = pdf; uz = '.pdf';
        }
        dosya = path.basename(yol);
        const bas = await basBayt(yol);
        if (uz === '.pdf') {
          if (bas.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Hata(400, 'Dosya geçerli bir PDF değil.');
          try { const s = await pdfSureleri(yol); olcu = s.length; sureler = JSON.stringify(s); } catch { throw new Hata(400, 'PDF okunamadı. Dosya bozuk ya da şifreli olabilir.'); }
        } else {
          const mp4 = bas.subarray(4, 8).toString('latin1') === 'ftyp';
          const webm = bas.readUInt32BE(0) === 0x1a45dfa3;
          if (!mp4 && !webm) throw new Hata(400, 'Dosya geçerli bir MP4 ya da WebM video değil.');
          olcu = (await videoSuresi(yol)) ?? tam(req.body.sure, 'Video süresi', { min: 1, max: 86400, bos: true });
          if (!olcu) throw new Hata(400, 'Video süresi okunamadı.');
        }
        mime = MIME[uz];
      } else if (req.file) {
        await fs.promises.unlink(req.file.path).catch(() => {});
      }
      if (eski) {
        db.run('UPDATE lessons SET title = ?, file = ?, file_name = ?, mime = ?, olcu = ?, icerik = ?, sureler = ? WHERE id = ?',
          baslik, dosya, req.file ? Buffer.from(req.file.originalname, 'latin1').toString('utf8').slice(0, 200) : null, mime, olcu, icerik, sureler, eski.id);
        const yeni = db.get('SELECT * FROM lessons WHERE id = ?', eski.id);
        const n = birimSayisi(yeni); const [alt, ust] = tur === 'video' ? [0, n - 1] : [1, n];
        for (const p of db.all('SELECT user_id, data FROM lesson_progress WHERE lesson_id = ?', eski.id)) {
          const g = JSON.parse(p.data).filter((x) => x >= alt && x <= ust);
          db.run('UPDATE lesson_progress SET data = ?, content_pct = ? WHERE user_id = ? AND lesson_id = ?', JSON.stringify(g), icerikYuzdesi(yeni, g), p.user_id, eski.id);
        }
        dosyaSil(eski.file);
        return res.json({ id: eski.id });
      }
      const sira = db.get('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM lessons WHERE course_id = ?', c.id).p;
      const r = db.run('INSERT INTO lessons (course_id, position, title, type, file, file_name, mime, olcu, icerik, sureler) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        c.id, sira, baslik, tur, dosya, dosya ? Buffer.from(req.file.originalname, 'latin1').toString('utf8').slice(0, 200) : null, mime, olcu, icerik, sureler);
      res.json({ id: Number(r.lastInsertRowid) });
    } catch (e) {
      // Yarım kalan yüklemenin dosyalarını temizle.
      if (gecici) {
        const kok = gecici.slice(0, -path.extname(gecici).length);
        await fs.promises.unlink(gecici).catch(() => {});
        await fs.promises.unlink(`${kok}.pdf`).catch(() => {});
      }
      throw e;
    }
  });
  y.put('/dersler/:id', (req, res) => {
    const id = tam(req.params.id, 'Ders');
    const l = db.get('SELECT * FROM lessons WHERE id = ?', id);
    if (!l) throw new Hata(404, 'Ders bulunamadı.');
    if (req.body.baslik !== undefined) db.run('UPDATE lessons SET title = ? WHERE id = ?', metin(req.body.baslik, 'Ders başlığı', { max: 150 }), id);
    if (req.body.yon === 'yukari' || req.body.yon === 'asagi') {
      const sira = db.all('SELECT id FROM lessons WHERE course_id = ? ORDER BY position, id', l.course_id).map((x) => x.id);
      const i = sira.indexOf(id);
      const j = req.body.yon === 'yukari' ? i - 1 : i + 1;
      if (j >= 0 && j < sira.length) [sira[i], sira[j]] = [sira[j], sira[i]];
      sira.forEach((lid, n) => db.run('UPDATE lessons SET position = ? WHERE id = ?', n + 1, lid));
    }
    res.json({ tamam: true });
  });
  y.delete('/dersler/:id', (req, res) => {
    const l = db.get('SELECT * FROM lessons WHERE id = ?', tam(req.params.id, 'Ders'));
    if (l) { db.run('DELETE FROM lessons WHERE id = ?', l.id); dosyaSil(l.file); }
    res.json({ tamam: true });
  });

  function soruGovde(b) {
    const secenekler = Array.isArray(b.secenekler) ? b.secenekler.map((s) => metin(s, 'Seçenek', { max: 300 })) : [];
    if (secenekler.length < 2 || secenekler.length > 6) throw new Hata(400, 'Soruda 2 ile 6 arasında seçenek olmalı.');
    return [metin(b.metin, 'Soru metni', { max: 1000 }), JSON.stringify(secenekler),
      tam(b.dogru, 'Doğru seçenek', { max: secenekler.length - 1 }), metin(b.aciklama, 'Açıklama', { max: 1000, bos: true }),
      tam(b.konum, 'Konum', { min: 0, max: 86400, bos: true }), b.kritik ? 1 : 0, tam(b.kazanim, 'Kazanım', { min: 1, max: 20, bos: true })];
  }
  y.post('/egitimler/:id/sorular', (req, res) => {
    const c = yEgitim(req.params.id);
    const dersId = tam(req.body.dersId, 'Ders', { bos: true });
    if (dersId !== null && !db.get('SELECT 1 AS x FROM lessons WHERE id = ? AND course_id = ?', dersId, c.id)) throw new Hata(400, 'Ders bulunamadı.');
    const g = soruGovde(req.body);
    if (dersId === null) g[4] = null; else g[5] = 0; // kritik yalnız sınav sorusunda
    const sira = db.get('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM questions WHERE course_id = ?', c.id).p;
    const r = db.run('INSERT INTO questions (course_id, lesson_id, position, text, options, correct, explanation, konum, critical, kazanim) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      c.id, dersId, sira, ...g);
    res.json({ id: Number(r.lastInsertRowid) });
  });
  y.put('/sorular/:id', (req, res) => {
    const q = db.get('SELECT * FROM questions WHERE id = ?', tam(req.params.id, 'Soru'));
    if (!q) throw new Hata(404, 'Soru bulunamadı.');
    const g = soruGovde(req.body);
    if (q.lesson_id === null) g[4] = null; else g[5] = 0;
    db.run('UPDATE questions SET text = ?, options = ?, correct = ?, explanation = ?, konum = ?, critical = ?, kazanim = COALESCE(?, kazanim) WHERE id = ?', ...g, q.id);
    res.json({ tamam: true });
  });
  y.delete('/sorular/:id', (req, res) => {
    db.run('DELETE FROM questions WHERE id = ?', tam(req.params.id, 'Soru'));
    res.json({ tamam: true });
  });

  y.post('/egitimler/:id/atamalar', (req, res) => {
    const c = yEgitim(req.params.id);
    const dep = tam(req.body.departmanId, 'Departman', { bos: true });
    const kisi = tam(req.body.kisiId, 'Kişi', { bos: true });
    if ((dep === null) === (kisi === null)) throw new Hata(400, 'Bir departman ya da bir kişi seçin.');
    if (dep !== null && !db.get('SELECT 1 AS x FROM departments WHERE id = ?', dep)) throw new Hata(400, 'Departman bulunamadı.');
    if (kisi !== null && !db.get('SELECT 1 AS x FROM users WHERE id = ?', kisi)) throw new Hata(400, 'Kişi bulunamadı.');
    if (db.get('SELECT 1 AS x FROM assignments WHERE course_id = ? AND department_id IS ? AND user_id IS ?', c.id, dep, kisi)) throw new Hata(400, 'Bu atama zaten var.');
    const r = db.run('INSERT INTO assignments (course_id, department_id, user_id, due_date) VALUES (?, ?, ?, ?)', c.id, dep, kisi, tarih(req.body.sonTarih));
    res.json({ id: Number(r.lastInsertRowid) });
  });
  y.delete('/atamalar/:id', (req, res) => {
    db.run('DELETE FROM assignments WHERE id = ?', tam(req.params.id, 'Atama'));
    res.json({ tamam: true });
  });

  app.use('/api/yonetim', y);
  app.use('/api', (req, res) => res.status(404).json({ hata: 'Bulunamadı.' }));

  // ---- arayüz ----
  const dist = path.join(KOK, 'web', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
  }

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ hata: err.code === 'LIMIT_FILE_SIZE' ? 'Dosya 2 GB sınırını aşıyor.' : 'Dosya yüklenemedi.' });
    }
    if (err instanceof Hata) return res.status(err.status).json({ hata: err.message });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ hata: 'İstek okunamadı.' });
    console.error(err);
    res.status(500).json({ hata: 'Beklenmeyen bir hata oluştu.' });
  });

  return { app, db, dosyaDizini };
}

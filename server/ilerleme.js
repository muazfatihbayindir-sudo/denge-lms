// İlerleme hesabı: ders yüzdesi, eğitim yüzdesi, süre kuralları.

export const DILIM_SN = 5; // video izleme dilimi (saniye)
export const VIDEO_ESIK = 90; // videonun bu yüzdesi izlenince içerik tamam sayılır
export const NABIZ_EN_COK = 20; // iki bildirim arası en çok bu kadar saniye etkin süre sayılır
export const SURE_PAYI = 6; // ağ gecikmesi için tanınan pay (saniye)
const SAYFA_SN = { slayt: 15, pdf: 20 };

export const jsonOku = (s, yoksa) => { try { return s ? JSON.parse(s) : yoksa; } catch { return yoksa; } };

// Dersin içerik biriminin sayısı: video için dilim, slayt/pdf için sayfa, etkileşimli derste adım.
export function birimSayisi(lesson) {
  if (!lesson.olcu || lesson.olcu < 1) return 0;
  return lesson.type === 'video' ? Math.max(1, Math.ceil(lesson.olcu / DILIM_SN)) : lesson.olcu;
}

// Bir birimin gerektirdiği en az süre (saniye).
export function birimSn(lesson, birim) {
  if (lesson.type === 'video') return Math.min(DILIM_SN, lesson.olcu - birim * DILIM_SN);
  const s = jsonOku(lesson.sureler, null);
  return s?.[birim - 1] ?? SAYFA_SN[lesson.type] ?? 0;
}
export function asgariSn(lesson) {
  if (lesson.type === 'video') return lesson.olcu || 0;
  let t = 0;
  for (let i = 1; i <= birimSayisi(lesson); i++) t += birimSn(lesson, i);
  return t;
}

// Görülen birimlerden içerik yüzdesi.
export function icerikYuzdesi(lesson, gorulen) {
  const toplam = birimSayisi(lesson);
  if (!toplam) return 0;
  const pct = (gorulen.length / toplam) * 100;
  if (lesson.type === 'video' && pct >= VIDEO_ESIK) return 100;
  return Math.min(100, pct);
}

export function lessonState(db, userId, lesson) {
  const p = db.get('SELECT content_pct, sure_sn FROM lesson_progress WHERE user_id = ? AND lesson_id = ?', userId, lesson.id);
  const soru = db.get('SELECT COUNT(*) AS n FROM questions WHERE lesson_id = ?', lesson.id).n;
  const dogru = db.get(
    `SELECT COUNT(*) AS n FROM question_answers a JOIN questions q ON q.id = a.question_id
     WHERE a.user_id = ? AND q.lesson_id = ? AND a.correct = 1`, userId, lesson.id).n;
  const parcalar = [];
  if (lesson.type !== 'soru') parcalar.push(p ? p.content_pct : 0);
  if (soru) parcalar.push((dogru / soru) * 100);
  const sure = p ? p.sure_sn : 0;
  if (!parcalar.length) return { pct: 100, done: true, soru, dogru, sure };
  const done = parcalar.every((x) => x >= 100);
  const pct = Math.round(parcalar.reduce((a, b) => a + b, 0) / parcalar.length);
  return { pct: done ? 100 : Math.min(99, pct), done, soru, dogru, sure };
}

export function courseState(db, userId, course) {
  const lessons = db.all('SELECT * FROM lessons WHERE course_id = ? ORDER BY position, id', course.id);
  const dersler = lessons.map((l) => ({ lesson: l, ...lessonState(db, userId, l) }));
  const havuz = db.get('SELECT COUNT(*) AS n FROM questions WHERE course_id = ? AND lesson_id IS NULL', course.id).n;
  const sinavSoru = course.sinav_adet ? Math.min(course.sinav_adet, havuz) : havuz;
  const en = db.get(
    `SELECT MAX(score) AS s, MAX(passed) AS p, COUNT(*) AS n, COALESCE(SUM(sure_sn), 0) AS sure,
            COALESCE(SUM(CASE WHEN tur_kapandi = 0 AND passed = 0 THEN 1 ELSE 0 END), 0) AS kalan
     FROM exam_attempts WHERE user_id = ? AND course_id = ?`, userId, course.id);
  const sinavGecti = !!en.p;
  const derslerTamam = dersler.every((d) => d.done);
  const birim = dersler.length + (sinavSoru ? 1 : 0);
  const toplam = dersler.reduce((a, d) => a + d.pct, 0) + (sinavSoru && sinavGecti ? 100 : 0);
  const completed = birim > 0 && derslerTamam && (!sinavSoru || sinavGecti);
  return {
    dersler,
    pct: completed ? 100 : birim ? Math.min(99, Math.round(toplam / birim)) : 0,
    completed,
    derslerTamam,
    icerikSn: dersler.reduce((a, d) => a + d.sure, 0),
    asgariSn: lessons.reduce((a, l) => a + asgariSn(l), 0),
    sinav: { soru: sinavSoru, havuz, gecti: sinavGecti, enIyi: en.s, deneme: en.n, sureSn: en.sure, hak: course.sinav_hak, kalanHak: course.sinav_hak ? Math.max(0, course.sinav_hak - en.kalan) : null },
  };
}

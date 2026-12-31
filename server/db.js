import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const SEMA = `
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE, -- kullanıcı adı; eski sürüme dönülebilsin diye sütunun adı değişmedi
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'personel' CHECK (role IN ('yonetici','personel')),
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  pass_score INTEGER NOT NULL DEFAULT 70,
  published INTEGER NOT NULL DEFAULT 0,
  open_all INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('video','slayt','pdf','soru')),
  file TEXT,
  file_name TEXT,
  mime TEXT,
  olcu INTEGER
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  options TEXT NOT NULL,
  correct INTEGER NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  konum INTEGER,
  critical INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  due_date TEXT,
  CHECK ((department_id IS NULL) <> (user_id IS NULL))
);
CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '[]',
  content_pct REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS question_answers (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  correct INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, question_id)
);
CREATE TABLE IF NOT EXISTS exam_attempts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS i_lessons_course ON lessons(course_id, position);
CREATE INDEX IF NOT EXISTS i_questions_lesson ON questions(lesson_id);
CREATE INDEX IF NOT EXISTS i_questions_course ON questions(course_id);
CREATE INDEX IF NOT EXISTS i_assign_course ON assignments(course_id);
CREATE INDEX IF NOT EXISTS i_attempts ON exam_attempts(user_id, course_id);
`;

// Eski veritabanlarını güncel şemaya taşır; var olan kayıtlara dokunmaz.
function goc(db) {
  const varMi = (t, k) => db.prepare(`PRAGMA table_info(${t})`).all().some((x) => x.name === k);
  const ekle = (t, k, tanim) => { if (!varMi(t, k)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${k} ${tanim}`); };
  ekle('questions', 'critical', 'INTEGER NOT NULL DEFAULT 0');
  ekle('questions', 'kazanim', 'INTEGER');
  ekle('courses', 'kod', 'TEXT');
  ekle('courses', 'meta', 'TEXT');
  ekle('courses', 'sinav_adet', 'INTEGER');
  ekle('courses', 'sinav_hak', 'INTEGER');
  ekle('lesson_progress', 'sure_sn', 'REAL NOT NULL DEFAULT 0');
  ekle('lesson_progress', 'muaf_sn', 'REAL NOT NULL DEFAULT 0');
  if (!varMi('lesson_progress', 'muaf_birim')) {
    // Süre kuralından önce görülen birimler süre istemez; kimse ilerlemesini kaybetmez.
    db.exec('ALTER TABLE lesson_progress ADD COLUMN muaf_birim TEXT');
    db.exec('UPDATE lesson_progress SET muaf_birim = data');
  }
  ekle('lesson_progress', 'ilk', 'TEXT');
  ekle('lesson_progress', 'bitis', 'TEXT');
  ekle('exam_attempts', 'sure_sn', 'INTEGER');
  ekle('exam_attempts', 'kazanim', 'TEXT');
  ekle('exam_attempts', 'tur_kapandi', 'INTEGER NOT NULL DEFAULT 0');
  if (!varMi('lessons', 'icerik')) {
    // Ders türü listesi tablo kuralında yazılı olduğu için tablo yeniden kurulur.
    db.exec(`PRAGMA foreign_keys = OFF; BEGIN;
      CREATE TABLE lessons_yeni (
        id INTEGER PRIMARY KEY,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        position INTEGER NOT NULL, title TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('video','slayt','pdf','soru','etkilesim')),
        file TEXT, file_name TEXT, mime TEXT, olcu INTEGER, icerik TEXT, sureler TEXT);
      INSERT INTO lessons_yeni (id, course_id, position, title, type, file, file_name, mime, olcu)
        SELECT id, course_id, position, title, type, file, file_name, mime, olcu FROM lessons;
      DROP TABLE lessons; ALTER TABLE lessons_yeni RENAME TO lessons;
      CREATE INDEX IF NOT EXISTS i_lessons_course ON lessons(course_id, position);
      COMMIT; PRAGMA foreign_keys = ON;`);
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS nabiz (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL, ms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gunluk_sure (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      gun TEXT NOT NULL, sn REAL NOT NULL DEFAULT 0, PRIMARY KEY (user_id, gun));
    CREATE TABLE IF NOT EXISTS adim_yanit (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      adim INTEGER NOT NULL, dogru INTEGER NOT NULL, ilk_dogru INTEGER NOT NULL,
      deneme INTEGER NOT NULL DEFAULT 1, yanit TEXT, PRIMARY KEY (user_id, lesson_id, adim));
    CREATE TABLE IF NOT EXISTS sinav_oturum (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      sorular TEXT NOT NULL, basladi INTEGER NOT NULL, PRIMARY KEY (user_id, course_id));
    CREATE TABLE IF NOT EXISTS course_progress (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      bitti TEXT NOT NULL, PRIMARY KEY (user_id, course_id));`);
}

export function openDb(dataDir) {
  fs.mkdirSync(path.join(dataDir, 'dosyalar'), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'lms.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SEMA);
  goc(db);
  return {
    raw: db,
    get: (sql, ...p) => db.prepare(sql).get(...p),
    all: (sql, ...p) => db.prepare(sql).all(...p),
    run: (sql, ...p) => db.prepare(sql).run(...p),
    close: () => db.close(),
  };
}

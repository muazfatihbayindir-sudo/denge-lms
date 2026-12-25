// Örnek siteden (veri-ornek) kişisiz bir başlangıç verisi üretir: eğitimler kalır; hesaplar, departmanlar,
// atamalar, ilerleme ve "Örnek eğitim" silinir. Eğitimler taslak olur. Kaynağa yazmaz.
//   node deploy/temiz-veri.mjs HEDEF_KLASOR
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const kaynak = path.join(path.dirname(fileURLToPath(import.meta.url)), '../veri-ornek');
const hedef = process.argv[2];
if (!hedef || fs.existsSync(hedef)) { console.error('Henüz var olmayan bir hedef klasör verin.'); process.exit(1); }
fs.mkdirSync(path.join(hedef, 'dosyalar'), { recursive: true });
const ara = path.join(hedef, 'ara.db'); const son = path.join(hedef, 'lms.db');
const k = new DatabaseSync(path.join(kaynak, 'lms.db'), { readOnly: true }); k.prepare('VACUUM INTO ?').run(ara); k.close();
const db = new DatabaseSync(ara); db.exec('PRAGMA foreign_keys = OFF');
const KALAN = ['courses', 'lessons', 'questions'];
for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all()) if (!KALAN.includes(name)) db.exec(`DELETE FROM "${name}"`);
db.exec(`DELETE FROM courses WHERE kod IS NULL AND title LIKE 'Örnek eğitim:%';
  DELETE FROM lessons WHERE course_id NOT IN (SELECT id FROM courses);
  DELETE FROM questions WHERE course_id NOT IN (SELECT id FROM courses);
  UPDATE courses SET published = 0, open_all = 0;`);
// Silinen kayıtların izi dosyada kalmasın diye yeniden yazılır.
db.prepare('VACUUM INTO ?').run(son); db.close(); fs.rmSync(ara);
const y = new DatabaseSync(son, { readOnly: true });
const dosyalar = y.prepare('SELECT file FROM lessons WHERE file IS NOT NULL').all().map((x) => x.file);
for (const f of dosyalar) fs.copyFileSync(path.join(kaynak, 'dosyalar', f), path.join(hedef, 'dosyalar', f), fs.constants.COPYFILE_FICLONE);
const n = (t) => y.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
console.log({ egitim: n('courses'), ders: n('lessons'), soru: n('questions'), kisi: n('users'), departman: n('departments'), dosya: dosyalar.length, kontrol: y.prepare('PRAGMA integrity_check').get().integrity_check, bagsiz: y.prepare('PRAGMA foreign_key_check').all().length });
y.close();

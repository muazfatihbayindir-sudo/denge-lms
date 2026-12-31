// 13 modülü LMS'e ekler: video + ders slaytları + uygulama föyü + sınav. Aynı başlıklı eğitim varsa atlar.
//   LMS_ADRES, LMS_KULLANICI, LMS_SIFRE ortam değişkenleri; verilmezse yerel örnek site (veri-ornek/GIRIS.txt).
//   node akademi/ekle.mjs --video 5  : yalnız o modülün videosunu yeniler; sorular ve personel ilerlemesi kalır.
//   Eğitimler, ekleyen hesaba da atanır ki kendi listesinde görünsün.
//   LMS_DEPARTMAN: atanacak departman adı (varsayılan Teknik Servis; boş bırakılırsa atama yapılmaz).
import fs from 'node:fs'; import path from 'node:path'; import { MODUL, CIKTI, KOK } from './ortak.mjs';
const giris = path.join(KOK, '../veri-ornek/GIRIS.txt'); const g = fs.existsSync(giris) ? fs.readFileSync(giris, 'utf8') : '';
const adres = process.env.LMS_ADRES || 'http://localhost:3111'; const kullaniciAdi = process.env.LMS_KULLANICI || g.match(/Yönetici:\s*(\S+)/)?.[1]; const sifre = process.env.LMS_SIFRE || g.match(/Şifre[^:]*:\s*(\S+)/)?.[1]; const dep = process.env.LMS_DEPARTMAN ?? 'Teknik Servis';
let cerez = ''; const api = async (yol, yontem = 'GET', govde) => { const f = govde instanceof FormData; const r = await fetch(adres + '/api' + yol, { method: yontem, headers: { cookie: cerez, origin: adres, ...(govde && !f ? { 'content-type': 'application/json' } : {}) }, body: f ? govde : govde && JSON.stringify(govde) }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${yontem} ${yol}: ${r.status} ${v.hata || JSON.stringify(v)}`); if (yol === '/giris') cerez = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '); return v; };
const dosya = (ad) => path.join(CIKTI, ad); const nn = (m) => String(m.no).padStart(2, '0');
const vno = process.argv.includes('--video') ? process.argv.slice(process.argv.indexOf('--video') + 1).map(Number) : null; if (vno && (!vno.length || vno.some((n) => !MODUL.find((m) => m.no === n)))) throw new Error('Modül numarası verin: --video 5');
// Eksik dosya varsa hiçbir şey ekleme.
const eksik = vno ? vno.flatMap((n) => [`modul-${nn({ no: n })}.mp4`, `modul-${nn({ no: n })}.json`]).filter((f) => !fs.existsSync(dosya(f))) : MODUL.flatMap((m) => [`modul-${nn(m)}.mp4`, `modul-${nn(m)}.json`, `foy-${nn(m)}.pdf`, ...m.lessons.map((l) => `ders-${l.id}.pdf`)]).filter((f) => !fs.existsSync(dosya(f))); if (eksik.length) { console.error('Eksik dosyalar:', eksik.join(', ')); process.exit(1); }
await api('/giris', 'POST', { kullaniciAdi, sifre }); const var_ = new Map((await api('/yonetim/egitimler')).map((e) => [e.baslik, e.id])); const depId = dep ? (await api('/yonetim/departmanlar')).find((d) => d.ad === dep)?.id : null; if (dep && !depId) throw new Error(`Departman yok: ${dep}`);
const ben = (await api('/yonetim/personel')).find((k) => k.kullaniciAdi === kullaniciAdi)?.id; const kendime = async (id) => { if (ben) await api(`/yonetim/egitimler/${id}/atamalar`, 'POST', { kisiId: ben }).catch((h) => { if (!/zaten var/.test(h.message)) throw h; }); };
if (vno) { for (const m of MODUL.filter((x) => vno.includes(x.no))) { const id = var_.get(`Modül ${m.no}: ${m.title}`); if (!id) throw new Error(`Modül ${m.no} sitede yok.`);
    const d = (await api(`/yonetim/egitimler/${id}`)).dersler.find((x) => x.tur === 'video' && x.baslik === 'Modül videosu'); if (!d) throw new Error('Modül videosu bulunamadı.'); const { plan } = JSON.parse(fs.readFileSync(dosya(`modul-${nn(m)}.json`)));
    const konum = d.sorular.map((s) => { const q = m.pre.find((x) => x.stem === s.metin); return q && Math.floor(plan.find((p) => p.id === q.topic).son + 0.35); });
    const f = new FormData(); f.set('baslik', d.baslik); f.set('tur', 'video'); f.set('degistir', String(d.id)); f.set('dosya', await fs.openAsBlob(dosya(`modul-${nn(m)}.mp4`), { type: 'video/mp4' }), `modul-${nn(m)}.mp4`); await api(`/yonetim/egitimler/${id}/dersler`, 'POST', f);
    for (const [i, s] of d.sorular.entries()) if (konum[i]) await api(`/yonetim/sorular/${s.id}`, 'PUT', { ...s, konum: konum[i] }); console.log(`Modül ${m.no} videosu yenilendi; soru saniyeleri: ${konum.join(', ')}`); } process.exit(0); }
for (const m of [...MODUL].reverse()) { const baslik = `Modül ${m.no}: ${m.title}`; if (var_.has(baslik)) { await kendime(var_.get(baslik)); console.log('atlandı (var):', baslik); continue; }
  const bilgi = { baslik, aciklama: `${m.subtitle}${m.prerequisites?.length ? ` Ön koşul: ${m.prerequisites.map((p) => 'Modül ' + Number(p.slice(4))).join(', ')}.` : ''} Uygulama yetkisi için eğitmen onayı ayrıca gerekir.`, baraj: m.passScore, herkeseAcik: false }; const { id } = await api('/yonetim/egitimler', 'POST', { ...bilgi, yayinda: false });
  try {
    const ders = async (ad, tur, yol) => { const f = new FormData(); f.set('baslik', ad); f.set('tur', tur); f.set('dosya', await fs.openAsBlob(yol, { type: tur === 'video' ? 'video/mp4' : 'application/pdf' }), path.basename(yol)); return (await api(`/yonetim/egitimler/${id}/dersler`, 'POST', f)).id; };
    const soru = (q, dersId, konum) => { const y = m.yanit[q.id]; if (!y || !(y.correct < q.options.length)) throw new Error('Cevap yok: ' + q.id); return api(`/yonetim/egitimler/${id}/sorular`, 'POST', { dersId, konum, metin: q.stem, secenekler: q.options, dogru: y.correct, aciklama: y.explanation || '', kritik: dersId === null && !!q.critical }); };
    const plan = JSON.parse(fs.readFileSync(dosya(`modul-${nn(m)}.json`))).plan; const v = await ders('Modül videosu', 'video', dosya(`modul-${nn(m)}.mp4`));
    for (const p of plan) { const q = m.pre.find((x) => x.topic === p.id); if (q) await soru(q, v, Math.floor(p.son + 0.35)); }
    for (const l of m.lessons) { const d = await ders(`${l.id} ${l.title}`, 'slayt', dosya(`ders-${l.id}.pdf`)); const { dersler } = await api(`/yonetim/egitimler/${id}`); await soru(l.check, d, dersler.find((x) => x.id === d).olcu); }
    if (m.no === 2) await ders('Ek: Kondansatör ölçümü', 'pdf', path.join(KOK, 'kaynak/kondansator-olcumu-v2.pdf'));
    await ders('Uygulama föyü', 'pdf', dosya(`foy-${nn(m)}.pdf`)); for (const q of m.post) await soru(q, null, null);
    if (depId) await api(`/yonetim/egitimler/${id}/atamalar`, 'POST', { departmanId: depId }); await kendime(id); await api(`/yonetim/egitimler/${id}`, 'PUT', { ...bilgi, yayinda: true });
    const e = await api(`/yonetim/egitimler/${id}`); console.log('eklendi:', baslik, `· ${e.dersler.length} ders, ${e.dersler.reduce((a, d) => a + d.sorular.length, 0)} ders sorusu, ${e.sinavSorulari.length} sınav sorusu (${e.sinavSorulari.filter((q) => q.kritik).length} kritik)`);
  } catch (h) { await api(`/yonetim/egitimler/${id}`, 'DELETE'); throw h; } }

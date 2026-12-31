import express from 'express';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
export const KOK = path.dirname(fileURLToPath(import.meta.url));
export const oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, 'kaynak/erp-import', f), 'utf8'));
export const MODUL = Array.from({ length: 13 }, (_, i) => { const id = `ELE-${String(i + 1).padStart(2, '0')}`; return { no: i + 1, ...oku(`ogrenci-icerigi/${id}.json`), yanit: oku(`sadece-sunucu/${id}-cevaplar.json`).answers }; });
export const CIKTI = path.join(KOK, 'cikti'); fs.mkdirSync(CIKTI, { recursive: true });
export async function ortam(kare) {
  const app = express(); app.post('/kare', express.raw({ type: '*/*', limit: '10mb' }), async (q, r) => { await kare?.(Number(q.query.m), q.body); r.end(); });
  app.use('/three', express.static(path.join(KOK, '../node_modules/three'))); app.use('/sahne', express.static(path.join(KOK, 'sahne'))); app.use('/kaynak', express.static(path.join(KOK, 'kaynak'))); app.use('/cikti', express.static(CIKTI)); app.use('/sinema', express.static(path.join(KOK, 'paket/sinema'))); app.use('/yazi', express.static(path.join(KOK, '../web/public/fonts')));
  const s = await new Promise((c) => { const x = app.listen(0, '127.0.0.1', () => c(x)); }); const adres = `http://127.0.0.1:${s.address().port}`;
  const kok = path.join(process.env.HOME, 'Library/Caches/ms-playwright/chromium-1248'); const bul = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory() && !e.name.endsWith('.framework')) { const r = bul(p); if (r) return r; } else if (/MacOS$/.test(d) && !e.isDirectory()) return p; } return null; };
  const t = await chromium.launch({ executablePath: bul(kok), args: ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const sayfa = async () => { const p = await t.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => console.log('HATA', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('KONSOL', m.text())); await p.goto(`${adres}/sahne/index.html`); await p.waitForFunction(() => window.hazir, null, { timeout: 60000 }); return p; };
  return { adres, tarayici: t, sayfa, kapat: async () => { await t.close(); s.close(); } };
}

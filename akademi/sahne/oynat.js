import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { v } from './parca.js';
import { DERS } from './dersler.js';

const W = 1280, H = 720; export const FPS = 24;
const tuval = document.getElementById('c'); const c = tuval.getContext('2d');
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W, H);
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.05;
const sahne = new T.Scene(); sahne.background = new T.Color(0x0d1626); sahne.fog = new T.Fog(0x0d1626, 14, 34);
sahne.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture; sahne.environmentIntensity = 0.38;
const gunes = new T.DirectionalLight(0xffffff, 1.75); gunes.position.set(5, 9, 7); gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024); Object.assign(gunes.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); gunes.shadow.bias = -0.0008; gunes.shadow.normalBias = 0.03;
const dolgu = new T.DirectionalLight(0x6fa0ff, 0.8); dolgu.position.set(-6, 3, -4); sahne.add(gunes, dolgu);
const zemin = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: 0x142038, roughness: 0.95 })); zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; sahne.add(zemin);
const kamera = new T.PerspectiveCamera(36, W / H, 0.1, 100);
const F = '"Avenir Next","Helvetica Neue",Helvetica,sans-serif';

const altSure = (s) => Math.max(4.2, s.length / 13.5 + 1.3);
function kurDers(id, sesler) {
  const d = DERS[id]; if (!d) throw new Error('Sahne yok: ' + id);
  const S = { g: new T.Group(), kos: [], etiketler: [], grafikler: null, formuller: null, konum: [0, 1.4, 9], bak: [0, 0, 0], don: 0.22, taban: -2.1, a: 0, ak: 0 };
  S.ekle = (...o) => { o.forEach((x) => S.g.add(x)); return o[0]; };
  S.on = (f) => S.kos.push(f); S.et = (h, y, o = {}) => S.etiketler.push({ h: Array.isArray(h) ? v(...h) : h, y, ...o });
  S.grafik = (g) => { S.grafikler = g; }; S.formul = (...f) => { S.formuller = f; }; S.kam = (p, b = [0, 0, 0], don = 0.22) => { S.konum = p; S.bak = b; S.don = don; };
  const alt = d.alt; if (sesler && sesler.length !== alt.length) throw new Error('Seslendirme cümle sayısı altyazıyla aynı değil: ' + id); let b = 0; S.alt = alt.map((s, i) => { const q = { s, bas: b, son: b + (sesler ? Math.max(3.5, sesler[i] + 0.95) : altSure(s)) }; b = q.son; return q; }); S.sure = b;
  d.kur(S); return S;
}
function sar(s, f, en) { c.font = f; const k = s.split(' '); const r = []; let q = ''; for (const w of k) { if (c.measureText(q + w).width > en && q) { r.push(q.trim()); q = ''; } q += w + ' '; } r.push(q.trim()); return r; }
const yum = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function yuvarlak(x, y, w, h, r, dolu, cizgi) { c.beginPath(); c.roundRect(x, y, w, h, r); if (dolu) { c.fillStyle = dolu; c.fill(); } if (cizgi) { c.strokeStyle = cizgi; c.lineWidth = 1.5; c.stroke(); } }

function grafikCiz(g, t, x0, y0, w, h) {
  c.globalAlpha = yum((t - 0.4) / 0.6); yuvarlak(x0, y0, w, h, 14, 'rgba(9,16,30,.86)', '#2c3d5e');
  c.fillStyle = '#fff'; c.font = `700 19px ${F}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(g.ad, x0 + 20, y0 + 31);
  const L = x0 + 52, Rr = x0 + w - 22, Us = y0 + 50 + (g.c.some((k) => k.ad) ? 24 : 0), Al = y0 + h - 40; const [xa, xb] = g.X, [ya, yb] = g.Y;
  const X = (a) => L + ((g.log ? Math.log10(a / xa) / Math.log10(xb / xa) : (a - xa) / (xb - xa)) * (Rr - L)); const Y = (a) => Al - ((a - ya) / (yb - ya)) * (Al - Us);
  c.strokeStyle = '#223250'; c.lineWidth = 1; for (let i = 0; i <= 5; i++) { const q = Us + ((Al - Us) * i) / 5; c.beginPath(); c.moveTo(L, q); c.lineTo(Rr, q); c.stroke(); const p = L + ((Rr - L) * i) / 5; c.beginPath(); c.moveTo(p, Us); c.lineTo(p, Al); c.stroke(); }
  c.strokeStyle = '#8fa2c4'; c.lineWidth = 2; const y00 = ya < 0 && yb > 0 ? Y(0) : Al; const x00 = !g.log && xa < 0 && xb > 0 ? X(0) : L; c.beginPath(); c.moveTo(L, y00); c.lineTo(Rr, y00); c.moveTo(x00, Us); c.lineTo(x00, Al); c.stroke();
  c.fillStyle = '#a9b8d3'; c.font = `600 15px ${F}`; c.textAlign = 'right'; c.textAlign = 'center'; c.fillText(g.x, (L + Rr) / 2, Al + 30); c.textAlign = 'right'; c.save(); c.translate(x0 + 20, Us + 24); c.rotate(-Math.PI / 2); c.fillText(g.y, 0, 6); c.restore();
  { const sy = (a) => String(+(+a).toPrecision(4)).replace('.', ','); c.fillStyle = '#7f92b8'; c.font = `600 13px ${F}`; c.textAlign = 'left'; if (!g.sayisiz) { c.fillText(sy(xa), L, Al + 18); c.textAlign = 'center'; c.fillText(sy(xb), Rr - 4, Al + 14); c.textAlign = 'right'; if (g.log) { for (let q = xa * 10; q < xb * 0.99; q *= 10) { c.textAlign = 'center'; c.fillText(q >= 1e6 ? q / 1e6 + 'M' : q >= 1e3 ? q / 1e3 + 'k' : q, X(q), Al + 14); } } c.textAlign = 'right'; c.fillText(sy(yb), L - 5, Us + 5); if (ya !== 0) c.fillText(sy(ya), L - 5, Al); else c.fillText('0', L - 5, Al + 2); } }
  let ax = L; c.textAlign = 'left'; g.c.forEach((k) => { if (!k.ad) return; c.fillStyle = k.r; c.fillRect(ax, y0 + 49, 16, 5); c.font = `600 15px ${F}`; c.fillStyle = '#dbe4f5'; c.fillText(k.ad, ax + 22, y0 + 56); ax += 40 + c.measureText(k.ad).width; });
  const u = yum((t - 0.8) / 2.6); c.save(); c.beginPath(); c.rect(L - 2, Us - 6, Rr - L + 4, Al - Us + 12); c.clip();
  g.c.forEach((k) => { c.strokeStyle = k.r; c.lineWidth = k.kal || 3.5; c.lineJoin = 'round'; c.setLineDash(k.kesik ? [7, 7] : []); c.beginPath(); const n = 260; for (let i = 0; i <= n * u; i++) { let p; if (k.p) p = k.p(i / n, t); else { const a = g.log ? xa * Math.pow(xb / xa, i / n) : xa + ((xb - xa) * i) / n; p = [a, k.f(a, t)]; } i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])); } c.stroke(); c.setLineDash([]);
    if (k.nok && u >= 1) { const q = (t * (k.hiz || 0.16)) % 1; const p = k.p ? k.p(q, t) : (() => { const a = g.log ? xa * Math.pow(xb / xa, q) : xa + (xb - xa) * q; return [a, k.f(a, t)]; })(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 6.5, 0, 7); c.fill(); } }); c.restore();
  if (u >= 1) (g.im || []).forEach(([a, b, s, dx = 10, dy = -10]) => { c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(X(a), Y(b), 5, 0, 7); c.fill(); c.font = `700 15px ${F}`; c.textAlign = dx < 0 ? 'right' : 'left'; c.strokeStyle = 'rgba(9,16,30,.9)'; c.lineWidth = 5; c.strokeText(s, X(a) + dx, Y(b) + dy); c.fillText(s, X(a) + dx, Y(b) + dy); });
  c.globalAlpha = 1;
}
const gecici = v(0, 0, 0);
export function ciz(S, t, m) {
  let i = S.alt.findIndex((a) => t < a.son); if (i < 0) i = S.alt.length - 1; const A = S.alt[i]; S.a = i; S.ak = (t - A.bas) / (A.son - A.bas);
  const k = t / S.sure; S.kos.forEach((f) => f(t, k)); zemin.position.y = S.taban;
  const b = v(...S.bak); const p = v(...S.konum).sub(b); p.applyAxisAngle(v(0, 1, 0), Math.sin((k - 0.5) * Math.PI) * S.don); p.multiplyScalar((1.1 - 0.1 * yum(t / 2.5)) * (S.grafikler || S.formuller ? 1.13 : 1.02)); kamera.position.copy(b).add(p); kamera.lookAt(b);
  const sag = S.grafikler || S.formuller; kamera.setViewOffset(W, H, sag ? W * 0.17 : 0, 34, W, H); kamera.updateMatrixWorld(); S.g.updateMatrixWorld(true);
  gl.render(sahne, kamera); c.globalAlpha = 1; c.drawImage(gl.domElement, 0, 0);
  // etiketler
  S.etiketler.forEach((e) => { const bas = e.a !== undefined ? S.alt[Math.min(e.a, S.alt.length - 1)].bas : 0.5; const son = e.z !== undefined ? S.alt[Math.min(e.z, S.alt.length - 1)].son : 1e9; const o = yum((t - bas) / 0.5) * yum((son - t) / 0.3); if (o <= 0) return;
    if (e.h.isVector3) gecici.copy(e.h).applyMatrix4(S.g.matrixWorld); else e.h.getWorldPosition(gecici); gecici.project(kamera); if (gecici.z > 1) return; const x = (gecici.x * 0.5 + 0.5) * W, y = (-gecici.y * 0.5 + 0.5) * H; const dx = e.dx || 0, dy = e.dy ?? -46; const y1 = typeof e.y === 'function' ? e.y(t, k) : e.y;
    c.globalAlpha = o; c.font = `700 ${e.b || 18}px ${F}`; const w = c.measureText(y1).width + 22; let X = x + dx - w / 2; X = Math.max(8, Math.min(X, (S.grafikler || S.formuller ? 788 : W - 8) - w)); const Y = Math.max(92, Math.min(570, y + dy)) - 15; if (dy || dx) { c.strokeStyle = 'rgba(200,215,245,.65)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X + w / 2, Y + 15); c.lineTo(x, y); c.stroke(); } yuvarlak(X, Y, w, 31, 8, 'rgba(12,21,40,.9)', e.r || '#5c7fbf'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(y1, X + w / 2, Y + 16.5); c.globalAlpha = 1; });
  c.textBaseline = 'alphabetic';
  if (S.grafikler) grafikCiz(S.grafikler, t, 806, 104, 446, S.formuller ? 340 : 430);
  if (S.formuller) { const ust = S.grafikler ? 458 : 210; const n = S.formuller.length; const hh = S.grafikler ? 106 : 60 + n * 58; c.globalAlpha = yum((t - 1) / 0.6); yuvarlak(806, ust, 446, hh, 14, 'rgba(9,16,30,.86)', '#2c3d5e'); c.fillStyle = '#ffd27a'; c.textAlign = 'center'; S.formuller.forEach((f, j) => { let bb = S.grafikler ? (n > 1 ? 25 : 34) : 34; do { c.font = `700 ${bb}px ${F}`; bb--; } while (c.measureText(f).width > 412); c.fillText(f, 1029, ust + (hh / (n + 1)) * (j + 1) + 10); }); c.globalAlpha = 1; }
  // başlık
  const gr = c.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, 'rgba(6,11,22,.92)'); gr.addColorStop(1, 'rgba(6,11,22,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, 100);
  c.textAlign = 'left'; c.font = `800 17px ${F}`; c.fillStyle = '#7fb0ff'; c.fillText(m.ust, 32, 35); c.font = `700 27px ${F}`; c.fillStyle = '#fff'; c.fillText(m.ad, 32, 68); c.textAlign = 'right'; c.font = `700 16px ${F}`; c.fillStyle = '#9fb2d6'; c.fillText('Denge Akademi', W - 32, 35);
  // altyazı
  const g2 = c.createLinearGradient(0, 560, 0, H); g2.addColorStop(0, 'rgba(6,11,22,0)'); g2.addColorStop(0.4, 'rgba(6,11,22,.9)'); g2.addColorStop(1, 'rgba(6,11,22,.97)'); c.fillStyle = g2; c.fillRect(0, 560, W, 160);
  const o = yum((t - A.bas) / 0.35) * yum((A.son - t) / 0.2); c.globalAlpha = o; const f = `600 27px ${F}`; const st = sar(A.s, f, 1130); c.textAlign = 'center'; c.fillStyle = '#fff'; st.forEach((s, j) => c.fillText(s, W / 2, 646 + (j - (st.length - 1) / 2) * 35)); c.globalAlpha = 1;
  c.fillStyle = '#1d2c49'; c.fillRect(0, 714, W, 6); c.fillStyle = '#4f8dff'; c.fillRect(0, 714, W * (m.ilerleme ? m.ilerleme(t) : k), 6);
}
function kart(ust, ad, alt, t, sure) {
  const o = yum(t / 0.5) * yum((sure - t) / 0.4); const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1a33'); g.addColorStop(1, '#17408b'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(127,176,255,.22)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 90 + i * 68; const u = yum((t - i * 0.08) / 1.6); c.beginPath(); c.moveTo(W, y); c.lineTo(W - 180 * u - i * 22 * u, y); c.lineTo(W - 180 * u - i * 22 * u - 40 * u, y + 30 * u); c.stroke(); c.beginPath(); c.arc(W - 180 * u - i * 22 * u - 40 * u, y + 30 * u, 5, 0, 7); c.stroke(); }
  c.globalAlpha = o; c.textAlign = 'left'; c.fillStyle = '#8fb8ff'; c.font = `800 24px ${F}`; c.fillText(ust, 90, 250); c.fillStyle = '#fff'; const st = sar(ad, `800 52px ${F}`, 860); st.forEach((s, j) => c.fillText(s, 90, 320 + j * 62)); c.fillStyle = '#c9d8f5'; const s2 = sar(alt, `500 25px ${F}`, 820); s2.forEach((s, j) => c.fillText(s, 90, 320 + st.length * 62 + 12 + j * 36)); c.globalAlpha = 1;
}
let aktif = null; const temizle = () => { if (aktif) { sahne.remove(aktif.g); aktif.g.traverse((o) => { o.geometry?.dispose(); }); aktif = null; } };
const ac = (id, sesler) => { temizle(); aktif = kurDers(id, sesler); sahne.add(aktif.g); return aktif; };
const jpeg = (q = 0.93) => new Promise((r) => tuval.toBlob(r, 'image/jpeg', q));

window.eksik = (ids) => ids.filter((i) => !DERS[i]);
window.modulUret = async (m) => {
  const ses = m.ses; const giris = ses ? Math.max(5, ses.acilis[0] + 1.6) : 5; const plan = []; let bas = giris; const son = ses ? Math.max(7, ses.guvenlik[0] + 2) : 7; const konus = ses ? [{ k: 'acilis-0', t: 0.8 }] : []; m.dersler.forEach((d) => { const S = kurDers(d.id, ses?.[d.id]); if (ses) S.alt.forEach((q, i) => konus.push({ k: `${d.id}-${i}`, t: bas + q.bas + 0.3 })); plan.push({ ...d, bas, sure: S.sure }); bas += S.sure; }); const toplam = bas + son; if (ses) konus.push({ k: 'guvenlik-0', t: bas + 0.8 }); const N = Math.round(toplam * FPS); let acik = null;
  for (let i = 0; i < N; i++) { const t = i / FPS; const p = plan.find((q) => t >= q.bas && t < q.bas + q.sure);
    if (p) { if (acik !== p) { ac(p.id, ses?.[p.id]); acik = p; } ciz(aktif, t - p.bas, { ust: `MODÜL ${m.no}  ·  ${p.id}`, ad: p.ad, ilerleme: (s) => (p.bas + s) / toplam }); }
    else if (t < giris) { kart(`DENGE AKADEMİ  ·  MODÜL ${m.no}`, m.ad, m.alt, t, giris); if (ses) { c.globalAlpha = 0.8 * yum(t / 0.5) * yum((giris - t) / 0.4); c.textAlign = 'left'; c.font = `500 20px ${F}`; c.fillStyle = '#c9d8f5'; c.fillText('Seslendirme yapay zekâ ile üretilmiştir.', 90, 660); c.globalAlpha = 1; } } else kart('GÜVENLİK', 'Uygulamadan önce', m.guvenlik, t - (toplam - son), son + 1);
    await fetch(`/kare?m=${m.no}`, { method: 'POST', body: await jpeg() }); }
  return { toplam, konus, plan: plan.map((p) => ({ id: p.id, bas: p.bas, son: p.bas + p.sure })) };
};
window.durgun = (id, oran, ad, ust) => { const S = ac(id); const t = S.sure * oran; for (let i = 0; i <= 20; i++) S.kos.forEach((f) => f((t * i) / 20, (oran * i) / 20)); ciz(S, t, { ust, ad }); return tuval.toDataURL('image/jpeg', 0.92).split(',')[1]; };
window.hazir = true;

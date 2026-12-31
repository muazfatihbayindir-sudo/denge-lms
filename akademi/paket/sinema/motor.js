// Sinema motoru: her kare yalnız t'ye (saniye) bağlıdır. 3B dünya dunya3b.js (B) çizer; yazı ve sinyal üstüne gelir. Yöntem: Cinetic Studio (MIT), github.com/Leonxlnx/cinetic
const W = 1920, H = 1080, TAU = Math.PI * 2;
const R = { ak: '#ffffff', soluk: '#c3cfdf', f1: '#ffa336', f2: '#3fd6ea', kir: '#ff6a5c', iyi: '#4be39a', koyu: 'rgba(8,17,32,.74)' };
let c;
const sik = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const cik = (x) => 1 - (1 - x) ** 4; const yum = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const at = (t, s, d = 0.7, e = cik) => e(sik((t - s) / d));
const ara = (t, a, b, d = 0.45) => Math.min(at(t, a, d), 1 - at(t, b - d, d));
const kar = (a, b, p) => (Array.isArray(a) ? a.map((x, i) => kar(x, b[i], p)) : a + (b - a) * p);
const anah = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return kar(k[i - 1][1], k[i][1], yum((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k.at(-1)[1]; };
const al = (a, f) => { if (a <= 0.003) return; c.save(); c.globalAlpha *= sik(a); f(); c.restore(); };
const yaz = (s, x, y, b, { r = R.ak, w = 520, h = 'center' } = {}) => { c.font = `${w} ${b}px Archivo`; c.textAlign = h; c.textBaseline = 'alphabetic'; c.fillStyle = r; c.fillText(s, x, y); return c.measureText(s).width; };
const kut = (x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
const dai = (x, y, r, f, s, k = 3) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = k; c.stroke(); } };
const ciz = (p, r, k = 4) => { if (p.length < 2) return; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = r; c.lineWidth = k; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
// Işıklı çizgi: hale, renk, ince parlak öz
const isik = (p, r, k = 6) => { al(0.22, () => ciz(p, r, k * 3.4)); al(0.35, () => ciz(p, '#06101f', k * 1.7)); ciz(p, r, k); al(0.55, () => ciz(p, '#fff', k * 0.3)); };
const perde = (y1, y2, a) => { const g = c.createLinearGradient(0, y1, 0, y2); g.addColorStop(0, `rgba(6,14,28,${a})`); g.addColorStop(1, 'rgba(6,14,28,0)'); c.fillStyle = g; c.fillRect(0, Math.min(y1, y2), W, Math.abs(y2 - y1)); };
// Tek okuma yeri: ekranın üst ortası
const ust = (t, l) => l.forEach(([a, b, s, r]) => s && al(ara(t, a, b, 0.4), () => { perde(0, 300, 0.74); yaz(s, 960, 134 + 14 * (1 - at(t, a, 0.7)), 62, { r: r || R.ak, w: 560 }); }));
const hap = (s, x, y, { r = R.ak, b = 34, a = 1, w = 580, dal } = {}) => al(a, () => { c.font = `${w} ${b}px Archivo`; const g = c.measureText(s).width + b * 1.1; x = sik(x, g / 2 + 30, W - g / 2 - 30); if (dal) { ciz([[x, y], dal], 'rgba(255,255,255,.75)', 3); dai(...dal, 6, '#fff'); } kut(x - g / 2, y - b * 0.86, g, b * 1.72, b * 0.5, R.koyu); yaz(s, x, y + b * 0.35, b, { r, w }); });
const pano = (x, y, w, h, a = 1) => al(a, () => kut(x, y, w, h, 26, 'rgba(8,17,32,.66)'));
const carpi = (x, y, b, r, p) => { if (p <= 0) return; const q = sik(p * 2), w = sik(p * 2 - 1); const g = (n) => { al(0.5, () => ciz(n, '#06101f', 18)); ciz(n, r, 10); }; g([[x - b, y - b], [x - b + 2 * b * q, y - b + 2 * b * q]]); if (w) g([[x + b, y - b], [x + b - 2 * b * w, y - b + 2 * b * w]]); };
const tik = (x, y, b, r, p) => { if (p <= 0) return; const q = sik(p * 3), w = sik(p * 1.5 - 0.5); const n = [[x - b, y], [x - b + 0.7 * b * q, y + 0.7 * b * q]]; if (w) n.push([x - 0.3 * b + 1.4 * b * w, y + 0.7 * b - 1.5 * b * w]); ciz(n, r, 10); };
const konusma = (x1, x2, y, t, r, { g = 34, a = 1, p = 1, k = 6 } = {}) => { const n = []; for (let x = x1; x <= kar(x1, x2, p); x += 4) { const u = x / 60 - t * 5; n.push([x, y + Math.sin(u * 3.1) * g * (0.35 + 0.65 * Math.abs(Math.sin(u * 0.43))) * sik((x - x1) / 40) * sik((x2 - x) / 40)]); } al(a, () => isik(n, r, k)); };

// ---- 3B ----
const V = (a) => B.T(...a);
// kamera anahtarları: [saniye, [yer, hedef, açı]]; aynı saniyede iki anahtar kesmedir
const kam = (t, k) => { const [p, h, f] = anah(t, k.map(([s, [p, h, f = 38]]) => [s, [p, h, f]])); return { pos: V(p), hed: V(h), fov: f }; };
// İki nokta arasında ilerleyen dalga; tepeye çarparsa orada biter. 1: ulaştı, 0: engellendi ya da yolda
function dalga(A, C, r, t, { bas = -9, sur = 0.9, a = 1, boy = 8, gen = 1.25, k = 5, isaret = 1 } = {}) {
  if (a <= 0 || t < bas) return 0; const e = B.engel(A, C), Z = e || C, L = A.distanceTo(Z), T = A.distanceTo(C), son = Math.min(L, T * sik((t - bas) / sur)); let n = []; const par = [n];
  for (let d = 0; d <= son; d += 0.45) { const z = sik(d / 7) * (son < L ? 1 : sik((L - d) / 5)), q = A.clone().lerp(Z, d / L); q.y += Math.sin((d / boy - t * 1.7) * TAU) * gen * z; if (B.gorunur(q)) n.push(B.px(q)); else if (n.length) par.push(n = []); }
  al(a, () => { par.forEach((x) => isik(x, r, k)); if (e && son >= L && isaret && B.gorunur(e.clone().add(V([0, 0.8, 0])))) { const [x, y] = B.px(e); for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i / 2) % 1; al((1 - u) ** 1.4, () => dai(x, y, 10 + u * 46, null, R.kir, 5)); } dai(x, y, 9, R.kir); } });
  return e ? 0 : +(son >= L);
}
const etiket = (s, P, { dy = 64, ...o } = {}) => { const [x, y] = B.px(P); hap(s, x, y - dy, { ...o, dal: [x, y - 6] }); };

// ---- altyazı: satır 1 satırlık parçalara bölünür, söz süresine oranla ilerler ----
let ALT = [];
function altKur(plan) {
  c.font = '500 40px Archivo'; ALT = [];
  plan.sahneler.forEach((s) => s.satir.forEach((x, i) => {
    const son = Math.min(x.son ?? s.son, s.satir[i + 1]?.t ?? s.son); const soz = x.m.split(' '); const par = [];
    const bol = (m) => { if (c.measureText(m.join(' ')).width <= 1240) return par.push(m.join(' ')); let en = 1e9, k = 1; const top = m.join(' ').length; for (let j = 1; j < m.length; j++) { const u = m.slice(0, j).join(' ').length; const pu = Math.abs(u - top / 2) - (/[.!?]$/.test(m[j - 1]) ? 40 : /[,:;]$/.test(m[j - 1]) ? 22 : 0); if (pu < en) { en = pu; k = j; } } bol(m.slice(0, k)); bol(m.slice(k)); };
    bol(soz); const top = par.reduce((a, p) => a + p.length + 6, 0); let t = x.t; par.forEach((p) => { const d = (son - x.t) * (p.length + 6) / top; ALT.push([t, t + d, p, s.kim?.[i]]); t += d; });
  }));
}
const altyazi = (t) => { const x = ALT.find((a) => t >= a[0] - 0.05 && t < a[1] - 0.05); if (x) { perde(1080, 850, 0.86); yaz((x[3] ? x[3] + ': ' : '') + x[2], 960, 1010, 40, { w: 520 }); } };

// Sahne geçişi: yumuşak karışım
let SAHNE = [], PLAN; const yedek = document.createElement('canvas'); yedek.width = W; yedek.height = H;
window.kur = async (cv, plan) => { c = cv.getContext('2d'); PLAN = plan; await document.fonts.load('500 40px Archivo', 'ığşİ aA'); await document.fonts.ready; altKur(plan); };
window.kare = (t) => {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; let i = SAHNE.findIndex((s) => t < s.son); if (i < 0) i = SAHNE.length - 1; const s = SAHNE[i], p = i ? (t - SAHNE[i - 1].son) / 0.6 : 1;
  if (p < 1) { SAHNE[i - 1].ciz(t); const ana = c; c = yedek.getContext('2d'); s.ciz(t); c = ana; al(yum(sik(p)), () => c.drawImage(yedek, 0, 0)); } else s.ciz(t);
  altyazi(t);
};

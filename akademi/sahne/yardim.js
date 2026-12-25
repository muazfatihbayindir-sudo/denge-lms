import { T, R, mat, metal, parlak, grup, yer, kutu, sil, top, kablo, akan, blok, v, pcb, ic, qfp, elko, mlcc, smdR, to220, ok, toroid } from './parca.js';
export const PI = Math.PI, sin = Math.sin, cos = Math.cos, exp = Math.exp;
export const C = { m: '#6ea4ff', t: '#4fe0d8', s: '#ffc95a', k: '#ff7d6a', y: '#64e39a', p: '#c3a0ff', g: '#93a4c4' };
export const sinir = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const yum = (x) => { x = sinir(x); return x * x * (3 - 2 * x); };
// Sıralı blok zinciri: enerji ya da sinyal soldan sağa akar, sıradaki blok parlar.
export function zincir(S, adlar, o = {}) {
  const n = adlar.length; const w = o.w || 1.45; const ara = o.ara || w + 0.55; const y = o.y || 0; const z = o.z || 0; const renk = o.renk || [R.mavi, R.turkuaz, R.yesil, R.sari, R.turuncu, R.mor, R.kirmizi]; const x0 = (-(n - 1) * ara) / 2 + (o.x || 0);
  const b = adlar.map((a, i) => S.ekle(yer(blok(a, Array.isArray(renk) ? renk[i % renk.length] : renk, w, o.h || 0.9), x0 + i * ara, y, z)));
  const k = S.ekle(kablo([[x0 - w, y, z - 0.1], [x0 + (n - 1) * ara + w, y, z - 0.1]], metal(0x7d8aa3), 0.05)); const a = S.ekle(akan(k.egri, n * 3, o.isik || R.sari, 0.085));
  S.on((t) => { const h = o.hiz ?? 0.07; a.kos(t * h * (o.ters ? -1 : 1)); const s = Math.floor((t / (o.adim || 1.6)) % n); b.forEach((q, i) => { q.yuz.emissiveIntensity = i === s ? 1.15 : 0.42; q.scale.setScalar(1 + (i === s ? 0.06 : 0)); }); }); return b;
}
// Örnek kart: bölgeleri olan küçük elektronik kart.
export function ornekKart(w = 6, d = 3.6) {
  const p = pcb(w, d); p.yol([[-2.6, 1], [-1.6, 1], [-1.6, 0.2], [-0.2, 0.2]], 0.12); p.yol([[-0.2, 0.2], [0.9, 0.2], [0.9, -0.6], [2.2, -0.6]], 0.08); p.yol([[-2.4, -1.1], [0.6, -1.1], [1.2, -0.5]], 0.06); p.yol([[0.4, 1.1], [1.6, 1.1], [2.5, 0.5]], 0.05);
  const e = {}; e.kon = p.koy(kutu(0.5, 0.5, 1, mat(0x2f8f5b)), -2.65, 0.9, 0.3); e.sig = p.koy(kutu(0.6, 0.18, 0.22, mat(0xe9e4d4)), -1.95, 1, 0.15); e.mov = p.koy(sil(0.22, 0.14, mat(R.mavi)), -1.9, 0.35, 0.25); e.mov.rotation.x = PI / 2;
  e.bob = p.koy(kutu(0.75, 0.42, 0.75, mat(0x30363f)), -1.15, -0.3, 0.27); e.c1 = p.koy(elko(0.24, 0.6), -0.45, 0.95, 0.4); e.c2 = p.koy(elko(0.24, 0.6), 0.1, 0.95, 0.4); e.reg = p.koy(ic(8, 0.6, 0.45, 0.14), -0.35, 0.05, 0.16); e.mcu = p.koy(qfp(8, 0.95), 1.05, 0.1, 0.18); e.xtal = p.koy(kutu(0.4, 0.14, 0.2, metal()), 1.05, 0.98, 0.14); e.q = p.koy(to220(), -1.9, -1.1, 0.5); e.q.scale.setScalar(0.5); e.op = p.koy(ic(8, 0.6, 0.45, 0.14), 2.1, -0.6, 0.16); e.io = p.koy(kutu(0.5, 0.4, 1.2, mat(0x22314e)), 2.65, 0.5, 0.26);
  for (let i = 0; i < 7; i++) p.koy(i % 2 ? smdR(0.5) : mlcc(0.45), -0.7 + i * 0.36, -1.35, 0.12); for (let i = 0; i < 4; i++) p.koy(mlcc(0.4), 1.9 + (i % 2) * 0.35, 0.9 + Math.floor(i / 2) * 0.3, 0.12);
  p.e = e; return p;
}
export const kartYat = (p, e = 0.55) => { p.rotation.x = e; return p; };
// Parça üstünde gezinen vurgu halkası; altyazı adımına bağlı.
export function vurgu(S, kart, sira, renk = R.sari) { const h = new T.Mesh(new T.TorusGeometry(0.5, 0.035, 10, 50), parlak(renk, 1.8)); h.rotation.x = PI / 2; kart.add(h); const p = v(0, 0, 0); S.on((t) => { const o = sira[Math.min(S.a, sira.length - 1)]; h.visible = !!o; if (o) { p.set(o.position.x, 0.12, o.position.z); if (t < 0.05) h.position.copy(p); h.position.lerp(p, 0.12); h.scale.setScalar(1 + 0.08 * sin(t * 5)); } }); return h; }
// Dalga şeridi (3B): f(x,t)
export function serit(S, f, o = {}) { const n = o.n || 70; const L = o.L || 6; const m = parlak(o.renk || R.turkuaz, 0.9); const g = grup(); for (let i = 0; i < n; i++) g.add(new T.Mesh(new T.SphereGeometry(o.r || 0.055, 10, 8), m)); S.ekle(yer(g, ...(o.yer || [0, 0, 0]))); S.on((t) => g.children.forEach((c, i) => { const x = i / (n - 1); const q = f(x, t); c.position.set((x - 0.5) * L, Array.isArray(q) ? q[0] : q, Array.isArray(q) ? q[1] : 0); })); return g; }
// Elektriksel devre çerçevesi: kapalı yol + akım
export function devre(S, w = 4, h = 2.4, o = {}) { const p = [[-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2]].map(([a, b]) => [a, b, 0]); const k = S.ekle(kablo(p, metal(R.bakir), 0.045, true, 0.001)); const a = S.ekle(akan(k.egri, o.n || 22, o.renk || R.sari, 0.075)); a.k = k; return a; }
export const pil = () => { const g = grup(yer(sil(0.3, 0.9, mat(0x20262f)), 0, -0.12), yer(sil(0.3, 0.3, mat(R.turuncu)), 0, 0.48), yer(sil(0.1, 0.12, metal()), 0, 0.68)); return g; };
export { ok };

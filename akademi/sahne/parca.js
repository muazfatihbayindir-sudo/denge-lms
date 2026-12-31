// Koddan üretilen 3B parça kitaplığı. Ölçüler sahne birimidir, gerçek ölçek değildir.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T };
export const R = { mavi: 0x4f8dff, turkuaz: 0x3fd0c9, sari: 0xffc24a, kirmizi: 0xff6b57, yesil: 0x54d98c, mor: 0xb48cff, gri: 0x8b97ab, bakir: 0xd9874a, celik: 0xb9c2d0, siyah: 0x1c212b, beyaz: 0xf2f5fa, pcb: 0x11663f, turuncu: 0xff944d };
const matOn = new Map(); let _t; // ince yüzey taneciği: plastik ve metal düz boya gibi durmasın
const tane = () => { if (_t) return _t; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); let s = 5; for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; const g = 118 + (s % 40); d.data.set([g, g, g, 255], i * 4); } x.putImageData(d, 0, 0); _t = new T.CanvasTexture(c); _t.wrapS = _t.wrapT = T.RepeatWrapping; _t.repeat.set(3, 3); return _t; };
export function mat(c, o = {}) {
  const k = c + JSON.stringify(o); if (matOn.has(k)) return matOn.get(k);
  const m = new T.MeshPhysicalMaterial({ color: c, roughness: 0.5, metalness: 0.02, bumpMap: tane(), bumpScale: 0.6, clearcoat: o.metalness > 0.6 ? 0 : 0.18, clearcoatRoughness: 0.5, ...o }); matOn.set(k, m); return m;
}
export const metal = (c = R.celik) => mat(c, { metalness: 0.85, roughness: 0.28 });
export const parlak = (c, g = 1.4) => new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(0.45), emissive: c, emissiveIntensity: Math.min(1, 0.45 + g * 0.3) });
export const cam = (c, o = 0.25) => new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.15, side: T.DoubleSide, depthWrite: false });
export const grup = (...c) => { const g = new T.Group(); c.forEach((x) => x && g.add(x)); return g; };
export const yer = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const golge = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export const kutu = (w, h, d, m, r = 0.04) => golge(new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m));
export const sil = (r, h, m, r2 = r) => golge(new T.Mesh(new T.CylinderGeometry(r2, r, h, 40), m));
export const top = (r, m) => golge(new T.Mesh(new T.SphereGeometry(r, 28, 20), m));
export const halka = (r, t, m, a = Math.PI * 2) => golge(new T.Mesh(new T.TorusGeometry(r, t, 16, 64, a), m));
export const v = (x, y, z = 0) => new T.Vector3(x, y, z);
export const egri = (p, kapali = false, g = 0.15) => new T.CatmullRomCurve3(p.map((a) => (Array.isArray(a) ? v(...a) : a)), kapali, 'catmullrom', g);
export const kablo = (p, m = metal(R.bakir), r = 0.05, kapali = false, g = 0.02) => { const e = egri(p, kapali, g); const k = golge(new T.Mesh(new T.TubeGeometry(e, 160, r, 10, kapali), m)); k.egri = e; return k; };
export const sarmal = (r, h, n, m = metal(R.bakir), t = 0.05) => {
  const p = []; for (let i = 0; i <= n * 20; i++) { const a = (i / 20) * Math.PI * 2; p.push(v(Math.cos(a) * r, -h / 2 + (h * i) / (n * 20), Math.sin(a) * r)); }
  return golge(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), n * 24, t, 8), m));
};
// Yol boyunca akan tanecikler: f(ilerleme) her karede çağrılır.
export function akan(e, n, renk, r = 0.07) {
  const g = grup(); const m = parlak(renk);
  for (let i = 0; i < n; i++) g.add(new T.Mesh(new T.SphereGeometry(r, 12, 10), m));
  g.kos = (s, yonlu = true) => g.children.forEach((c, i) => { let u = (i / n + s) % 1; if (u < 0) u += 1; c.position.copy(e.getPointAt(u)); });
  g.kos(0); return g;
}
export function ok(a, b, renk = R.sari, r = 0.045) {
  const A = Array.isArray(a) ? v(...a) : a; const B = Array.isArray(b) ? v(...b) : b; const d = B.clone().sub(A); const L = d.length();
  const g = grup(yer(sil(r, Math.max(0.01, L - r * 5), mat(renk, { emissive: renk, emissiveIntensity: 0.5 })), 0, (L - r * 5) / 2), yer(new T.Mesh(new T.ConeGeometry(r * 2.8, r * 5, 20), mat(renk, { emissive: renk, emissiveIntensity: 0.5 })), 0, L - r * 2.5));
  g.position.copy(A); g.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); return g;
}
// ---- elemanlar ----
export function direnc(bant = [0x7a4a22, 0x111111, 0xd13b2e, 0xd8b04a], u = 2) {
  const g = grup(); const b = sil(0.26, u * 0.5, mat(0xd9c39a)); b.rotation.z = Math.PI / 2; g.add(b);
  [-1, 1].forEach((s) => g.add(yer(top(0.3, mat(0xd9c39a)), s * u * 0.25), donuk(sil(0.035, u * 0.45, metal()), s * u * 0.55)));
  bant.forEach((c, i) => { const h = sil(0.272, 0.07, mat(c)); h.rotation.z = Math.PI / 2; h.position.x = -u * 0.17 + i * u * 0.115; g.add(h); });
  return g;
}
const donuk = (o, x) => { o.rotation.z = Math.PI / 2; o.position.x = x; return o; };
export function elko(r = 0.45, h = 1.2, c = 0x23407c) {
  const g = grup(sil(r, h, mat(c, { roughness: 0.35 })), yer(sil(r * 0.93, 0.04, metal()), 0, h / 2 + 0.02), kutuYay(r, h));
  [-0.4, 0.4].forEach((x) => g.add(yer(sil(0.03, 0.5, metal()), x * r, -h / 2 - 0.25))); return g;
}
const kutuYay = (r, h) => { const m = new T.Mesh(new T.CylinderGeometry(r * 1.005, r * 1.005, h * 0.98, 16, 1, true, 0, 0.7), mat(0xd5dbe8)); return m; };
export const mlcc = (s = 1) => grup(kutu(0.5 * s, 0.3 * s, 0.3 * s, mat(0xb98d5a)), yer(kutu(0.14 * s, 0.32 * s, 0.32 * s, metal()), -0.27 * s), yer(kutu(0.14 * s, 0.32 * s, 0.32 * s, metal()), 0.27 * s));
export const smdR = (s = 1) => grup(kutu(0.5 * s, 0.14 * s, 0.3 * s, mat(0x15181f)), yer(kutu(0.1 * s, 0.15 * s, 0.31 * s, metal()), -0.24 * s), yer(kutu(0.1 * s, 0.15 * s, 0.31 * s, metal()), 0.24 * s));
export function ic(n = 8, w = 1.2, d = 1, h = 0.28) {
  const g = grup(kutu(w, h, d, mat(0x181c24, { roughness: 0.6 })), yer(sil(0.06, 0.01, mat(0x8a93a5)), -w / 2 + 0.16, h / 2, d / 2 - 0.16));
  for (let i = 0; i < n / 2; i++) [-1, 1].forEach((s) => { const x = -w / 2 + (w * (i + 0.5)) / (n / 2); g.add(yer(kutu(0.09, 0.05, 0.22, metal(), 0.01), x, -h * 0.2, s * (d / 2 + 0.09)), yer(kutu(0.09, 0.05, 0.14, metal(), 0.01), x, -h / 2, s * (d / 2 + 0.24))); });
  return g;
}
export function qfp(n = 10, w = 1.6) {
  const g = grup(kutu(w, 0.2, w, mat(0x181c24, { roughness: 0.6 })), yer(sil(0.07, 0.01, mat(0x8a93a5)), -w / 2 + 0.2, 0.1, w / 2 - 0.2));
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const p = kutu(0.06, 0.04, 0.24, metal(), 0.01); const a = (k * Math.PI) / 2; const x = -w / 2 + (w * (i + 0.5)) / n; const q = v(x, -0.08, w / 2 + 0.1).applyAxisAngle(v(0, 1, 0), a); p.position.copy(q); p.rotation.y = a; g.add(p); }
  return g;
}
export function to220(c = 0x181c24) {
  const g = grup(kutu(1, 0.95, 0.35, mat(c, { roughness: 0.6 })), yer(kutu(1, 0.6, 0.1, metal(), 0.02), 0, 0.72, -0.12), yer(donukX(sil(0.14, 0.12, mat(0x0b0e14))), 0, 0.78, -0.12));
  [-0.32, 0, 0.32].forEach((x) => g.add(yer(kutu(0.09, 1, 0.06, metal(), 0.01), x, -0.95, 0))); return g;
}
const donukX = (o) => { o.rotation.x = Math.PI / 2; return o; };
export function diyot(u = 1.2, c = 0x181c24, b = 0xd5dbe8) { const g = grup(); const s = sil(0.24, u * 0.6, mat(c)); s.rotation.z = Math.PI / 2; const h = sil(0.247, 0.1, mat(b)); h.rotation.z = Math.PI / 2; h.position.x = u * 0.2; g.add(s, h, donuk(sil(0.035, 0.9, metal()), u * 0.3 + 0.4), donuk(sil(0.035, 0.9, metal()), -u * 0.3 - 0.4)); return g; }
export function led(c = R.kirmizi) { const m = new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.75, emissive: c, emissiveIntensity: 0.1 }); const g = grup(sil(0.3, 0.5, m), yer(top(0.3, m), 0, 0.25), yer(sil(0.36, 0.08, m), 0, -0.25), yer(sil(0.03, 0.9, metal()), -0.12, -0.7), yer(sil(0.03, 0.7, metal()), 0.12, -0.6)); g.isik = m; return g; }
// Kart yüzeyi: lehim maskesi altında ince yollar, geçiş delikleri, serigrafi
function yuzey(w, d) {
  const K = 170, W = Math.round(w * K), H = Math.round(d * K), p = pilot(W, H), x = p.x; let q = 11; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; x.fillStyle = '#0f5a38'; x.fillRect(0, 0, W, H); x.lineCap = 'round';
  for (let i = 0; i < 46; i++) { let a = Math.round(r() * W / 12) * 12, b = Math.round(r() * H / 12) * 12; x.strokeStyle = r() > 0.3 ? '#1a7a4c' : '#0b4a2d'; x.lineWidth = r() > 0.8 ? 7 : 2.5; const n = 1 + Math.floor(r() * 4); for (let j = 0; j < n; j++) { x.beginPath(); x.moveTo(a, b + j * 8); const u = 40 + r() * 150, k = (r() > 0.5 ? 1 : -1) * (15 + r() * 40); x.lineTo(a + u, b + j * 8); x.lineTo(a + u + Math.abs(k), b + j * 8 + k); x.lineTo(a + u + Math.abs(k) + 60, b + j * 8 + k); x.stroke(); } }
  for (let i = 0; i < 90; i++) { const a = r() * W, b = r() * H; x.fillStyle = '#c9a553'; x.beginPath(); x.arc(a, b, 3.6, 0, 7); x.fill(); x.fillStyle = '#12251b'; x.beginPath(); x.arc(a, b, 1.7, 0, 7); x.fill(); }
  x.strokeStyle = x.fillStyle = 'rgba(238,242,236,.82)'; x.lineWidth = 2; x.font = '600 13px Menlo,monospace'; for (let i = 0; i < 26; i++) { const a = 30 + r() * (W - 90), b = 26 + r() * (H - 50); x.strokeRect(a, b, 26, 13); x.fillText('RCUDQL'[Math.floor(r() * 6)] + (1 + Math.floor(r() * 48)), a, b - 4); } x.strokeRect(5, 5, W - 10, H - 10);
  p.t.anisotropy = 8; p.t.needsUpdate = true; const m = new T.Mesh(new T.PlaneGeometry(w * 0.992, d * 0.992), new T.MeshPhysicalMaterial({ map: p.t, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.4 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.0607; m.receiveShadow = true; return m;
}
export function pcb(w = 5, d = 3.2, c = R.pcb) {
  const g = grup(kutu(w, 0.12, d, mat(c, { roughness: 0.6 }), 0.03)); if (c === R.pcb) g.add(yuzey(w, d));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(yer(sil(0.11, 0.13, metal(0xd8b04a)), a * (w / 2 - 0.22), 0, b * (d / 2 - 0.22))));
  g.yol = (p, k = 0.05, r = 0xd8a24a) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = kutu(L + k, 0.015, k, metal(r), 0.004); m.position.set((a[0] + b[0]) / 2, 0.066, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); } return g; };
  g.koy = (o, x, z, y = 0.2, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; g.add(o); return o; };
  return g;
}
export function toroid(n = 22, r = 0.7, c = 0x3b4252, s = R.bakir, yay = Math.PI * 2, bas = 0) { const g = grup(halka(r, 0.24, mat(c))); for (let i = 0; i < n; i++) { const a = bas + (yay * i) / n; const h = halka(0.29, 0.035, metal(s)); h.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); h.rotation.set(Math.PI / 2, a, 0, 'ZYX'); h.rotation.set(0, 0, 0); h.lookAt(h.position.clone().add(v(-Math.sin(a), Math.cos(a), 0))); g.add(h); } return g; }
export function trafo(np = 10, ns = 5) {
  const n = mat(0x5a6579, { metalness: 0.5 }); const g = grup(yer(kutu(3.2, 0.45, 0.7, n), 0, 1.2), yer(kutu(3.2, 0.45, 0.7, n), 0, -1.2), yer(kutu(0.45, 2.85, 0.7, n), -1.38), yer(kutu(0.45, 2.85, 0.7, n), 1.38));
  g.p = yer(sarmal(0.55, 1.6, np, metal(R.bakir), 0.055), -1.38); g.s = yer(sarmal(0.55, 1.6, ns, metal(0x7fb2ff), 0.07), 1.38); g.add(g.p, g.s);
  g.aki = egri([[-1.38, -1.2, 0.4], [-1.38, 1.2, 0.4], [1.38, 1.2, 0.4], [1.38, -1.2, 0.4]], true, 0.01); return g;
}
export function motor(kes = true) {
  const g = grup(); const st = grup(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const d = kutu(0.5, 0.28, 1.5, mat(0x4b566b, { metalness: 0.5 })); d.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); d.rotation.z = a; const s = kutu(0.3, 0.42, 1.8, new T.MeshStandardMaterial({ color: [R.kirmizi, R.sari, R.mavi][i % 3], emissive: [R.kirmizi, R.sari, R.mavi][i % 3], emissiveIntensity: 0, roughness: 0.4 })); s.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0); s.rotation.z = a; s.faz = i % 3; s.aci = a; st.add(d, s); }
  const dis = new T.Mesh(new T.CylinderGeometry(1.68, 1.68, 1.6, 60, 1, true), mat(0x2f5fae, { side: T.DoubleSide, metalness: 0.4 })); dis.rotation.x = Math.PI / 2; st.add(dis);
  const ro = grup(); const c = sil(0.8, 1.6, mat(0x78849a, { metalness: 0.6 })); c.rotation.x = Math.PI / 2; ro.add(c); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const b = sil(0.07, 1.75, metal(R.bakir)); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0); ro.add(b); }
  [-0.88, 0.88].forEach((z) => ro.add(yer(halka(0.8, 0.08, metal(R.bakir)), 0, 0, z))); const m = sil(0.17, 3.4, metal()); m.rotation.x = Math.PI / 2; m.position.z = 0.6; ro.add(m, yer(kutu(0.1, 0.3, 0.3, mat(R.kirmizi)), 0, 0.2, 2.1));
  g.stator = st; g.rotor = ro; g.add(st, ro);
  g.enerji = (faz) => st.children.forEach((s) => { if (s.faz !== undefined) s.material.emissiveIntensity = Math.max(0, Math.sin(faz - (s.faz * 2 * Math.PI) / 3)) * 1.1; }); return g;
}
export function pilot(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return { c, x: c.getContext('2d'), t }; }
export function dmm(yaz = () => '0.00', renk = 0xe0a92e) {
  const p = pilot(256, 128); const g = grup(kutu(1.3, 2.3, 0.4, mat(renk)), yer(kutu(1.12, 2.1, 0.42, mat(0x23272f)), 0, 0, 0.01)); const e = new T.Mesh(new T.PlaneGeometry(0.98, 0.5), new T.MeshBasicMaterial({ map: p.t })); e.position.set(0, 0.68, 0.225); g.add(e);
  const d = sil(0.33, 0.12, mat(0x3a4150)); d.rotation.x = Math.PI / 2; d.position.set(0, -0.12, 0.26); g.add(d, yer(kutu(0.05, 0.28, 0.05, mat(R.beyaz)), 0, 0, 0.33));
  [[-0.3, R.siyah], [0.3, R.kirmizi]].forEach(([x, c]) => { const j = sil(0.1, 0.1, mat(c)); j.rotation.x = Math.PI / 2; j.position.set(x, -0.82, 0.25); g.add(j); });
  g.uc = [v(-0.3, -0.82, 0.3), v(0.3, -0.82, 0.3)];
  g.guncel = (t, k) => { const x = p.x; x.fillStyle = '#b9c8a8'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1b2417'; x.font = '700 62px Menlo,monospace'; x.textAlign = 'right'; x.fillText(yaz(t, k), 244, 86); p.t.needsUpdate = true; }; g.guncel(0, 0); return g;
}
export function skop(ciz) {
  const p = pilot(512, 340); const g = grup(kutu(3.6, 2.2, 1, mat(0xd9dee8)), yer(kutu(2.4, 1.75, 0.06, mat(0x20262f)), -0.45, 0, 0.5)); const e = new T.Mesh(new T.PlaneGeometry(2.2, 1.5), new T.MeshBasicMaterial({ map: p.t })); e.position.set(-0.45, 0, 0.54); g.add(e);
  for (let i = 0; i < 6; i++) { const d = sil(0.12, 0.14, mat(0x6b7688)); d.rotation.x = Math.PI / 2; d.position.set(1.1 + (i % 2) * 0.4, 0.7 - Math.floor(i / 2) * 0.42, 0.55); g.add(d); } [1.05, 1.5].forEach((x, i) => { const b = sil(0.1, 0.2, metal()); b.rotation.x = Math.PI / 2; b.position.set(x, -0.75, 0.55); g.add(b); });
  g.guncel = (t, k) => { const x = p.x; x.fillStyle = '#04121a'; x.fillRect(0, 0, 512, 340); x.strokeStyle = '#16323f'; x.lineWidth = 1; for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(i * 51.2, 0); x.lineTo(i * 51.2, 340); x.stroke(); } for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 42.5); x.lineTo(512, i * 42.5); x.stroke(); }
    ciz(t, k).forEach(([f, c]) => { x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 512; i += 2) { const y = 170 - f(i / 512) * 130; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); }); p.t.needsUpdate = true; }; g.guncel(0, 0); return g;
}
export function blok(ad, c = R.mavi, w = 1.5, h = 0.8, d = 0.5) {
  // Eloksallı alüminyum modül kutusu: fırçalı koyu ön yüz, renkli şerit, köşelerde vida
  const p = pilot(512, Math.round((512 * h) / w)); const x = p.x; const H = p.c.height; const rk = '#' + new T.Color(c).getHexString(); x.fillStyle = '#23282f'; x.fillRect(0, 0, 512, H);
  let q = 7 + ad.length; for (let y = 0; y < H; y += 1.5) { q = (q * 16807) % 2147483647; x.fillStyle = `rgba(${q % 2 ? '255,255,255' : '0,0,0'},${0.02 + (q % 100) / 1800})`; x.fillRect(0, y, 512, 1.5); }
  x.fillStyle = rk; x.fillRect(0, 0, 512, Math.max(16, H * 0.09)); const ust = Math.max(16, H * 0.09); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const s = ad.split('\n'); let b = 84; const sig = () => { x.font = `700 ${b}px "Avenir Next",Helvetica,sans-serif`; return s.every((k) => x.measureText(k).width < 440) && b * 1.12 * s.length < H - ust - 26; }; while (!sig() && b > 20) b -= 2; s.forEach((k, i) => x.fillText(k, 256, (H + ust) / 2 + (i - (s.length - 1) / 2) * b * 1.12));
  p.t.needsUpdate = true; p.t.anisotropy = 8; const g = grup(kutu(w, h, d, metal(0x8d949d), 0.05)); const e = new T.Mesh(new T.PlaneGeometry(w * 0.95, h * 0.92), new T.MeshStandardMaterial({ map: p.t, emissiveMap: p.t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.55, metalness: 0.1 })); e.position.z = d / 2 + 0.006; e.receiveShadow = true; g.add(e);
  [-1, 1].forEach((i) => [-1, 1].forEach((j) => { const v1 = sil(0.035, 0.03, metal(0xc9ced6)); v1.rotation.x = Math.PI / 2; v1.position.set(i * (w / 2 - 0.09), j * (h / 2 - 0.09) - (j > 0 ? 0.07 : 0), d / 2 + 0.012); g.add(v1); })); g.yuz = e.material; return g;
}
export function dalgaHalka(n = 5, c = R.turkuaz) { const g = grup(); for (let i = 0; i < n; i++) g.add(new T.Mesh(new T.TorusGeometry(1, 0.018, 8, 80), new T.MeshBasicMaterial({ color: c, transparent: true }))); g.kos = (s, R0 = 3) => g.children.forEach((h, i) => { const u = (i / n + s) % 1; h.scale.setScalar(0.1 + u * R0); h.material.opacity = (1 - u) * 0.9; }); g.kos(0); return g; }
export function telsiz() { const g = grup(kutu(0.9, 1.9, 0.5, mat(0x20252f)), yer(kutu(0.66, 0.5, 0.02, parlak(0x2f7fd8, 0.7)), 0, 0.35, 0.26), yer(sil(0.07, 1.3, mat(0x12151b), 0.05), -0.28, 1.55), yer(sil(0.1, 0.2, mat(0x3a4150)), 0.25, 1.02), yer(kutu(0.1, 0.5, 0.2, mat(R.turuncu)), -0.48, 0.3)); for (let i = 0; i < 9; i++) g.add(yer(kutu(0.17, 0.12, 0.03, mat(0x59647a)), -0.22 + (i % 3) * 0.22, -0.15 - Math.floor(i / 3) * 0.19, 0.26)); return g; }
export function tarayici() {
  const g = grup(); const m = mat(0xcfd6e2, { metalness: 0.2 }); g.add(yer(kutu(2.4, 0.2, 2, m), 0, 1.25), yer(kutu(2.4, 0.7, 2, m), 0, -0.65), yer(kutu(2.4, 1.8, 0.14, m), 0, 0.3, -0.95)); const on = kutu(2.4, 1.8, 0.05, cam(0x9fc4ff, 0.16)); g.add(yer(on, 0, 0.3, 0.97));
  g.add(yer(kutu(6.4, 0.12, 1.3, mat(0x1b1f27)), 0, -0.26)); for (let i = 0; i < 13; i++) { const r = sil(0.08, 1.3, metal()); r.rotation.x = Math.PI / 2; r.position.set(-3.1 + i * 0.517, -0.36, 0); g.add(r); }
  [-1.2, 1.2].forEach((x) => { for (let i = 0; i < 9; i++) g.add(yer(kutu(0.03, 1.2, 0.15, mat(0x39414f)), x, 0.45, -0.72 + i * 0.18)); });
  g.bavul = grup(kutu(1, 0.65, 0.7, cam(0xffa64d, 0.45)), yer(kutu(0.3, 0.12, 0.3, metal()), 0.15, -0.1), yer(sil(0.12, 0.35, mat(R.yesil)), -0.25, -0.05)); g.add(g.bavul); g.bavul.position.y = 0.14; return g;
}
export function direk() { const m = metal(0x8f9bb0); const g = grup(); [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([a, b]) => g.add(kablo([[a, 0, b], [a * 0.15, 3, b * 0.15]], m, 0.035))); [0.6, 1.2, 1.8, 2.4].forEach((y) => { const s = 0.5 * (1 - (y / 3) * 0.85); g.add(kablo([[-s, y, -s], [s, y, -s], [s, y, s], [-s, y, s], [-s, y, -s]], m, 0.025)); }); [2.2, 2.7].forEach((y) => g.add(yer(kutu(2, 0.06, 0.1, m), 0, y))); return g; }

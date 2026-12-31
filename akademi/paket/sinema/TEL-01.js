// Telsiz haberleşmesinin temelleri (3B). Süreler cikti/paket/TEL-01/plan.json anlatımına göredir.
const KIM = { 0: ['Saha', 'Merkez', 'Saha'] };
// Telsiz sesleri: [saniye, tür, düzey]. ac: mandal ve cızırtı, kapa: yayın sonu, sus: röle durur.
const SES = [[6.05, 'ac', 1], [9.05, 'ac', 1], [12, 'ac', 1], [15.05, 'kapa', 1], [84.9, 'ac', 0.7], [125.05, 'sus', 1], [139.7, 'sus', 1], [147.5, 'ac', 0.7], [160, 'ac', 0.6], [181.6, 'ac', 1], [196, 'kapa', 1], [217.85, 'sus', 1], [231, 'ac', 0.7], [251.2, 'kapa', 0.8]];
const M = () => B.MER.ucu, RO = () => B.ROLE;
// Vadi kameraları: genis merkezi, tepeyi ve arkadaki aracı birlikte görür
const K = { genis: [[32, 62, 158], [-1, 18, -2], 39], genis2: [[22, 57, 152], [-2, 19, -2], 39], yakin: [[-42, 17, 112], [-46, 12, 34], 34], yakin2: [[-49, 16, 106], [-47, 12, 34], 34] };
const UZ = 0.735, YK = 0.315; // yol üstünde tepenin arkası ve merkeze yakın yer
const tasK = (d = 6.4, y = 0.9, x = 0) => ({ pos: V([x, y + 0.38, d]), hed: V([x, y, 0]), fov: 25 });
const kay = (t) => 26 * Math.sin(t / 17);

// 1 ---------------------------------------------------------------- açılış ve soru
const s1 = (t) => {
  const s = t < 9.3 ? anah(t, [[-3, 0.17], [6.2, UZ]]) : anah(t, [[11, 0.67], [14, 0.47], [16, 0.45], [17.6, UZ], [18.4, UZ], [20.6, 0.45]]);
  const yon = t < 9.3 || (t > 15.4 && t < 18) ? 1 : -1;
  const k = kam(t, [[-1, [[-46, 12, 112], [-34, 19, 0], 40]], [5.7, [[8, 16, 122], [6, 19, 0], 40]], [5.7, [[122, 27, 34], [44, 11, -22], 36]], [9.2, [[118, 26, 38], [44, 11, -22], 36]], [9.2, [[-112, 15, 92], [-34, 15, 6], 36]], [11.9, [[-108, 15, 90], [-34, 15, 6], 36]], [11.9, K.genis], [20.5, K.genis2], [22.8, [[24, 20, 92], [14, 8, 40], 26]]]);
  const S = B.vadi(c, k, { ar: { turuncu: [s, yon] } }).turuncu;
  if (t > 6.5 && t < 9.2) dalga(S, M(), R.f1, t, { bas: 6.6 }); if (t > 9.3 && t < 11.9) dalga(M(), S, R.f1, t, { bas: 9.45 });
  if (t > 12.2 && t < 15.2) dalga(S, M(), R.f1, t, { bas: 12.35 }); if (t > 15.4) dalga(M(), S, R.f1, t, { bas: 15.6, a: 1 - at(t, 20.8, 0.5) });
  if (t > 5.9 && t < 21) { if (t < 9.2 || t > 11.9) etiket('Saha', S, { a: 1 - at(t, 20.4, 0.4) }); if (t > 9.2) etiket('Merkez', M(), { a: 1 - at(t, 20.4, 0.4) }); }
  al(ara(t, -0.4, 5.6, 0.5), () => { perde(0, 420, 0.72); perde(1080, 880, 0.7); yaz('Telsiz haberleşmesinin temelleri', 960, 190, 92, { w: 600 }); yaz('Seslendirme yapay zekâ ile üretilmiştir.', 960, 1014, 30, { r: R.soluk }); });
  ust(t, [[16.4, 20.7, 'Cihaz aynı. Değişen yalnızca yer.']]);
};

// 2 ---------------------------------------------------------------- dalga: frekans değişir, hız değişmez
const V2 = 180, Y2 = 470, f2 = (t) => kar(0.3, 0.9, yum(sik((t - 34.5) / 1.4)));
const FAZ = (() => { const d = 0.01, a = [0]; for (let i = 1; i < 4000; i++) a.push(a[i - 1] + f2(10 + i * d) * d); return (t) => { const u = sik((t - 10) / d, 0, 3998); const k = Math.floor(u); return kar(a[k], a[k + 1], u - k); }; })();
const tepeD = (n, t) => { let lo = 0, hi = 2000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; FAZ(t - m / V2) > n + 0.25 ? (lo = m) : (hi = m); } return lo; };
function olcek(X, t, bas, son, s) { if (t < bas || t > son) return; const n = Math.floor(FAZ(bas) - 0.25), p = at(t, bas, 0.6) * (1 - at(t, son - 0.35, 0.35)), x1 = X + tepeD(n, t), x0 = X + tepeD(n - 1, t), o = (x0 + x1) / 2, y = Y2 - 150; al(p, () => { ciz([[kar(o, x1, p), y], [kar(o, x0, p), y]], '#fff', 5); [x0, x1].forEach((x) => ciz([[kar(o, x, p), y - 15], [kar(o, x, p), y + 15]], '#fff', 5)); hap(s, o, y - 52, { b: 46 }); }); }
const s2 = (t) => {
  const X = 200, g = 112 * at(t, 22.9, 1.4), uz = (1990 - X) * at(t, 22.9, 2.2, yum), n = []; for (let d = 0; d <= uz; d += 4) n.push([X + d, Y2 - 60 - Math.sin(FAZ(t - d / V2) * TAU) * g * sik(d / 90)]);
  B.tas(c, tasK(6.6, 0.98), [{ x: -2.0, don: 0.25, no: '2', lamba: 'ver', mandal: 1 }], { dx: kay(t), koyu: 0.42, ara: () => { c.save(); c.translate(0, 60); isik(n, R.f1, 9); c.restore(); } });
  ust(t, [[23.6, 30.1, 'Frekans: bir saniyedeki titreşim sayısı']]); al(ara(t, 30.4, 44.1), () => { perde(0, 300, 0.74); yaz(`${Math.round(150 * f2(t) / 0.3)} MHz`, 960, 140, 76, { w: 620, r: R.f1 }); });
  olcek(X, t, 31, 34.2, '2 metre'); olcek(X, t, 38.2, 43.9, 'yaklaşık 67 cm'); hap('Hız aynı, dalga kısa', 1120, 760, { b: 46, a: ara(t, 36, 44.1) });
};

// 3 ---------------------------------------------------------------- hesap ve anten
const s3 = (t) => {
  if (t < 47.7) { const S = B.vadi(c, kam(t, [[43.9, K.genis2], [48, [[14, 52, 146], [-3, 19, -2], 39]]]), { ar: { mavi: [0.44, 1] }, role: 1 }).mavi; for (let i = 0; i < 3; i++) dalga(M(), S, R.f1, t, { bas: 44.9 + i * 0.9, sur: 0.35, a: 1 - at(t, 45.35 + i * 0.9, 0.35) }); return ust(t, [[44.6, 47.9, 'Saniyede 300.000 km']]); }
  if (t < 52.3) { B.arka(c, kay(t), 0.5); pano(150, 170, 1620, 690, at(t, 47.8)); [['150', '= 2 metre', 600, 47.9, 390], ['450', '≈ 0,67 metre', 200, 50.2, 690]].forEach(([m, s, L, b, y]) => al(at(t, b), () => { yaz('300 ÷ ', 220, y, 84, { h: 'left' }); yaz(m, 480, y, 84, { h: 'left', r: R.f1, w: 620 }); al(at(t, b + 0.7), () => yaz(s, 650, y, 84, { h: 'left' })); const n = [], u = L * at(t, b + 0.9, 1, yum); for (let x = 0; x <= u; x += 3) n.push([1200 + 50 + x * 0.78, y - 28 - Math.sin((x / L) * TAU) * 70]); isik(n, R.f1, 9); })); return; }
  const de = at(t, 56.3, 1.3, yum), ko = at(t, 57.8, 0.8), y = Math.sin(de * Math.PI) * 0.35;
  B.tas(c, tasK(6.9, 1.06), [{ x: 0, don: -0.3, no: '2', lamba: 'ver', mandal: 1, antenDx: de > 0 ? [kar(-0.17, -1.55, de), kar(1.21, 0.08, de) + y, kar(-0.02, 0.1, de), 1.52 * de] : null, kotu: t > 56.6 ? kar([1.6, 1.7, 0.3], [-0.17, 1.21, -0.02], at(t, 56.7, 1.1, yum)) : null }], { dx: kay(t), koyu: 0.12 });
  const [ax, ay] = B.TL[0].nok(-0.17, ko > 0.5 ? 1.42 : 1.85, 0); for (let i = 0; i < 4; i++) { const u = (t * 0.4 + i / 4) % 1; al((1 - at(t, 57, 0.3) * (1 - ko)) * (1 - u) ** 1.5 * (1 - at(t, 56.3, 0.4) + ko), () => dai(ax, ay, 14 + u * kar(760, 190, ko), null, ko > 0.5 ? R.kir : R.f1, 6)); }
  if (de > 0.95) { const [x, yy] = B.TL[0].nok(-1.7, 0.1, 0.2); hap('Doğru anten', x, yy + 70, { a: at(t, 57.7) }); hap('Yanlış anten', 1360, 330, { a: at(t, 58.2), r: R.kir, dal: B.TL[0].nok(-0.14, 1.42, 0.02) }); }
  ust(t, [[53, 57, 'Anten, dalga boyuna göre seçilir'], [57.4, 62.4, 'Yanlış anten: kısa menzil, riskli telsiz', R.kir]]);
};

// 4 ---------------------------------------------------------------- kanal, bir ayar paketi
const paket = (x, y, l, t, b, k = 1, a = 1) => { pano(x - 36, y - 74, 400, 326, a * at(t, b)); l.forEach(([ad, d, r, vur], i) => al(a * at(t, b + i * k), () => { const yy = y + i * 100, o = 50 * (1 - at(t, b + i * k)); yaz(ad, x - o, yy, 42, { h: 'left', r: R.soluk }); yaz(d, x + 195 - o, yy, 60, { h: 'left', r, w: 640 }); if (vur) al(vur, () => ciz([[x + 190, yy + 18], [x + 285, yy + 18]], R.kir, 7)); })); };
const s4 = (t) => {
  const d = at(t, 64.2, 1, yum), iki = at(t, 76.6, 1.1, yum), uy = at(t, 80.8, 0.5, yum); const x = anah(t, [[68.4, 0], [70, -0.95], [76.4, -0.95], [77.7, -1.75]]), D = anah(t, [[62, 6.3], [68.4, 6.8], [70, 6.4], [76.4, 6.2], [77.7, 6.6]]);
  B.tas(c, tasK(D, anah(t, [[62, 1.08], [68.4, 1.05], [70, 0.94]])), [{ x, don: -0.12, no: d < 0.5 ? '1' : '2', knob: d * 2.2, lamba: t > 81.4 ? 'ver' : '', mandal: t > 81.4 ? 1 : 0 }, iki > 0 ? { x: 0.85 + 2.6 * (1 - iki), don: -0.12, no: '2', lamba: t > 82 ? 'al' : '', ses: t > 82 ? 1 : 0, t: t > 82 ? t : 0, renk: 0xd9730d } : null], { dx: kay(t), koyu: 0.2 });
  const [k1] = B.TL[0].nok(0, 0.5, 0.2), F = [['Verme', 'F1', R.f1], ['Alma', 'F2', R.f2], ['Alt ton', 'A', R.ak]];
  if (t < 77) paket(1010, 460, F, t, 70.6, 1.15, 1 - at(t, 76.2, 0.4));
  if (t > 77) { const [k2] = B.TL[1].nok(0, 0.5, 0.2); paket(k1 + 205, 430, F, t, 77.4, 0.12); paket(k2 + 205, 430, [['Verme', uy < 0.5 ? 'F3' : 'F1', uy < 0.5 ? R.kir : R.f1, (1 - uy) * at(t, 78.6)], F[1], F[2]], t, 77.6, 0.12); const o = k1 + 369; uy < 0.5 ? carpi(o, 760, 34, R.kir, (t - 79) / 0.5) : tik(o, 760, 44, R.iyi, (t - 81.1) / 0.6); }
  ust(t, [[65, 69, 'Kanal: hazır bir ayar paketi'], [69.4, 76.3, 'Siz numarayı seçersiniz, paket yüklenir'], [77, 80.8, 'Numara aynı, içi farklı', R.kir], [81.1, 84.8, 'Numara aynı, içi de aynı', R.iyi]]);
};

// 5-7 ------------------------------------------------------------- vadi: doğrudan, gölge, röle, yedek plan
const sB = (t) => {
  const k = kam(t, [[84, K.yakin], [95.6, K.yakin2], [98.4, K.genis], [124.6, K.genis2], [126.4, K.yakin], [135.4, K.yakin2], [137.2, K.genis], [142, K.genis2], [143.8, K.yakin], [151.6, K.yakin2]]);
  const cal = t < 125.2 ? +(t > 108.4) : t > 136.4 && t < 139.8 ? 1 : 0; const u = B.vadi(c, k, { ar: { mavi: [YK, 1], turuncu: [UZ, -1] }, role: at(t, 107, 1.3), yan: cal, golge: at(t, 99.6, 1.2) * (1 - at(t, 107, 1)) }); const E = u.mavi, S = u.turuncu, m = M(), r = RO();
  const yakin = t < 96.4 || (t > 126 && t < 136) || t > 143.4;
  const iki = (b1, b2, a) => { dalga(m, r, R.f1, t, { bas: b1, a }); dalga(r, S, R.f2, t, { bas: b2, a }); };
  if (t > 85 && t < 96.4) { const n = Math.floor((t - 85) / 2.1), bs = 85 + n * 2.1, a = 1 - at(t, bs + 1.8, 0.3); n % 2 ? dalga(E, m, R.f1, t, { bas: bs, a, boy: 5 }) : dalga(m, E, R.f1, t, { bas: bs, a, boy: 5 }); const [x1, y1] = B.px(m), [x2, y2] = B.px(E); hap('F1', (x1 + x2) / 2 + 50, (y1 + y2) / 2 - 70, { r: R.f1, b: 44, a: ara(t, 86.5, 91.6) }); }
  if (t > 97.4 && t < 107) { const a = 1 - at(t, 106, 0.8); [[34, 14, 66], [60, 40, 30], [40, 60, -30]].forEach((q) => dalga(m, V(q), R.f1, t, { bas: 97.7, sur: 1.5, a: a * 0.5, k: 3, isaret: 0 })); dalga(m, S, R.f1, t, { bas: 97.7, sur: 1.5, a }); etiket('Saha: duymuyor', S, { r: R.kir, a: ara(t, 101.5, 107), b: 38 }); }
  if (t > 110 && t < 125.8) { iki(110.2, 115.4, 1 - at(t, 125, 0.3)); const q = (A, C, s, r, a) => { const [x, y] = B.px(A.clone().lerp(C, 0.5)); hap(s, x, y - 62, { r, b: 46, a }); }; q(m, r, 'F1', R.f1, ara(t, 111, 125.2)); q(r, S, 'F2', R.f2, ara(t, 116.2, 125.2)); }
  if (t > 126.6 && t < 132.3) { const a = 1 - at(t, 131.8, 0.3); dalga(m, E, R.f1, t, { bas: 127, a, boy: 5 }); etiket('Merkez F1 verir', m, { r: R.f1, a: ara(t, 126.6, 132.2) }); etiket('Ekip F2 dinler', E, { r: R.f2, a: ara(t, 126.6, 132.2), dy: 100 }); carpi(...B.px(E), 24, R.kir, t < 132.2 ? (t - 128) / 0.5 : 0); }
  if (t > 132.6 && t < 136.2) { dalga(m, E, R.f1, t, { bas: 132.7, a: 1 - at(t, 135.6, 0.5), boy: 5 }); }
  if (t > 136.4 && t < 140) iki(136.5, 137.4, 1 - at(t, 139.7, 0.25));
  if (t > 139.8 && t < 142.6) al(1 - at(t, 142.2, 0.3), () => [m, E, S, r].forEach((P) => { const [x, y] = B.px(P); carpi(x, y - 20, 26, R.kir, (t - 140) / 0.5); }));
  if (t > 143.4) { const q = t > 147.2; [[m, 'Merkez', 64], [E, 'Ekip', 100]].forEach(([P, s, dy]) => etiket(`${s}: ${q ? 'kanal 1, doğrudan' : 'kanal 2, röle'}`, P, { r: q ? R.iyi : R.soluk, a: at(t, 143.8), dy })); if (q) dalga(m, E, R.f1, t, { bas: 147.6, boy: 5 }); else { dalga(m, E, R.f1, t, { bas: 144.4, a: 0.5, boy: 5 }); carpi(...B.px(E), 24, R.kir, (t - 145.2) / 0.5); } }
  if (yakin && (t < 96.4 || (t > 132.4 && t < 136))) { const a = t < 100 ? ara(t, 84.4, 96) : ara(t, 132.4, 135.8); etiket('Merkez', m, { a }); etiket('Ekip', E, { a, dy: 100 }); }
  if ((t > 98.2 && t < 101.5) || (t > 107.4 && t < 124.8) || (t > 137 && t < 139.8)) etiket('Saha', S); if ((t > 98.2 && t < 124.8) || (t > 137 && t < 139.8)) etiket('Merkez', m, { a: at(t, t < 130 ? 98.2 : 137, 0.4) }); if (t > 108.4 && t < 124.6) { const [x, y] = B.px(r); hap('Röle', x + 140, y + 105, { a: at(t, 108.4, 0.4), dal: [x + 10, y + 105] }); }
  hap('Kapsama gölgesi', 1330, 300, { b: 42, r: R.kir, a: ara(t, 100.4, 106.8) });
  ust(t, [[85.6, 91, 'Doğrudan konuşma: simpleks'], [91.4, 96.6, 'Araya cihaz girmez'], [100, 106.6, 'Dalga tepenin arkasına düz gidemez'], [107.8, 114, 'Röleye F1 ile gidilir'], [114.4, 121.4, 'Röle F2 ile yeniden yayar'], [121.8, 125, 'Aynı anda duyar ve yayar'], [125.6, 131.9, 'Röle durdu: yan yana bile duyulmaz', R.kir], [132.6, 136, 'Yakın ve arası açık: doğrudan'], [136.4, 139.6, 'Geniş ya da engebeli: röle'], [139.9, 142.6, 'Röle bozulursa bütün saha susar', R.kir], [143.2, 151.4, 'Yedek plan: önceden kararlaştırılan kanal']]);
};

// 8 ---------------------------------------------------------------- alt ton
const s8 = (t) => {
  const u = at(t, 170.3, 1, yum), ko = +(t > 152.4), g = +(t > 160), xs = [-2.55, kar(0.65, 0.1, u), kar(2.1, 1.3, u), 2.5 + 2 * (1 - u)];
  B.tas(c, tasK(8.2, 0.78), [{ x: xs[0], don: 0.1, lamba: ko ? 'ver' : '', mandal: ko }, { x: xs[1], don: -0.15, lamba: ko ? 'al' : '', ses: g, t: g ? t : 0 }, { x: xs[2], don: -0.15, renk: 0xd9730d, lamba: ko ? 'al' : '' }, u > 0 ? { x: xs[3], don: -0.15, renk: 0x8894a6, lamba: 'al', ses: +(t > 172), t: t > 172 ? t : 0 } : null], { dx: kay(t), koyu: 0.22 });
  const P = xs.map((x, i) => (i < 3 || u > 0 ? B.TL[i].nok(0, 0, 0.2) : [0, 0])), a1 = P[0][0] + 130, a2 = P[1][0] - 130, o = (a1 + a2) / 2;
  konusma(a1, a2, 430, t, R.ak, { p: at(t, 152.4, 1.2, yum), g: 48, k: 7 }); { const p = at(t, 155.4, 1.3, yum), n = []; for (let x = a1; x <= kar(a1, a2, p); x += 4) n.push([x, 610 + Math.sin(x / 50 - t * 2.4) * 22]); if (p > 0.01) isik(n, R.f1, 8); hap('Alt ton A', o, 700, { r: R.f1, b: 38, a: at(t, 156.2) }); hap('Ses', o, 340, { b: 38, a: ara(t, 152.8, 175.9) }); }
  const dur = [['Güvenlik'], ['Güvenlik', 'A bekler: açılır', R.iyi, 159.4], ['Lojistik', 'B bekler: susar', R.kir, 164.8], ['Başka alıcı', 'Ton aramaz: duyar', R.f1, 171]]; dur.forEach(([s, d, r, b], i) => { if (i === 3 && u <= 0) return; const ac = d && t > b; hap(ac ? d : s, P[i][0], P[i][1] + 60, { b: 34, r: ac ? r : R.ak, a: at(t, 151.8) * (i === 3 ? u : 1) }); });
  ust(t, [[152, 155.2, 'Aynı kanal, iki ekip'], [155.6, 159, 'Sesin altına duyulmayan bir ton eklenir'], [159.4, 164.2, 'Aynı ton: hoparlör açılır', R.iyi], [164.6, 169.9, 'Farklı ton: sessiz, ama kanal dolu', R.kir], [170.3, 176.6, 'Alt ton gizlilik sağlamaz']]);
};

// 9 ---------------------------------------------------------------- konuşma düzeni
const s9 = (t) => {
  const m = t > 181.6 ? (t < 196 ? at(t, 181.6, 0.25) : 1 - at(t, 196, 0.25)) : 0, X = 1230;
  B.tas(c, tasK(6.2, 0.92), [{ x: -1.5, don: 0.55, mandal: m, lamba: m > 0.5 ? 'ver' : t < 179.4 || t > 197 ? 'al' : '', ses: t > 197 || t < 179.4 ? 1 : 0, t: t > 197 || t < 179.4 ? t : 0 }], { dx: kay(t), koyu: 0.4 });
  const sus = 1 - at(t, 179.2, 0.8, yum); if (t < 183) { al(at(t, 176.2, 0.5) * (1 - at(t, 182.6, 0.35)), () => { konusma(700, 1780, 500, t, R.f1, { g: 90 * sus + 1, k: 8 }); konusma(700, 1780, 500, t * 1.31 + 9, R.f2, { g: 80 * sus + 1, k: 8 }); }); hap('Kanal boş', X, 640, { r: R.iyi, b: 46, a: ara(t, 180, 182.9) }); }
  if (t > 181.8 && t < 183.2) hap('Mandal', B.TL[0].nok(-0.3, 0.86, 0)[0] - 150, 420, { a: ara(t, 181.8, 183.2, 0.3), dal: B.TL[0].nok(-0.31, 0.92, 0.05) });
  if (t > 183 && t < 188.6) { const iyi = t < 186.1, b = iyi ? 183.3 : 186.2; al(ara(t, b - 0.2, iyi ? 186.1 : 188.6, 0.3), () => {
    pano(660, 360, 1160, 400); ciz([[720, 660], [kar(720, 1760, sik((t - b) / 2)), 660]], '#8fa3bd', 6); dai(720, 660, 16, R.f1); yaz('Mandal', 712, 726, 34, { r: R.soluk, h: 'left' }); const x0 = iyi ? 900 : 740, p = sik((t - b - (iyi ? 0.75 : 0.1)) / 1.1); c.save(); c.beginPath(); c.rect(x0 - 12, 380, 1060 * p, 300); c.clip(); c.font = '580 108px Archivo'; const w = c.measureText('Mer').width, dus = iyi ? 0 : at(t, b + 0.7, 0.8, (x) => x * x); al(1 - dus, () => yaz('Mer', x0, 520 + dus * 90, 108, { h: 'left', w: 580, r: iyi ? R.ak : R.kir })); yaz('kez, ben Saha.', x0 + w, 520, 108, { h: 'left', w: 580 }); c.restore(); if (iyi) al(at(t, 183.6), () => { ciz([[740, 625], [885, 625]], R.iyi, 7); yaz('bekleyiş', 812, 600, 34, { r: R.iyi, w: 580 }); }); }); }
  if (t > 188.6 && t < 195.4) { const a = 1 - at(t, 194.9, 0.4); pano(660, 260, 1180, 610, a * at(t, 188.6, 0.4)); [['Merkez,', 'aradığınız', 188.8, 380], ['ben Saha.', 'siz', 189.9, 520], ['Kuzey kapıdayım.', 'kısa mesaj', 191.2, 660]].forEach(([s, e, b, y]) => al(at(t, b) * a, () => { yaz(s, 720 - 40 * (1 - at(t, b)), y, 92, { h: 'left', w: 580 }); yaz(e, 1790, y, 40, { h: 'right', r: R.f1, w: 580 }); })); al(at(t, 193.2) * a, () => { yaz('Telefon numaram', 720, 800, 64, { h: 'left', r: R.soluk }); ciz([[712, 780], [kar(712, 1250, at(t, 193.7, 0.5, yum)), 780]], R.kir, 9); }); }
  if (t > 196) { konusma(700, 1780, 460, t, R.f2, { p: at(t, 197, 1, yum), g: 80, k: 8 }); hap('“Anlaşıldı Saha.”', X, 660, { b: 72, a: at(t, 197.8), w: 560 }); }
  ust(t, [[176.8, 179.7, 'Aynı anda tek kişi konuşur'], [179.9, 182.8, 'Önce dinleyin, sonra basın'], [183.2, 186, 'Basın, bekleyin, konuşun', R.iyi], [186.2, 188.5, 'Beklemezseniz ilk hece gider', R.kir], [195.5, 203, 'Mandalı bırakın ki duyabilin']]);
};

// 10 --------------------------------------------------------------- dört belirti
const s10a = (t) => { const s = anah(t, [[203, UZ], [205.8, 0.45]]), iki = t > 206.9; const u = B.vadi(c, kam(t, [[202, K.genis], [211, K.genis2]]), { ar: { turuncu: [s, -1], ...(iki ? { mavi: [anah(t, [[206.7, 0.9], [208.4, UZ]]), -1] } : {}) }, golge: at(t, 206.6, 0.9) * 0.9 }); dalga(M(), u.turuncu, R.f1, t, { bas: 202 }); etiket('Merkez', M(), { a: at(t, 203, 0.4) }); etiket(t > 205 ? 'Saha: duyuyor' : 'Saha', u.turuncu, { r: t > 205 ? R.iyi : R.ak }); if (iki) { if (t > 208.4) dalga(M(), u.mavi, R.f1, t, { bas: 208.4 }); etiket(t > 209.2 ? 'O da duymuyor' : 'Başka telsiz', u.mavi, { r: t > 209.2 ? R.kir : R.ak, a: at(t, 207, 0.4) }); } ust(t, [[203.2, 206.6, 'Yer değişince düzeliyor: kapsama'], [206.9, 211.4, 'Başka telsizle aynı noktada deneyin']]); };
const s10b = (t) => { B.tas(c, tasK(6.7, 1.03), [{ x: 0, don: -0.45, knob: at(t, 214.3, 0.6, yum) }], { dx: kay(t), koyu: 0.25 }); const n = (...a) => B.TL[0].nok(...a); [['Batarya', 212.4, n(0.265, 0.4, -0.19), 1430, 700], ['Anten', 213.1, n(-0.17, 1.65, 0), 500, 300], ['Kanal', 213.8, n(-0.1, 0.92, 0.21), 480, 520], ['Ses düğmesi', 214.5, n(0.17, 1.3, 0.03), 1430, 330]].forEach(([s, b, P, x, y]) => { const p = at(t, b, 0.7); if (p > 0) { ciz([P, [kar(P[0], x, p), kar(P[1], y, p)]], R.f1, 5); dai(...P, 11, R.f1); hap(s, x, y, { b: 54, a: p }); } }); ust(t, [[210.9, 212.3, 'Yalnız biri sorunlu: cihaz']]); };
const s10c = (t) => { const son = t > 217.9, u = B.vadi(c, kam(t, [[216, K.genis2], [221.4, K.genis]]), { ar: { mavi: [YK, 1], turuncu: [UZ, -1] }, role: 1, yan: +!son }); const a = 1 - at(t, 217.8, 0.25); dalga(M(), RO(), R.f1, t, { a }); dalga(u.mavi, RO(), R.f1, t + 0.2, { a }); dalga(RO(), u.turuncu, R.f2, t, { a }); if (son) { [M(), u.mavi, u.turuncu].forEach((P, i) => { const [x, y] = B.px(P); carpi(x, y - 20, 26, R.kir, (t - 218.1 - i * 0.12) / 0.5); }); const [x, y] = B.px(RO()); dai(x, y + 40, 62 + 6 * Math.sin(t * 5), null, R.kir, 7); } ust(t, [[217.4, 221.6, 'Herkes birden sustu: röle', R.kir]]); };
const s10d = (t) => { B.tas(c, tasK(5.9, 0.93), [{ x: -0.85, don: -0.12, lamba: 'al' }], { dx: kay(t), koyu: 0.25 }); const n = (...a) => B.TL[0].nok(...a); const L = n(0.205, 1.12, 0.2), S = n(0.18, 0.36, 0.2); al(at(t, 221.6), () => dai(...L, 30 + 4 * Math.sin(t * 5), null, R.f1, 6)); hap('Kanal dolu', 1260, 390, { b: 66, a: at(t, 221.8), dal: [L[0] + 32, L[1]] }); hap('Ses yok', 1230, 690, { b: 66, r: R.kir, a: at(t, 223), dal: S }); ust(t, [[223.6, 227.3, 'Ton ayarını servise sorun']]); };

// 11 --------------------------------------------------------------- yetki ve bildirim
const s11a = (t) => {
  if (t < 228.8) { const d = at(t, 227.3, 0.8, yum); B.tas(c, tasK(6.6, 1.06), [{ x: 0, don: -0.2, no: d < 0.5 ? '1' : '2', knob: d * 2.2 }], { dx: kay(t) }); }
  else { const S = B.vadi(c, kam(t, [[228.8, K.genis2], [232.6, [[14, 48, 140], [-6, 17, 4], 39]]]), { ar: { turuncu: [anah(t, [[228.8, 0.62], [230.8, 0.42]]), -1] } }).turuncu; if (t > 231) dalga(S, M(), R.f1, t, { bas: 231 }); etiket('Saha', S); etiket('Merkez', M()); }
  ust(t, [[227, 228.8, 'Kanal seçersiniz'], [228.9, 230.9, 'Yer değiştirirsiniz'], [231, 233.4, 'Belirtiyi bildirirsiniz']]);
};
const s11b = (t) => {
  B.arka(c, kay(t), 0.5); const y = 760, tum = (x, h, r, p) => { const n = []; for (let i = -150; i <= 150; i += 4) n.push([x + i, y - h * p * Math.exp(-((i / 46) ** 2)) * (1 + 0.05 * Math.sin(t * 6 + x))]); const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, r + 'cc'); g.addColorStop(1, r + '18'); c.beginPath(); n.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.fillStyle = g; c.fill(); isik(n, r, 5); };
  pano(110, 230, 1700, 640, 0.9); [[300, 230], [560, 310], [1330, 290], [1620, 220]].forEach(([x, h], i) => tum(x, h, R.f2, at(t, 232.6 + i * 0.12, 0.9))); ciz([[160, y], [1760, y]], '#dfe8f4', 4); yaz('Frekans', 1760, y + 60, 38, { h: 'right', r: R.soluk });
  const s = at(t, 237.4, 0.7); al(ara(t, 236, 237.7), () => yaz('Boş mu?', 945, 620, 64, { w: 580 })); if (s > 0) { tum(945, 340, R.kir, s); al(s, () => yaz('Başkasının', 945, 370, 64, { w: 600, r: R.kir })); } ust(t, [[232.8, 236, 'Programı yalnız yetkili servis değiştirir'], [236.2, 240.6, 'Boş görünen frekans boş olmayabilir']]);
};
const s11c = (t) => { B.vadi(c, kam(t, [[239, [[40, 74, 160], [0, 20, -6], 39]], [245.2, [[10, 80, 157], [0, 20, -6], 39]]]), { ar: { mavi: [YK, 1] }, role: 1, kapsa: 0.62 * at(t, 241.3, 1.8) }); [['Frekans', 240.6, 500], ['Güç', 241.6, 960], ['Yer', 242.4, 1420]].forEach(([s, b, x]) => hap(s, x, 84, { b: 52, a: at(t, b) })); hap('İzin belgesi sınırlar', 960, 176, { b: 34, r: R.f1, a: at(t, 243) }); };
const s11d = (t) => { B.tas(c, tasK(6.2, 0.92), [{ x: -1.6, don: 0.4, no: '2', lamba: 'ver', mandal: 1 }], { dx: kay(t), koyu: 0.36 }); pano(620, 250, 1200, 590, at(t, 246.4, 0.6)); [['Yer', 'Kuzey kapı', 247], ['Saat', '14.20', 247.7], ['Kanal', '2', 248.3], ['Kim', 'Merkez duyuyor, Depo duymuyor', 249.2]].forEach(([k, v, b], i) => al(at(t, b), () => { const y = 360 + i * 130, o = 60 * (1 - at(t, b)); yaz(k, 680 - o, y, 60, { h: 'left', r: R.f1, w: 600 }); yaz(v, 890 - o, y, 54, { h: 'left', w: 540 }); })); ust(t, [[244.8, 260, 'İyi bir bildirim dört şey söyler']]); };

SAHNE = [[22.7, s1], [44.1, s2], [62, s3], [84.2, s4], [151, sB], [175.8, s8], [202.4, s9], [210.6, s10a], [216.9, s10b], [220.8, s10c], [226.4, s10d], [232.4, s11a], [239.6, s11b], [244.4, s11c], [999, s11d]].map(([son, ciz]) => ({ son, ciz }));

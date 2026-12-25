// Konu görselleri: hem etkileşimli derslerde hem video sahnelerinde aynı çizimler kullanılır.
// Her çizim bir HTML metni döndürür; data-p sırası videoda anlatımla birlikte tek tek açılır.
//   {t:'akis', o:[..]}              sıralı adımlar        {t:'karsi', sol:{b,m}, sag:{b,m}}  iki sütun
//   {t:'liste', o:[[baş, metin]]}   başlıklı maddeler     {t:'olcek', o:[[ad, değer]], birim} yatay çubuk
//   {t:'konusma', o:[[kim, söz]]}   karşılıklı konuşma    {t:'formul', f, o:[..]}            formül ve satırları
//   {t:'tablo', o:[[..]]}           ilk satır başlık      {t:'svg', s:'<svg…>', y}           özel çizim (y: alt yazı)
export const kacir = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const k = kacir;
const sutun = (x, ad, p) => `<div class="g-sutun ${ad}" data-p="${p}"><b>${k(x.b)}</b><ul>${x.m.map((m) => `<li>${k(m)}</li>`).join('')}</ul></div>`;
const CIZ = {
  akis: (g) => `<ol class="g-akis">${g.o.map((x, i) => `<li data-p="${i}"><i>${i + 1}</i><span>${k(x)}</span></li>`).join('')}</ol>`,
  karsi: (g) => `<div class="g-karsi">${sutun(g.sol, 'sol', 0)}${sutun(g.sag, 'sag', 1)}</div>`,
  liste: (g) => `<dl class="g-liste">${g.o.map(([b, m], i) => `<div data-p="${i}"><dt>${k(b)}</dt><dd>${k(m)}</dd></div>`).join('')}</dl>`,
  olcek: (g) => { const en = Math.max(...g.o.map((x) => x[1])); return `<div class="g-olcek">${g.o.map(([ad, d], i) => `<div data-p="${i}"><span>${k(ad)}</span><em style="width:${Math.max(2, (d / en) * 100)}%"></em><b>${k(String(d).replace('.', ','))} ${k(g.birim || '')}</b></div>`).join('')}</div>`; },
  konusma: (g) => { const ilk = g.o[0][0]; return `<div class="g-konusma">${g.o.map(([kim, soz], i) => `<p class="${kim === ilk ? 'bir' : 'iki'}" data-p="${i}"><b>${k(kim)}</b>${k(soz)}</p>`).join('')}</div>`; },
  formul: (g) => `<div class="g-formul"><strong data-p="0">${k(g.f)}</strong>${(g.o || []).map((x, i) => `<span data-p="${i + 1}">${k(x)}</span>`).join('')}</div>`,
  tablo: (g) => `<table class="g-tablo"><thead><tr>${g.o[0].map((x) => `<th>${k(x)}</th>`).join('')}</tr></thead><tbody>${g.o.slice(1).map((r, i) => `<tr data-p="${i}">${r.map((x) => `<td>${k(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  // Çizim resim olarak konur; içindeki betik çalışmaz.
  svg: (g) => `<figure class="g-svg" data-p="0"><img alt="${k(g.y || '')}" src="data:image/svg+xml,${encodeURIComponent(g.s)}">${g.y ? `<figcaption>${k(g.y)}</figcaption>` : ''}</figure>`,
};
export const GORSEL_TUR = Object.keys(CIZ);
export const gorselHtml = (g) => (g && CIZ[g.t] ? CIZ[g.t](g) : '');

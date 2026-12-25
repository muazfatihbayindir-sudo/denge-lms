// node video.mjs KOD... : plan.json ve icerik.json'dan video.mp4, ders-N.m4a ve foy.pdf üretir. KARE=1 yalnız örnek kareler.
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { once } from 'node:events'; import os from 'node:os';
import { ortam } from '../ortak.mjs'; import { CIK, YER, kodlar } from './derle.mjs'; import { kacir as k } from '../../web/src/gorsel.js';
const FPS = 24; const GEC = 0.45; const WEB = path.join(YER, '../../web/src');
const css = fs.readFileSync(path.join(WEB, 'gorsel.css'), 'utf8').replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
const js = fs.readFileSync(path.join(WEB, 'gorsel.js'), 'utf8').replace(/^export /gm, '');
const HTML = `<!doctype html><meta charset="utf-8"><style>${css}
*{box-sizing:border-box}body{margin:0;width:1280px;height:720px;overflow:hidden;background:#fbfaf7;color:#17202e;font-family:"Avenir Next",system-ui,sans-serif}
#v-s{position:absolute;inset:0}#v-ust{position:absolute;left:64px;right:64px;top:34px;display:flex;justify-content:space-between;font-size:17px;font-weight:600;color:#5d6878}
h1{position:absolute;left:64px;right:64px;top:66px;margin:0;font-size:42px;line-height:1.15;letter-spacing:-.01em;font-weight:700}
#v-g{position:absolute;left:64px;right:64px;top:142px;height:418px;display:flex;flex-direction:column;justify-content:center}#v-gi{width:100%}
#v-g .g-svg svg{display:block;width:100%;height:392px}#v-g .g-svg figcaption{display:none}[data-p]{will-change:opacity}#v-g .g-akis{flex-wrap:nowrap}#v-g .g-akis li{flex:1 1 0;min-width:0}#v-g .g-konusma{gap:.5em}#v-g .g-konusma p{padding:.45em .9em;line-height:1.35}
#v-alt{position:absolute;left:0;right:0;bottom:0;height:136px;background:#0f2f6b;color:#fff;display:flex;align-items:center;padding:0 64px;font-size:26px;line-height:1.35;font-weight:500}
#v-cub{position:absolute;left:0;bottom:136px;height:5px;background:#f2a33a}
#v-kapak{position:absolute;inset:0;background:#0f2f6b;color:#fff;padding:190px 96px 0}#v-kapak b{font-size:24px;color:#f2a33a}#v-kapak h2{font-size:62px;line-height:1.12;margin:14px 0 22px;max-width:1000px;letter-spacing:-.015em}#v-kapak p{font-size:24px;margin:0;color:#cdd9f0}#v-kapak small{position:absolute;left:96px;bottom:54px;font-size:18px;color:#cdd9f0}
</style><div id="v-s"><div id="v-ust"><span id="v-kod"></span><span>Denge Akademi</span></div><h1 id="v-b"></h1><div id="v-g"><div id="v-gi" class="gorsel"></div></div><div id="v-cub"></div><div id="v-alt"></div></div><div id="v-kapak"></div>
<script>${js}
let V,P,acik=-1,svg;const $=(i)=>document.getElementById(i);CIZ.svg=(g)=>'<figure class="g-svg" data-p="0">'+g.s+'</figure>';
window.kur=(v,p)=>{V=v;P=p;$('v-kod').textContent=v.kod+'  '+v.meta.ad;$('v-kapak').innerHTML='<b>'+v.kod+'</b><h2>'+kacir(v.meta.ad)+'</h2><p>'+kacir(v.aciklama)+'</p><small>Seslendirme yapay zekâ ile üretilmiştir.</small>'};
const yum=(x)=>{x=Math.max(0,Math.min(1,x));return 1-(1-x)**3};
function sahne(i){acik=i;const s=V.video.sahneler[i];$('v-b').textContent=s.b;const g=$('v-gi');g.innerHTML=gorselHtml(s.g);svg=g.querySelector('svg');if(svg)svg.pauseAnimations();let f=27;do{g.style.fontSize=f+'px';f-=1}while((g.scrollHeight>418||g.scrollWidth>1154)&&f>13);return f+1;}
window.boy=()=>V.video.sahneler.map((s,i)=>[i+1,sahne(i)]).filter((x)=>x[1]<19);
// t anındaki kareyi çizer; dönen anahtar aynıysa kare de aynıdır.
window.ciz=(t)=>{const kap=t<P.acilis;$('v-kapak').style.display=t<P.acilis+${GEC}?'block':'none';const kc=yum((t-P.acilis)/${GEC});$('v-kapak').style.opacity=1-kc;if(kap)return 'kapak';
let i=P.sahneler.findIndex((s)=>t<s.son);if(i<0)i=P.sahneler.length-1;if(i!==acik)sahne(i);const s=P.sahneler[i];const n=s.satir.length;const el=[...$('v-gi').querySelectorAll('[data-p]')];let a='';
el.forEach((e)=>{const p=Math.min(+e.dataset.p,n-1);const o=yum((t-s.satir[p].t+.15)/${GEC});e.style.opacity=o;e.style.transform=e.closest('table')?'':'translateY('+(1-o)*14+'px)';a+=o.toFixed(2)});
let j=0;s.satir.forEach((x,q)=>{if(t>=x.t-.1)j=q});$('v-alt').textContent=s.satir[j].m;$('v-cub').style.width=(t/P.sure*100)+'%';const hr=svg&&svg.querySelector('animate,animateMotion,animateTransform');if(svg)svg.setCurrentTime(t-s.bas);
return i+'|'+j+'|'+a+'|'+(kc<1?kc:'')+'|'+(hr?t:Math.floor(t))};
</script>`;
const calis = (a) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg'); };
function foyHtml(d) {
  const li = (a, t = 'li') => a.map((x) => `<${t}>${k(x)}</${t}>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>@page{size:A4;margin:16mm 16mm 14mm}body{font:11pt/1.45 "Avenir Next",system-ui,sans-serif;color:#17202e;margin:0}h1{font-size:21pt;line-height:1.15;margin:2pt 0 6pt}h2{font-size:13pt;margin:16pt 0 6pt;color:#17408b}b.k{color:#17408b}ul,ol{margin:0;padding-left:16pt}li{margin:3pt 0}table{width:100%;border-collapse:collapse}th,td{border:1px solid #c9c4b8;padding:6pt 7pt;text-align:left;vertical-align:top}th{background:#e8eefa;font-size:9.5pt}td.s{width:15mm}.im{display:flex;gap:12mm;margin-top:16pt}.im div{flex:1;border-top:1px solid #17202e;padding-top:4pt;font-size:9.5pt;height:16mm}.sf{break-before:page}.kc{font-size:9pt;color:#5d6878}</style>
<b class="k">${d.kod} · Uygulama föyü</b><h1>${k(d.meta.ad)}</h1><p>${k(d.aciklama)}</p><h2>Bu eğitimin sonunda</h2><ul>${li(d.kazanimlar)}</ul><h2>Aklınızda kalsın</h2><ul>${li(d.ozet)}</ul><h2>İş başında yapılacaklar</h2><ol>${li(d.gorev)}</ol>
<div class="sf"><b class="k">${d.kod} · İş başı gözlem listesi</b><h1>Gözlem</h1><p>Yönetici ya da deneyimli bir çalışan, eğitimi bitiren kişiyi gerçek işte izler ve her satırı işaretler. Yapılmayan satır için kısa bir not yazar ve yeniden gözlem tarihi verir.</p><table><tr><th>Gözlenen davranış</th><th>Yaptı</th><th>Kısmen</th><th>Yapmadı</th></tr>${d.gozlem.map((x) => `<tr><td>${k(x)}</td><td class="s"></td><td class="s"></td><td class="s"></td></tr>`).join('')}</table><p>Geçmek için satırların en az beşte dördü "Yaptı" olmalıdır.</p><h2>Notlar</h2><p style="height:26mm;border:1px solid #c9c4b8"></p><div class="im"><div>Çalışan, tarih, imza</div><div>Gözlemci, tarih, imza</div><div>Yeniden gözlem tarihi</div></div><h2>Kaynaklar</h2><p class="kc">${d.kaynaklar.map(k).join('<br>')}</p></div>`;
}
const o = await ortam(); const N = Number(process.env.IS || Math.min(6, os.cpus().length - 2));
const yeni = async () => { const p = await o.tarayici.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => { console.log('HATA', e.message); process.exitCode = 1; }); await p.setContent(HTML); return p; };
const sayfalar = await Promise.all(Array.from({ length: N }, yeni));
for (const kod of kodlar(process.argv.slice(2))) {
  const kl = path.join(CIK, kod); if (process.env.KARE && !fs.existsSync(path.join(kl, 'plan.json'))) { const x = JSON.parse(fs.readFileSync(path.join(kl, 'icerik.json'))); let t = 3; const sahneler = x.video.sahneler.map((s) => { const bas = t; const satir = s.k.map((y) => { const m = Array.isArray(y) ? y[1] : y; const a = t; t += 4; return { t: a, son: t, m }; }); return { bas, son: t, satir }; }); fs.writeFileSync(path.join(kl, 'plan-ornek.json'), JSON.stringify({ acilis: 3, sahneler, sure: t })); }
  const d = JSON.parse(fs.readFileSync(path.join(kl, 'icerik.json'))); const plan = JSON.parse(fs.readFileSync(path.join(kl, fs.existsSync(path.join(kl, 'plan.json')) ? 'plan.json' : 'plan-ornek.json'))); const bas = Date.now();
  await Promise.all(sayfalar.map((p) => p.evaluate(([a, b]) => window.kur(a, b), [d, plan])));
  const ufak = await sayfalar[0].evaluate(() => window.boy()); if (ufak.length) console.log(kod, 'yazısı küçük kalan sahneler [sahne, punto]:', JSON.stringify(ufak));
  if (process.env.KARE) { let i = 0; for (const s of plan.sahneler) { await sayfalar[0].evaluate((t) => window.ciz(t), s.son - 0.2); await sayfalar[0].screenshot({ path: path.join(kl, `kare-${String(++i).padStart(2, '0')}.png`) }); } }
  else {
    const top = Math.round(plan.sure * FPS); const sinir = [0, ...plan.sahneler.map((s) => Math.round(s.bas * FPS)).slice(1), top]; const isler = sinir.slice(0, -1).map((a, i) => [i, a, sinir[i + 1]]); const par = isler.map(([i]) => path.join(kl, `par-${i}.mp4`));
    await Promise.all(sayfalar.map(async (p) => { const cdp = await p.context().newCDPSession(p); for (let is = isler.shift(); is; is = isler.shift()) { const [i, a, b] = is; const f = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'animation', '-crf', '21', '-pix_fmt', 'yuv420p', '-g', '48', par[i]], { stdio: ['pipe', 'inherit', 'inherit'] }); let on = null; let kare = null;
      for (let n = a; n < b; n++) { const an = await p.evaluate((t) => window.ciz(t), n / FPS); if (an !== on) { on = an; kare = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64'); } if (!f.stdin.write(kare)) await once(f.stdin, 'drain'); }
      f.stdin.end(); const [c] = await once(f, 'close'); if (c) throw new Error('parça'); } }));
    fs.writeFileSync(path.join(kl, 'liste.txt'), par.map((x) => `file '${x}'`).join('\n')); const gec = path.join(kl, 'gecici.mp4');
    calis(['-f', 'concat', '-safe', '0', '-i', path.join(kl, 'liste.txt'), '-i', path.join(kl, 'video.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100', '-c:a', 'aac', '-b:a', '96k', '-t', String(plan.sure), '-movflags', '+faststart', gec]); fs.renameSync(gec, path.join(kl, 'video.mp4')); [...par, path.join(kl, 'liste.txt')].forEach((x) => fs.unlinkSync(x));
    for (const n of [1, 2, 3]) calis(['-i', path.join(kl, `ders-${n}.wav`), '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', path.join(kl, `ders-${n}.m4a`)]);
  }
  const p = await o.tarayici.newPage(); await p.setContent(foyHtml(d)); await p.pdf({ path: path.join(kl, 'foy.pdf'), preferCSSPageSize: true, printBackground: true }); await p.close();
  console.log(kod, 'hazır', Math.round((Date.now() - bas) / 1000), 'sn');
}
await o.kapat();

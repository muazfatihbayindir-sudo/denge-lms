import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, SIRKET } from './api.js';
import { Simge } from './kapak.jsx';
import { Panel, Egitimlerim, EgitimSayfasi, DersSayfasi, SinavSayfasi } from './ogrenci.jsx';
import { YonetimEgitimler, YonetimEgitim, YonetimPersonel } from './yonetim.jsx';
import './stil.css';

function useYol() {
  const oku = () => window.location.hash.replace(/^#/, '') || '/';
  const [yol, setYol] = useState(oku);
  useEffect(() => {
    const degisti = () => { setYol(oku()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', degisti);
    return () => window.removeEventListener('hashchange', degisti);
  }, []);
  return yol;
}

function Giris({ kurulum, tamam }) {
  const [f, setF] = useState({ ad: '', kullaniciAdi: '', sifre: '' });
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [goster, setGoster] = useState(false);
  async function gonder(e) {
    e.preventDefault();
    setBekle(true); setHata('');
    try { await api(kurulum ? '/kurulum' : '/giris', 'POST', f); await tamam(); } catch (err) { setHata(err.message); }
    setBekle(false);
  }
  return (
    <main className="giris-sayfa">
      <section className="giris-form">
        <img className="giris-logo" src="/marka/denge-grup.svg" alt="Denge Şirketler Grubu" width="830" height="515" />
        <form className="dikey-form" onSubmit={gonder}>
          <header>
            <h1>{kurulum ? 'İlk kurulum' : 'Denge Akademi'}</h1>
            <p className="soluk">{kurulum ? 'Sistemde henüz kullanıcı yok. İlk yönetici hesabını oluşturun; personeli sonra yönetim panelinden eklersiniz.' : 'Size atanan eğitimlere devam etmek için giriş yapın.'}</p>
          </header>
          {kurulum ? <label>Ad soyad<input value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} required autoFocus /></label> : null}
          <label>Kullanıcı adı<input value={f.kullaniciAdi} onChange={(e) => setF({ ...f, kullaniciAdi: e.target.value })} required maxLength={120} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={!kurulum} autoComplete="username" /></label>
          <label htmlFor="sifre">Şifre{kurulum ? ' (en az 8 karakter)' : ''}
            <span className="sifre-kutu">
              <input id="sifre" type={goster ? 'text' : 'password'} value={f.sifre} onChange={(e) => setF({ ...f, sifre: e.target.value })} required minLength={kurulum ? 8 : undefined} autoComplete={kurulum ? 'new-password' : 'current-password'} />
              <button type="button" onClick={() => setGoster(!goster)} aria-label={goster ? 'Şifreyi gizle' : 'Şifreyi göster'}>{goster ? 'Gizle' : 'Göster'}</button>
            </span></label>
          {hata ? <p className="hata" role="alert">{hata}</p> : null}
          <button className="dugme birincil buyuk" disabled={bekle}>{bekle ? 'Bekleyin…' : kurulum ? 'Yönetici hesabını oluştur' : 'Giriş yap'}</button>
          {kurulum ? null : <p className="soluk kucuk-yazi">Şifrenizi unuttuysanız eğitim yöneticinizden yeni şifre isteyin.</p>}
        </form>
      </section>
      <aside className="giris-sahne">
        <svg className="giris-yuzey" viewBox="0 0 900 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="900" height="1000" fill="#fff" />
          <path d="M0 0H640L470 1000H0z" fill="#1f5092" /><path d="M0 0H640L586 320 0 560z" fill="#2f6db8" opacity=".55" />
          <path d="M664 0H900V1000H494z" fill="#6a747b" /><path d="M664 0H900V430L603 360z" fill="#fff" opacity=".1" />
        </svg>
        <div className="giris-simgeler" aria-hidden="true">{['TEL', 'BAR', 'GUV', 'ELK', 'MOB', 'ISG'].map((a) => <Simge key={a} alan={a} boyut={84} />)}</div>
        <div className="giris-soz">
          <h2>Beş şirketin ortak eğitim yeri</h2>
          <ul>{Object.values(SIRKET).map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </aside>
    </main>
  );
}

function SifreDegistir() {
  const [f, setF] = useState({ eski: '', yeni: '' });
  const [durum, setDurum] = useState({ hata: '', tamam: false });
  async function gonder(e) {
    e.preventDefault();
    try { await api('/sifre', 'POST', f); setF({ eski: '', yeni: '' }); setDurum({ hata: '', tamam: true }); }
    catch (err) { setDurum({ hata: err.message, tamam: false }); }
  }
  return (
    <>
      <header className="sayfa-bas"><h1>Şifre değiştir</h1></header>
      <form className="kart dikey-form dar-form" onSubmit={gonder}>
        <label>Mevcut şifre<input type="password" value={f.eski} onChange={(e) => setF({ ...f, eski: e.target.value })} required autoComplete="current-password" /></label>
        <label>Yeni şifre (en az 8 karakter)<input type="password" value={f.yeni} onChange={(e) => setF({ ...f, yeni: e.target.value })} required minLength={8} autoComplete="new-password" /></label>
        {durum.hata ? <p className="hata" role="alert">{durum.hata}</p> : null}
        {durum.tamam ? <p className="iyi-yazi" role="status">Şifreniz değiştirildi.</p> : null}
        <button className="dugme birincil">Şifreyi değiştir</button>
      </form>
    </>
  );
}

function Sayfa({ yol, yonetici, ad }) {
  const [adres, sorgu] = yol.split('?');
  const p = adres.split('/').filter(Boolean);
  const id = Number(p[p.length - 1]);
  if (p[0] === 'egitim' && id) return <EgitimSayfasi key={id} id={id} />;
  if (p[0] === 'ders' && id) return <DersSayfasi key={id} id={id} />;
  if (p[0] === 'sinav' && id) return <SinavSayfasi key={id} id={id} />;
  if (p[0] === 'sifre') return <SifreDegistir />;
  if (p[0] === 'yonetim' && yonetici) {
    if (p[1] === 'egitim' && id) return <YonetimEgitim key={id} id={id} />;
    if (p[1] === 'personel') return <YonetimPersonel />;
    return <YonetimEgitimler />;
  }
  if (p[0] === 'egitimler') return <Egitimlerim key={sorgu} ara={new URLSearchParams(sorgu).get('ara') || ''} />;
  return <Panel ad={ad} yonetici={yonetici} />;
}

const NAV = {
  ana: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z" />,
  egitim: <path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14C17 4.5 14 5 12 6.5zM12 6.5v14" />,
  yonetim: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  personel: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.8 3.5 2.7 3.5 5.5" /></>,
  sifre: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  cikis: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />,
};
const NavSimge = ({ ad }) => <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{NAV[ad]}</svg>;

function Arama() {
  const [ara, setAra] = useState('');
  return (
    <form className="arama" role="search" onSubmit={(e) => { e.preventDefault(); window.location.hash = `/egitimler?ara=${encodeURIComponent(ara.trim())}`; setAra(''); }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
      <input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Eğitimlerimde ara" aria-label="Eğitimlerimde ara" />
    </form>);
}

function Uygulama() {
  const [ben, setBen] = useState(null);
  const yol = useYol();
  const yukle = () => api('/ben').then(setBen, () => setBen({ kullanici: null, hata: true }));
  useEffect(() => {
    yukle();
    const bitti = () => setBen((b) => (b ? { ...b, kullanici: null } : b));
    window.addEventListener('oturum-bitti', bitti);
    return () => window.removeEventListener('oturum-bitti', bitti);
  }, []);

  if (!ben) return <p className="soluk bos">Yükleniyor…</p>;
  if (ben.hata) return <p className="hata bos">Sunucuya ulaşılamadı. Sayfayı yenileyin.</p>;
  if (!ben.kullanici) return <Giris kurulum={ben.kurulumGerekli} tamam={yukle} />;
  const u = ben.kullanici;
  const yonetici = u.role === 'yonetici';
  const bag = (hedef, ad, simge, secili) => <a href={`#${hedef}`} aria-current={secili ? 'page' : undefined}><NavSimge ad={simge} /><span>{ad}</span></a>;
  const cikis = async () => { await api('/cikis', 'POST'); window.location.hash = '/'; yukle(); };
  const personelde = yol.startsWith('/yonetim/personel');
  return (
    <div className="kabuk">
      <aside className="yan">
        <a className="yan-logo" href="#/" aria-label="Denge Akademi, ana sayfa"><img src="/marka/denge-grup.svg" alt="Denge Şirketler Grubu" width="830" height="515" /></a>
        <p className="yan-ad">Denge Akademi</p>
        <nav className="yan-menu" aria-label="Ana menü">
          {bag('/', 'Ana sayfa', 'ana', yol === '/')}
          {bag('/egitimler', 'Eğitimlerim', 'egitim', /^\/(egitim|ders|sinav)/.test(yol))}
          {yonetici ? bag('/yonetim', 'Eğitim yönetimi', 'yonetim', yol.startsWith('/yonetim') && !personelde) : null}
          {yonetici ? bag('/yonetim/personel', 'Personel', 'personel', personelde) : null}
        </nav>
        <div className="yan-menu yan-hesap">
          {bag('/sifre', 'Şifre değiştir', 'sifre', yol === '/sifre')}
          <button type="button" onClick={cikis}><NavSimge ad="cikis" /><span>Çıkış yap</span></button>
        </div>
      </aside>
      <div className="govde">
        <header className="ust">
          <a className="marka" href="#/" aria-label="Denge Akademi, ana sayfa"><img src="/marka/denge-grup-isaret.svg" alt="" width="46" height="46" /><span>Denge Akademi</span></a>
          <Arama />
          <span className="ust-tarih soluk">{new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <details className="kullanici" key={yol}>
            <summary><span className="bas-harf" aria-hidden="true">{u.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr')}</span><span className="kullanici-ad">{u.name}<small>{yonetici ? 'Yönetici' : 'Personel'}</small></span></summary>
            <div className="menu"><a href="#/sifre">Şifre değiştir</a><button type="button" onClick={cikis}>Çıkış yap</button></div>
          </details>
        </header>
        <main className="icerik"><Sayfa yol={yol} yonetici={yonetici} ad={u.name} /></main>
      </div>
    </div>
  );
}

createRoot(document.getElementById('kok')).render(<StrictMode><Uygulama /></StrictMode>);

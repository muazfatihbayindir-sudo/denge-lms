// Eğitim kapağı: grup logosundaki iki eğik yüzey + alanın teknik çizimi. Mavi yüzeyin tonu seviyeyi gösterir.
const C = {
  ORT: <><circle cx="32" cy="32" r="7" /><circle cx="32" cy="9" r="4" /><circle cx="54" cy="25" r="4" /><circle cx="46" cy="52" r="4" /><circle cx="18" cy="52" r="4" /><circle cx="10" cy="25" r="4" /><path d="M32 13v12M50 26l-11 4M43 49l-7-11M21 49l7-11M14 26l11 4" /></>,
  ISG: <><path d="M8 44h48M12 44v-4a20 20 0 0 1 40 0v4M26 22v-6h12v6M26 22v12M38 22v12" /><path d="M8 44v6h48v-6" /></>,
  GUV: <><path d="M8 18l38-6 4 16-38 8z" /><circle cx="42" cy="21" r="4" /><path d="M24 34l3 12H10M10 38v16M50 22l8-2" /></>,
  ELK: <><rect x="18" y="18" width="28" height="28" rx="2" /><circle cx="25" cy="25" r="2" /><path d="M24 18V8M32 18V8M40 18V8M24 56V46M32 56V46M40 56V46M18 24H8M18 32H8M18 40H8M56 24H46M56 32H46M56 40H46" /></>,
  BAR: <><rect x="8" y="28" width="12" height="28" /><path d="M14 32L56 10M20 28.8l4 5M32 22.6l3 5M44 16.3l3 5M4 56h56" /><path d="M16 36L58 15l-2-5" /></>,
  TEL: <><rect x="20" y="24" width="20" height="34" rx="3" /><path d="M25 24V6M25 32h10M25 38h10M27 46h6M27 51h6M44 22a12 12 0 0 0-6-10M52 20A20 20 0 0 0 42 5" /></>,
  MOB: <><path d="M4 44V20h34v24M38 28h12l9 9v7h-5M4 44h6M22 44h20" /><circle cx="16" cy="46" r="6" /><circle cx="48" cy="46" r="6" /><path d="M46 28v9h13" /></>,
  SAT: <><path d="M8 30V10h20l28 28-20 20z" /><circle cx="19" cy="21" r="4" /><path d="M32 32l10 10M27 37l10 10" /></>,
  HIZ: <><path d="M10 36v-4a22 22 0 0 1 44 0v4M54 46c0 8-6 11-16 11" /><rect x="7" y="34" width="9" height="15" rx="3" /><rect x="48" y="34" width="9" height="15" rx="3" /><circle cx="35" cy="57" r="3" /></>,
  DEP: <><rect x="6" y="34" width="24" height="22" /><rect x="34" y="34" width="24" height="22" /><rect x="20" y="8" width="24" height="22" /><path d="M18 34v8M46 34v8M32 8v8" /></>,
  FIN: <><path d="M8 56h50M14 56V38h9v18M29 56V26h9v30M44 56V14h9v42M12 26L30 12l8 4 10-8" /></>,
  IDR: <><path d="M14 6h26l12 12v40H14zM40 6v12h12M22 28h20M22 37h20M22 46h12" /></>,
  LID: <><circle cx="32" cy="16" r="8" /><path d="M18 44v-4a14 14 0 0 1 28 0v4" /><circle cx="11" cy="32" r="5" /><circle cx="53" cy="32" r="5" /><path d="M4 54v-3a8 8 0 0 1 14-5M60 54v-3a8 8 0 0 0-14-5M22 54h20" /></>,
  BIL: <><rect x="6" y="10" width="52" height="34" rx="2" /><path d="M24 56h16M32 44v12M20 21l-6 6 6 6M44 21l6 6-6 6M35 18l-6 18" /></>,
  KAL: <><path d="M10 46a24 24 0 1 1 44 0" /><path d="M32 38l12-14M14 34h5M45 34h5M32 14v5M18 54h28" /><circle cx="32" cy="38" r="3" /></>,
};
const TON = { 1: '#2f6db8', 2: '#1f5092', 3: '#143a6d' };

export function Simge({ alan, boyut = 64 }) {
  return <svg className="simge" width={boyut} height={boyut} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{C[alan] || C.ORT}</svg>;
}

export function Kapak({ alan, seviye, kod, sinif = '' }) {
  return (
    <span className={`kapak ${sinif}`} aria-hidden="true">
      <svg className="kapak-yuzey" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="150" fill="#fff" />
        <path d="M0 0H232L176 150H0z" fill={TON[seviye] || TON[2]} />
        <path d="M0 0H232L213.3 50 0 96z" fill="#fff" opacity=".07" />
        <path d="M240 0H320V150H184z" fill="#6a747b" />
        <path d="M240 0H320V66L222 48z" fill="#fff" opacity=".09" />
      </svg>
      <Simge alan={alan} />
      {kod ? <span className="kapak-kod">{kod}</span> : null}
    </span>
  );
}

/* Product illustrations for catalogue cards: stand-ins until product photography is ready.
   Every scene is drawn in a 200 × 200 box and takes a garment/product colour. */

import {
  BannerArt,
  DealsArt,
  LogoArt,
  PromoItemsArt,
  SocialArt,
  WebArt,
  BusinessCardsArt,
  FlyersArt,
  FlyerStackArt,
  MugArt,
  StickersArt,
  TeeArt,
} from "@/components/home/art";
import type { CapProps, ColorProps, HoodieProps, MarkProps, PrintProps, ProductArtProps, SceneProps } from "@/types/art";
import { isLight } from "@/utils/color";

const LOGO = "/brand/emfarsis-wordmark.svg";
const DISPLAY = "var(--font-sharp-sans)";
const SHADE = "rgba(0,0,0,0.12)";
const FLOOR = "rgba(17,17,17,0.12)";

function Scene({ children }: SceneProps) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
      {children}
    </svg>
  );
}

function Mark({ x, y, w }: MarkProps) {
  return <image href={LOGO} x={x} y={y} width={w} height={w * 0.47} />;
}

function Print({ x, y, w, color }: PrintProps) {
  return isLight(color) || color === "#07aaf7" ? (
    <Mark x={x} y={y} w={w} />
  ) : (
    <image href={LOGO} x={x} y={y} width={w} height={w * 0.47} style={{ filter: "brightness(0) invert(1)" }} />
  );
}

/* ---------- Clothing ---------- */

function Tank({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M72 30 q0 26 28 26 q28 0 28 -26 h14 l2 30 q-12 10 -12 26 v94 h-64 v-94 q0 -16 -12 -26 l2 -30 Z" fill={c} />
      <path d="M72 30 q0 26 28 26 q28 0 28 -26" fill="none" stroke={SHADE} strokeWidth="3" />
      <Print x={78} y={92} w={44} color={c} />
    </Scene>
  );
}

function Polo({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M70 34 L86 26 L100 40 L114 26 L130 34 L170 54 L158 86 L140 80 L140 182 L60 182 L60 80 L42 86 L30 54 Z" fill={c} />
      <path d="M86 26 L100 46 L114 26 L108 24 L100 36 L92 24 Z" fill={SHADE} />
      <path d="M100 46 v30" stroke={SHADE} strokeWidth="3" />
      <circle cx="100" cy="56" r="2" fill={SHADE} />
      <circle cx="100" cy="68" r="2" fill={SHADE} />
      <Print x={114} y={70} w={20} color={c} />
    </Scene>
  );
}

function Hoodie({ c, zip = false }: HoodieProps) {
  return (
    <Scene>
      <path d="M72 44 q0 -30 28 -30 q28 0 28 30 L164 60 L176 150 L156 154 L146 96 L146 184 L54 184 L54 96 L44 154 L24 150 L36 60 Z" fill={c} />
      <path d="M78 46 q2 -22 22 -22 q20 0 22 22 q-8 10 -22 10 q-14 0 -22 -10 Z" fill={SHADE} />
      {zip ? (
        <path d="M100 56 v128" stroke="rgba(0,0,0,0.25)" strokeWidth="2.5" />
      ) : (
        <>
          <path d="M92 56 v22 M108 56 v22" stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeLinecap="round" />
          <path d="M70 140 h60 l-8 30 h-44 Z" fill={SHADE} />
          <Print x={76} y={92} w={48} color={c} />
        </>
      )}
      {zip && <Print x={110} y={74} w={24} color={c} />}
    </Scene>
  );
}

function Jacket({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M78 30 L100 40 L122 30 L164 52 L178 150 L158 154 L148 96 L148 184 L52 184 L52 96 L42 154 L22 150 L36 52 Z" fill={c} />
      <path d="M78 30 L100 40 L122 30 L118 22 L100 30 L82 22 Z" fill={SHADE} />
      <path d="M100 40 v144" stroke="rgba(0,0,0,0.28)" strokeWidth="2.5" />
      {[70, 100, 130, 160].map((y) => (
        <path key={y} d={`M52 ${y} h96`} stroke={SHADE} strokeWidth="2" />
      ))}
      <Print x={112} y={56} w={24} color={c} />
    </Scene>
  );
}

function Shirt({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M72 30 L86 24 L100 38 L114 24 L128 30 L166 52 L180 150 L162 154 L146 90 L146 184 L54 184 L54 90 L38 154 L20 150 L34 52 Z" fill={c} />
      <path d="M86 24 L100 44 L114 24 L110 20 L100 32 L90 20 Z" fill={SHADE} />
      <path d="M100 44 v140" stroke={SHADE} strokeWidth="3" />
      {[60, 80, 100, 120, 140, 160].map((y) => (
        <circle key={y} cx="104" cy={y} r="1.8" fill="rgba(0,0,0,0.3)" />
      ))}
      <rect x="112" y="64" width="20" height="18" fill={SHADE} />
    </Scene>
  );
}

function Shorts({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M50 40 h100 l14 110 h-54 l-10 -60 l-10 60 h-54 Z" fill={c} />
      <rect x="50" y="40" width="100" height="14" fill={SHADE} />
      <path d="M96 54 l4 18 M104 54 l-4 18" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
      <Print x={124} y={118} w={22} color={c} />
    </Scene>
  );
}

function Apron({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M76 20 q24 -16 48 0 l-6 6 q-18 -12 -36 0 Z" fill="#3a3f47" />
      <path d="M76 26 h48 v40 q20 0 26 4 l-6 112 h-88 l-6 -112 q6 -4 26 -4 Z" fill={c} />
      <path d="M50 70 l-24 8 M150 70 l24 8" stroke="#3a3f47" strokeWidth="4" strokeLinecap="round" />
      <rect x="72" y="128" width="56" height="30" fill={SHADE} />
      <Print x={78} y={80} w={44} color={c} />
    </Scene>
  );
}

/* ---------- Headwear ---------- */

function Cap({ c, visor = false }: CapProps) {
  return (
    <Scene>
      <ellipse cx="100" cy="150" rx="70" ry="8" fill={FLOOR} />
      {!visor && <path d="M40 120 q0 -70 60 -70 q60 0 60 70 Z" fill={c} />}
      {!visor && <path d="M100 50 v70 M70 58 q-6 30 -4 62 M130 58 q6 30 4 62" stroke={SHADE} strokeWidth="2" fill="none" />}
      {!visor && <circle cx="100" cy="52" r="5" fill={c} stroke={SHADE} />}
      {visor && <path d="M44 120 q56 -30 112 0" fill="none" stroke={c} strokeWidth="10" />}
      <path d="M30 122 q70 -16 140 0 q-10 22 -70 22 q-60 0 -70 -22 Z" fill={c} />
      <path d="M30 122 q70 -16 140 0" fill="none" stroke={SHADE} strokeWidth="3" />
      {!visor && <Print x={76} y={78} w={48} color={c} />}
      {visor && <Print x={86} y={122} w={28} color={c} />}
    </Scene>
  );
}

function Beanie({ c }: ColorProps) {
  return (
    <Scene>
      <circle cx="100" cy="36" r="14" fill={c} />
      <path d="M44 132 q0 -88 56 -88 q56 0 56 88 Z" fill={c} />
      {[60, 76, 92, 108, 124, 140].map((x) => (
        <path key={x} d={`M${x} 132 q${(100 - x) / 6} -60 ${(100 - x) / 3} -80`} stroke={SHADE} strokeWidth="2" fill="none" />
      ))}
      <rect x="38" y="124" width="124" height="36" rx="6" fill={c} />
      <rect x="38" y="124" width="124" height="36" rx="6" fill={SHADE} />
      <Print x={82} y={132} w={36} color={c} />
    </Scene>
  );
}

/* ---------- Bags ---------- */

function Tote({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M76 66 q0 -40 24 -40 q24 0 24 40" fill="none" stroke="#3a3f47" strokeWidth="6" />
      <path d="M46 64 h108 l-6 116 h-96 Z" fill={c} />
      <Print x={66} y={104} w={68} color={c} />
    </Scene>
  );
}

function Drawstring({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M56 40 h88 l10 140 h-108 Z" fill={c} />
      <path d="M56 40 q44 14 88 0" fill="none" stroke={SHADE} strokeWidth="6" />
      <path d="M60 44 L40 178 M140 44 L160 178" stroke="#3a3f47" strokeWidth="3" />
      <Print x={70} y={96} w={60} color={c} />
    </Scene>
  );
}

function Backpack({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M86 30 q14 -14 28 0" fill="none" stroke="#3a3f47" strokeWidth="5" />
      <rect x="52" y="34" width="96" height="146" rx="26" fill={c} />
      <path d="M52 76 q48 -14 96 0" fill="none" stroke={SHADE} strokeWidth="3" />
      <rect x="66" y="112" width="68" height="52" rx="10" fill={SHADE} />
      <Print x={80} y={86} w={40} color={c} />
    </Scene>
  );
}

function LaptopBag({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M80 70 v-14 a6 6 0 0 1 6 -6 h28 a6 6 0 0 1 6 6 v14" fill="none" stroke="#3a3f47" strokeWidth="6" />
      <rect x="30" y="70" width="140" height="100" rx="8" fill={c} />
      <rect x="30" y="70" width="140" height="22" rx="8" fill={SHADE} />
      <Print x={80} y={114} w={40} color={c} />
    </Scene>
  );
}

function Duffel({ c }: ColorProps) {
  return (
    <Scene>
      <ellipse cx="100" cy="164" rx="80" ry="8" fill={FLOOR} />
      <path d="M70 84 q30 -40 60 0" fill="none" stroke="#3a3f47" strokeWidth="6" />
      <rect x="24" y="80" width="152" height="80" rx="38" fill={c} />
      <path d="M40 92 h120" stroke="rgba(0,0,0,0.25)" strokeWidth="2.5" />
      <rect x="24" y="80" width="26" height="80" rx="13" fill={SHADE} />
      <rect x="150" y="80" width="26" height="80" rx="13" fill={SHADE} />
      <Print x={76} y={108} w={48} color={c} />
    </Scene>
  );
}

/* ---------- Drinkware & gifts ---------- */

function Bottle({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="84" y="18" width="32" height="20" rx="4" fill="#3a3f47" />
      <path d="M76 52 q0 -14 24 -14 q24 0 24 14 v120 a10 10 0 0 1 -10 10 h-28 a10 10 0 0 1 -10 -10 Z" fill={c} />
      <rect x="82" y="56" width="5" height="110" rx="2.5" fill="rgba(255,255,255,0.3)" />
      <Print x={80} y={100} w={40} color={c} />
    </Scene>
  );
}

function Calendar({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="40" y="24" width="120" height="156" fill="#ffffff" />
      <rect x="40" y="24" width="120" height="70" fill={c} />
      <Mark x={78} y={46} w={44} />
      {Array.from({ length: 5 }).map((_, r) =>
        Array.from({ length: 7 }).map((_, col) => (
          <rect key={`${r}-${col}`} x={48 + col * 15.4} y={104 + r * 14} width="12" height="10" fill={r === 2 && col === 3 ? "#ff6600" : "#e2e5e9"} />
        )),
      )}
      <path d="M60 20 v12 M100 20 v12 M140 20 v12" stroke="#3a3f47" strokeWidth="4" strokeLinecap="round" />
    </Scene>
  );
}

function Frame({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="40" y="30" width="120" height="146" fill={c} />
      <rect x="54" y="44" width="92" height="118" fill="#ffffff" />
      <circle cx="100" cy="88" r="20" fill="#07aaf7" />
      <path d="M62 162 q38 -64 76 0 Z" fill="#ff6600" />
    </Scene>
  );
}

function Wristband({ c }: ColorProps) {
  return (
    <Scene>
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i * 24 - 12} ${i * 18 - 6})`}>
          <ellipse cx="100" cy="100" rx="56" ry="34" fill="none" stroke={i ? "#111111" : c} strokeWidth="16" />
        </g>
      ))}
      <text x="112" y="140" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="8" fill="#fff">EMFARSIS</text>
    </Scene>
  );
}

/* ---------- Stationery & print ---------- */

function Letterhead({ c }: ColorProps) {
  return (
    <Scene>
      <g transform="rotate(-6 100 100)">
        <rect x="46" y="20" width="108" height="152" fill="rgba(0,0,0,0.15)" transform="translate(3 5)" />
        <rect x="46" y="20" width="108" height="152" fill="#ffffff" />
        <Mark x={56} y={30} w={30} />
        <rect x="46" y="160" width="108" height="12" fill={c} />
        {[64, 74, 84, 94, 104, 114, 124].map((y) => (
          <rect key={y} x="58" y={y} width={y === 124 ? 50 : 84} height="4" rx="2" fill="#e2e5e9" />
        ))}
      </g>
    </Scene>
  );
}

function Envelope({ c }: ColorProps) {
  return (
    <Scene>
      <g transform="rotate(-4 100 100)">
        <rect x="24" y="56" width="152" height="96" fill="rgba(0,0,0,0.15)" transform="translate(3 5)" />
        <rect x="24" y="56" width="152" height="96" fill="#ffffff" />
        <path d="M24 56 l76 52 l76 -52" fill="none" stroke="#e2e5e9" strokeWidth="2" />
        <Mark x={34} y={124} w={28} />
        <rect x="24" y="148" width="152" height="4" fill={c} />
      </g>
    </Scene>
  );
}

function Notepad({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="50" y="30" width="100" height="146" rx="4" fill={c} />
      <rect x="56" y="38" width="88" height="132" fill="#ffffff" />
      {[50, 62, 74, 86, 98, 110, 122, 134, 146, 158].map((y) => (
        <path key={y} d={`M62 ${y} h76`} stroke="#e2e5e9" strokeWidth="1.5" />
      ))}
      {[64, 80, 96, 112, 128].map((x) => (
        <rect key={x} x={x} y="24" width="6" height="16" rx="3" fill="#3a3f47" />
      ))}
      <Mark x={110} y={150} w={26} />
    </Scene>
  );
}

function IdCard({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M100 10 v40" stroke={c} strokeWidth="8" />
      <rect x="62" y="48" width="76" height="116" rx="8" fill="#ffffff" stroke="#e2e5e9" />
      <rect x="62" y="48" width="76" height="26" rx="8" fill={c} />
      <rect x="88" y="56" width="24" height="5" rx="2.5" fill="rgba(255,255,255,0.7)" />
      <circle cx="100" cy="100" r="16" fill="#e2e5e9" />
      <rect x="76" y="124" width="48" height="6" rx="3" fill="#111" />
      <rect x="84" y="136" width="32" height="4" rx="2" fill="#c7ccd3" />
      <Mark x={88} y={146} w={24} />
    </Scene>
  );
}

function Booklet({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M100 52 q-34 -14 -76 -6 v112 q42 -8 76 6 Z" fill="#ffffff" />
      <path d="M100 52 q34 -14 76 -6 v112 q-42 -8 -76 6 Z" fill="#f2f4f6" />
      <path d="M100 52 v112" stroke="#c7ccd3" strokeWidth="2" />
      <rect x="36" y="62" width="52" height="40" fill={c} />
      {[112, 122, 132].map((y) => (
        <rect key={y} x="36" y={y} width="50" height="4" rx="2" fill="#c7ccd3" />
      ))}
      {[66, 76, 86, 96, 106, 116, 126].map((y) => (
        <rect key={y} x="112" y={y} width="52" height="4" rx="2" fill="#c7ccd3" />
      ))}
    </Scene>
  );
}

function Poster({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="50" y="18" width="100" height="148" fill="rgba(0,0,0,0.18)" transform="translate(3 6)" />
      <rect x="50" y="18" width="100" height="148" fill={c} />
      <text x="62" y="62" fontFamily={DISPLAY} fontWeight="700" fontSize="18" fill="#fff">BIG</text>
      <text x="62" y="84" fontFamily={DISPLAY} fontWeight="700" fontSize="18" fill="#fff">SALE</text>
      <rect x="62" y="98" width="76" height="40" fill="rgba(255,255,255,0.25)" />
      <Print x={62} y={146} w={24} color={c} />
    </Scene>
  );
}

function Banner({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M14 66 h172 v68 h-172 Z" fill={c} />
      {[[20, 72], [180, 72], [20, 128], [180, 128], [100, 72], [100, 128]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#ffffff" stroke="#3a3f47" />
      ))}
      <text x="100" y="108" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="16" fill="#fff">NOW OPEN</text>
      <path d="M20 72 L6 40 M180 72 L194 40" stroke="#c7ccd3" strokeWidth="1.5" />
    </Scene>
  );
}

function Sign({ c }: ColorProps) {
  return (
    <Scene>
      <rect x="56" y="110" width="6" height="74" fill="#3a3f47" />
      <rect x="138" y="110" width="6" height="74" fill="#3a3f47" />
      <rect x="30" y="40" width="140" height="80" rx="4" fill={c} />
      <rect x="36" y="46" width="128" height="68" rx="2" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
      <Print x={56} y={58} w={40} color={c} />
      <text x="100" y="104" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="12" fill={isLight(c) ? "#111" : "#fff"}>MAAME&apos;S SHOP</text>
    </Scene>
  );
}

function LabelRoll({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M100 136 h80 v30 h-80" fill="#ffffff" />
      {[110, 140].map((x) => (
        <circle key={x} cx={x + 12} cy="151" r="11" fill={c} />
      ))}
      <circle cx="80" cy="110" r="62" fill="#ffffff" stroke="#e2e5e9" strokeWidth="2" />
      <circle cx="80" cy="110" r="22" fill="#e2e5e9" />
      <circle cx="80" cy="110" r="14" fill="#c7ccd3" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <circle key={i} cx={80 + Math.cos(a) * 44} cy={110 + Math.sin(a) * 44} r="10" fill={c} />;
      })}
    </Scene>
  );
}

function Pen({ c }: ColorProps) {
  return (
    <Scene>
      {[-20, 0, 20].map((r, i) => (
        <g key={r} transform={`rotate(${r - 40} 100 100)`}>
          <rect x="30" y={96 - 2} width="124" height="12" rx="6" fill={i === 1 ? c : i ? "#111111" : "#ffffff"} stroke="#e2e5e9" strokeWidth={i === 2 ? 0 : 0} />
          <path d="M154 94 l16 6 -16 6 Z" fill="#c7ccd3" />
          <rect x="44" y="92" width="34" height="3" fill="#c7ccd3" />
        </g>
      ))}
    </Scene>
  );
}

function Lanyard({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M58 14 L92 132 M142 14 L108 132" stroke={c} strokeWidth="12" strokeLinecap="round" />
      <text x="0" y="0" fontFamily={DISPLAY} fontWeight="700" fontSize="6" fill="#fff" transform="translate(66 40) rotate(73)">EMFARSIS EMFARSIS</text>
      <rect x="94" y="128" width="12" height="16" rx="3" fill="#c7ccd3" />
      <rect x="72" y="142" width="56" height="44" rx="6" fill="#ffffff" stroke="#e2e5e9" />
      <Mark x={86} y={152} w={28} />
    </Scene>
  );
}

function Umbrella({ c }: ColorProps) {
  return (
    <Scene>
      <path d="M100 30 v130 q0 16 -14 16 q-12 0 -12 -12" fill="none" stroke="#3a3f47" strokeWidth="5" strokeLinecap="round" />
      <path d="M20 104 q80 -110 160 0 q-20 -14 -40 0 q-20 -14 -40 0 q-20 -14 -40 0 q-20 -14 -40 0 Z" fill={c} />
      <path d="M100 30 q-24 30 -20 74 M100 30 q24 30 20 74" stroke={SHADE} strokeWidth="2" fill="none" />
      <Print x={84} y={66} w={32} color={c} />
    </Scene>
  );
}

export default function ProductArt({ kind, color = "#ffffff" }: ProductArtProps) {
  switch (kind) {
    case "tee":
      return <TeeArt fill={color} />;
    case "tank":
      return <Tank c={color} />;
    case "polo":
      return <Polo c={color} />;
    case "hoodie":
      return <Hoodie c={color} />;
    case "jacket":
      return <Jacket c={color} />;
    case "shirt":
      return <Shirt c={color} />;
    case "shorts":
      return <Shorts c={color} />;
    case "apron":
      return <Apron c={color} />;
    case "cap":
      return <Cap c={color} />;
    case "visor":
      return <Cap c={color} visor />;
    case "beanie":
      return <Beanie c={color} />;
    case "tote":
      return <Tote c={color} />;
    case "drawstring":
      return <Drawstring c={color} />;
    case "backpack":
      return <Backpack c={color} />;
    case "laptop-bag":
      return <LaptopBag c={color} />;
    case "duffel":
      return <Duffel c={color} />;
    case "mug":
      return <MugArt body={color} />;
    case "bottle":
      return <Bottle c={color} />;
    case "cards":
      return <BusinessCardsArt />;
    case "letterhead":
      return <Letterhead c={color} />;
    case "envelope":
      return <Envelope c={color} />;
    case "notepad":
      return <Notepad c={color} />;
    case "id-card":
      return <IdCard c={color} />;
    case "flyers":
      return <FlyerStackArt />;
    case "brochure":
      return <FlyersArt />;
    case "booklet":
      return <Booklet c={color} />;
    case "poster":
      return <Poster c={color} />;
    case "rollup":
      return <BannerArt />;
    case "banner":
      return <Banner c={color} />;
    case "sign":
      return <Sign c={color} />;
    case "stickers":
      return <StickersArt />;
    case "label-roll":
      return <LabelRoll c={color} />;
    case "pen":
      return <Pen c={color} />;
    case "lanyard":
      return <Lanyard c={color} />;
    case "umbrella":
      return <Umbrella c={color} />;
    case "calendar":
      return <Calendar c={color} />;
    case "frame":
      return <Frame c={color} />;
    case "wristband":
      return <Wristband c={color} />;
    case "deals":
      return <DealsArt />;
    case "promo-items":
      return <PromoItemsArt />;
    case "logo":
      return <LogoArt />;
    case "social":
      return <SocialArt />;
    case "web":
      return <WebArt />;
  }
}

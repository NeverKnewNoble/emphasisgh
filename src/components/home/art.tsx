/* Shared product illustrations: stand-ins until product photography is ready */

import type { MugArtProps, MugProps, SceneProps, TeeArtProps, TeeProps } from "@/types/art";

const TEE_PATH =
  "M62 34 L86 24 Q100 40 114 24 L138 34 L182 58 L168 94 L148 86 L148 226 L52 226 L52 86 L32 94 L18 58 Z";

export function Tee({ fill, print, x, rotate = 0, scale = 1 }: TeeProps) {
  return (
    <g transform={`translate(${x} 0) rotate(${rotate} 100 0) scale(${scale})`}>
      {/* hanger */}
      <path
        d="M100 2 q10 0 10 9 q0 7 -10 11 L38 46 M100 22 L162 46"
        fill="none"
        stroke="#3a3f47"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d={TEE_PATH} fill={fill} />
      {/* collar + seam shading */}
      <path d="M86 24 Q100 44 114 24" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="3" />
      <path d="M52 86 L52 226 M148 86 L148 226" stroke="rgba(0,0,0,0.06)" strokeWidth="6" />
      {print === "mark" && (
        <image href="/brand/emfarsis-wordmark.svg" x="66" y="80" width="68" height="32" />
      )}
      {print === "type" && (
        <text
          x="100"
          y="112"
          textAnchor="middle"
          fontFamily="var(--font-sharp-sans)"
          fontWeight="700"
          fontSize="15"
          fill="#ffffff"
        >
          TEAM ACCRA
        </text>
      )}
    </g>
  );
}

export function Mug({ x, y, body, scale = 1, children }: MugProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="70" cy="168" rx="78" ry="10" fill="rgba(17,17,17,0.18)" />
      <path
        d="M128 50 h14 a28 28 0 0 1 0 72 h-14"
        fill="none"
        stroke={body}
        strokeWidth="14"
      />
      <path d="M0 20 h140 v136 a12 12 0 0 1 -12 12 h-116 a12 12 0 0 1 -12 -12 Z" fill={body} />
      <ellipse cx="70" cy="20" rx="70" ry="10" fill="rgba(0,0,0,0.18)" />
      <rect x="10" y="30" width="8" height="128" rx="4" fill="rgba(255,255,255,0.25)" />
      {children}
    </g>
  );
}

/* ---------- Square product scenes (viewBox 0 0 200 200) ---------- */

const LOGO = "/brand/emfarsis-wordmark.svg";
const DISPLAY = "var(--font-sharp-sans)";
const SHADOW = "rgba(0,0,0,0.28)";

function Scene({ children }: SceneProps) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
      {children}
    </svg>
  );
}

export function DealsArt() {
  return (
    <Scene>
      <g transform="rotate(-32 100 100)">
        <path d="M44 72 h86 l34 28 -34 28 h-86 a10 10 0 0 1 -10 -10 v-36 a10 10 0 0 1 10 -10 Z" fill="#ffffff" />
        <circle cx="136" cy="100" r="7" fill="#ff6600" />
        <text x="80" y="114" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="40" fill="#ff6600">%</text>
      </g>
    </Scene>
  );
}

export function BusinessCardsArt() {
  return (
    <Scene>
      <g transform="rotate(10 120 96)">
        <rect x="72" y="62" width="104" height="66" rx="2" fill={SHADOW} transform="translate(3 6)" />
        <rect x="72" y="62" width="104" height="66" rx="2" fill="#07aaf7" />
        <image href={LOGO} x="104" y="80" width="40" height="19" style={{ filter: "brightness(0) invert(1)" }} />
      </g>
      <g transform="rotate(-8 80 120)">
        <rect x="26" y="88" width="104" height="66" rx="2" fill={SHADOW} transform="translate(3 6)" />
        <rect x="26" y="88" width="104" height="66" rx="2" fill="#ffffff" />
        <image href={LOGO} x="34" y="96" width="26" height="12" />
        <text x="34" y="136" fontFamily={DISPLAY} fontWeight="600" fontSize="8" fill="#111">Kofi Asante</text>
        <text x="34" y="146" fontSize="5.5" fill="#5a6070">Director · Osu, Accra</text>
      </g>
    </Scene>
  );
}

export function FlyersArt() {
  return (
    <Scene>
      {/* tri-fold brochure, slightly open */}
      <path d="M40 52 l40 -8 v120 l-40 8 Z" fill="#e2e5e9" />
      <path d="M80 44 l40 8 v120 l-40 -8 Z" fill="#ffffff" />
      <path d="M120 52 l40 -8 v120 l-40 8 Z" fill="#07aaf7" />
      <path d="M126 74 l28 -6 v10 l-28 6 Z" fill="#ffffff" />
      <path d="M126 92 l22 -4.5 v4 l-22 4.5 Z M126 102 l26 -5.3 v4 l-26 5.3 Z" fill="rgba(255,255,255,0.7)" />
      <rect x="88" y="62" width="24" height="28" fill="#ff6600" />
      <path d="M88 100 h24 M88 108 h20 M88 116 h24 M88 124 h16" stroke="#c7ccd3" strokeWidth="3" />
      <path d="M48 70 h24 M48 78 h20 M48 86 h24" stroke="#b9bfc7" strokeWidth="3" transform="skewY(-11) translate(0 15)" />
    </Scene>
  );
}

export function BannerArt() {
  return (
    <Scene>
      {/* roll-up banner stand */}
      <rect x="66" y="22" width="68" height="146" fill="#ff6600" />
      <rect x="66" y="22" width="68" height="4" fill="#3a3f47" />
      <image href={LOGO} x="78" y="40" width="44" height="21" style={{ filter: "brightness(0) invert(1)" }} />
      <text x="100" y="92" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="11" fill="#fff">GRAND</text>
      <text x="100" y="106" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="11" fill="#fff">OPENING</text>
      <rect x="76" y="118" width="48" height="34" fill="#111" />
      <rect x="58" y="166" width="84" height="10" rx="3" fill="#c7ccd3" />
      <path d="M64 176 l-8 6 M136 176 l8 6" stroke="#c7ccd3" strokeWidth="3" strokeLinecap="round" />
    </Scene>
  );
}

export function TeeArt({ fill = "#ffffff" }: TeeArtProps) {
  return (
    <Scene>
      <g transform="translate(28 14) scale(0.72)">
        <Tee x={0} fill={fill} print="mark" />
      </g>
    </Scene>
  );
}

export function MugArt({ body = "#ffffff" }: MugArtProps) {
  return (
    <Scene>
      <Mug x={36} y={22} body={body} scale={0.86}>
        <image href={LOGO} x="22" y="70" width="96" height="45" />
      </Mug>
    </Scene>
  );
}

export function StickersArt() {
  return (
    <Scene>
      {/* kiss-cut sticker sheet */}
      <g transform="rotate(-6 100 100)">
        <rect x="44" y="30" width="112" height="144" rx="4" fill={SHADOW} transform="translate(3 6)" />
        <rect x="44" y="30" width="112" height="144" rx="4" fill="#ffffff" />
        {[0, 1].map((col) =>
          [0, 1, 2].map((row) => {
            const cx = 74 + col * 52;
            const cy = 56 + row * 46;
            return (
              <g key={`${col}-${row}`}>
                <circle cx={cx} cy={cy} r="20" fill={(col + row) % 2 ? "#111111" : "#07aaf7"} />
                <circle cx={cx} cy={cy} r="20" fill="none" stroke="#e2e5e9" strokeWidth="1" strokeDasharray="2 2" />
                <image href={LOGO} x={cx - 13} y={cy - 6} width="26" height="12" />
              </g>
            );
          }),
        )}
      </g>
    </Scene>
  );
}

export function PromoItemsArt() {
  return (
    <Scene>
      {/* tote bag + pen */}
      <path d="M78 64 q0 -30 22 -30 q22 0 22 30" fill="none" stroke="#d9cdb4" strokeWidth="6" />
      <path d="M48 62 h104 l-6 112 h-92 Z" fill="#efe6d2" />
      <image href={LOGO} x="66" y="100" width="68" height="32" />
      <g transform="rotate(-38 150 150)">
        <rect x="120" y="146" width="70" height="9" rx="4.5" fill="#07aaf7" />
        <path d="M190 146 l10 4.5 -10 4.5 Z" fill="#111" />
      </g>
    </Scene>
  );
}

export function LogoArt() {
  return (
    <Scene>
      {/* the mark on a designer's construction grid */}
      <g stroke="rgba(255,255,255,0.18)" strokeWidth="1" fill="none">
        <circle cx="100" cy="100" r="62" />
        <circle cx="100" cy="100" r="40" />
        <path d="M20 100 h160 M100 20 v160 M38 38 l124 124 M162 38 l-124 124" />
      </g>
      <image href={LOGO} x="42" y="72" width="116" height="55" />
      <g fill="#07aaf7">
        <rect x="38" y="70" width="5" height="5" />
        <rect x="157" y="70" width="5" height="5" />
        <rect x="38" y="124" width="5" height="5" />
        <rect x="157" y="124" width="5" height="5" />
      </g>
    </Scene>
  );
}

export function SocialArt() {
  return (
    <Scene>
      <rect x="62" y="20" width="76" height="160" rx="12" fill="#2a2e35" />
      <rect x="66" y="30" width="68" height="140" rx="6" fill="#ffffff" />
      <circle cx="76" cy="40" r="5" fill="#ff6600" />
      <rect x="85" y="37" width="30" height="5" rx="2.5" fill="#e2e5e9" />
      <rect x="66" y="50" width="68" height="68" fill="#07aaf7" />
      <text x="100" y="82" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="11" fill="#fff">NEW</text>
      <text x="100" y="96" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="11" fill="#fff">MENU</text>
      <path d="M72 128 a4 4 0 0 1 7 -2.5 a4 4 0 0 1 7 2.5 c0 4 -7 8 -7 8 s-7 -4 -7 -8Z" fill="#ff6600" />
      <rect x="72" y="144" width="50" height="4" rx="2" fill="#e2e5e9" />
      <rect x="72" y="153" width="36" height="4" rx="2" fill="#e2e5e9" />
    </Scene>
  );
}

export function WebArt() {
  return (
    <Scene>
      <rect x="22" y="42" width="156" height="116" rx="6" fill="#ffffff" />
      <path d="M22 48 a6 6 0 0 1 6 -6 h144 a6 6 0 0 1 6 6 v10 h-156 Z" fill="#2a2e35" />
      <circle cx="32" cy="50" r="2.5" fill="#ff6600" />
      <circle cx="40" cy="50" r="2.5" fill="#f2f4f6" />
      <circle cx="48" cy="50" r="2.5" fill="#07aaf7" />
      <rect x="34" y="70" width="70" height="9" rx="2" fill="#111" />
      <rect x="34" y="84" width="56" height="5" rx="2" fill="#c7ccd3" />
      <rect x="34" y="94" width="62" height="5" rx="2" fill="#c7ccd3" />
      <rect x="34" y="108" width="34" height="11" rx="5.5" fill="#07aaf7" />
      <rect x="114" y="68" width="52" height="56" rx="3" fill="#ff6600" />
      <rect x="34" y="132" width="40" height="16" rx="2" fill="#f2f4f6" />
      <rect x="80" y="132" width="40" height="16" rx="2" fill="#f2f4f6" />
      <rect x="126" y="132" width="40" height="16" rx="2" fill="#f2f4f6" />
    </Scene>
  );
}

export function FlyerStackArt() {
  return (
    <Scene>
      {/* fanned A5 flyers */}
      {[
        { r: -14, fill: "#111111" },
        { r: -4, fill: "#ff6600" },
        { r: 8, fill: "#ffffff" },
      ].map((f, i) => (
        <g key={i} transform={`rotate(${f.r} 100 170)`}>
          <rect x="58" y="34" width="84" height="120" fill={SHADOW} transform="translate(2 5)" />
          <rect x="58" y="34" width="84" height="120" fill={f.fill} />
        </g>
      ))}
      <g transform="rotate(8 100 170)">
        <rect x="66" y="44" width="68" height="44" fill="#07aaf7" />
        <text x="66" y="104" fontFamily={DISPLAY} fontWeight="700" fontSize="10" fill="#111">Easter</text>
        <text x="66" y="116" fontFamily={DISPLAY} fontWeight="700" fontSize="10" fill="#111">Convention</text>
        <path d="M66 128 h50 M66 135 h40" stroke="#c7ccd3" strokeWidth="3" />
        <image href={LOGO} x="112" y="138" width="20" height="9" />
      </g>
    </Scene>
  );
}

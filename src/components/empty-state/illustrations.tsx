/* Drawings for the empty screens, all in the EMFARSIS palette */

const art = "mx-auto h-40 w-auto";

/* Kraft paper shopping bag with the mark */
export function BagArt() {
  return (
    <svg viewBox="0 0 200 200" className={art}>
      <path d="M40 34 l-10 -10 M28 50 l-14 -2 M160 166 l12 10 M172 150 l14 2" stroke="#111" strokeWidth="3" strokeLinecap="round" />
      <path d="M78 64 q0 -36 22 -36 q22 0 22 36" fill="none" stroke="#a98455" strokeWidth="5" />
      <g transform="rotate(-6 100 120)">
        <path d="M48 62 h104 l8 116 h-120 Z" fill="#c9a678" />
        <path d="M48 62 h104 l2 14 h-108 Z" fill="#b8925f" />
        <image href="/brand/emfarsis-wordmark.svg" x="64" y="104" width="72" height="34" />
      </g>
    </svg>
  );
}

/* Three product cards, the middle one tagged with a heart */
export function BoardArt() {
  return (
    <svg viewBox="0 0 240 170" className={art}>
      <g transform="rotate(-8 60 90)">
        <rect x="26" y="40" width="68" height="88" rx="6" fill="#fff" stroke="#111" strokeOpacity=".12" />
        <rect x="36" y="50" width="48" height="44" rx="3" fill="#07aaf7" opacity=".25" />
        <rect x="36" y="104" width="34" height="5" rx="2.5" fill="#111" opacity=".25" />
        <rect x="36" y="114" width="22" height="5" rx="2.5" fill="#111" opacity=".12" />
      </g>
      <g transform="rotate(7 180 90)">
        <rect x="146" y="40" width="68" height="88" rx="6" fill="#fff" stroke="#111" strokeOpacity=".12" />
        <rect x="156" y="50" width="48" height="44" rx="3" fill="#ff6600" opacity=".22" />
        <rect x="156" y="104" width="34" height="5" rx="2.5" fill="#111" opacity=".25" />
        <rect x="156" y="114" width="22" height="5" rx="2.5" fill="#111" opacity=".12" />
      </g>
      <rect x="82" y="22" width="76" height="100" rx="7" fill="#fff" stroke="#111" strokeOpacity=".16" />
      <rect x="92" y="32" width="56" height="52" rx="4" fill="#f2f4f6" />
      <image href="/brand/emfarsis-wordmark.svg" x="98" y="47" width="44" height="21" />
      <rect x="92" y="94" width="40" height="6" rx="3" fill="#111" opacity=".3" />
      <rect x="92" y="105" width="26" height="6" rx="3" fill="#111" opacity=".14" />
      <circle cx="156" cy="26" r="17" fill="#ff6600" />
      <path d="M156 35s-8-5-8-11a4.4 4.4 0 0 1 8-2.6 4.4 4.4 0 0 1 8 2.6c0 6-8 11-8 11Z" fill="#fff" />
    </svg>
  );
}

/* Open shipping box with an empty order slip */
export function BoxArt() {
  return (
    <svg viewBox="0 0 240 180" className={art}>
      <path d="M44 30 l-10 -9 M36 48 l-13 -2 M198 30 l10 -9 M206 48 l13 -2" stroke="#111" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 78 L120 58 L180 78 L120 98 Z" fill="#b8925f" />
      <g transform="rotate(-6 120 60)">
        <rect x="96" y="20" width="52" height="64" rx="4" fill="#fff" stroke="#111" strokeOpacity=".15" />
        <rect x="104" y="30" width="28" height="5" rx="2.5" fill="#07aaf7" />
        <rect x="104" y="42" width="36" height="4" rx="2" fill="#111" opacity=".15" />
        <rect x="104" y="51" width="30" height="4" rx="2" fill="#111" opacity=".15" />
        <rect x="104" y="60" width="20" height="4" rx="2" fill="#111" opacity=".15" />
      </g>
      <path d="M60 78 L120 98 L120 166 L60 144 Z" fill="#c9a678" />
      <path d="M180 78 L120 98 L120 166 L180 144 Z" fill="#b8925f" />
      <path d="M60 78 L34 98 L94 120 L120 98 Z" fill="#d8b98d" />
      <path d="M180 78 L206 98 L146 120 L120 98 Z" fill="#c9a678" />
      <image href="/brand/emfarsis-wordmark.svg" x="132" y="112" width="40" height="19" transform="skewY(-18) translate(0 46)" />
    </svg>
  );
}

/* Artboard on an easel with a pen and colour chips */
export function CanvasArt() {
  return (
    <svg viewBox="0 0 240 180" className={art}>
      <path d="M92 150 L80 176 M148 150 L160 176" stroke="#111" strokeWidth="4" strokeLinecap="round" />
      <rect x="54" y="18" width="132" height="132" rx="8" fill="#fff" stroke="#111" strokeOpacity=".14" />
      <rect x="68" y="32" width="104" height="104" rx="4" fill="none" stroke="#07aaf7" strokeWidth="2" strokeDasharray="6 6" />
      <path d="M104 84 h32 M120 68 v32" stroke="#07aaf7" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(38 186 120)">
        <rect x="178" y="70" width="14" height="70" rx="3" fill="#ff6600" />
        <path d="M178 140 h14 l-7 14 Z" fill="#111" />
      </g>
      <circle cx="40" cy="60" r="10" fill="#07aaf7" />
      <circle cx="34" cy="86" r="10" fill="#ff6600" />
      <circle cx="42" cy="112" r="10" fill="#111" />
    </svg>
  );
}

/* Account card with a key, for pages that need signing in */
export function KeyArt() {
  return (
    <svg viewBox="0 0 240 170" className={art}>
      <rect x="48" y="30" width="144" height="100" rx="10" fill="#fff" stroke="#111" strokeOpacity=".15" />
      <rect x="48" y="30" width="144" height="24" rx="10" fill="#07aaf7" />
      <rect x="48" y="44" width="144" height="10" fill="#07aaf7" />
      <circle cx="84" cy="88" r="18" fill="#f2f4f6" />
      <circle cx="84" cy="83" r="7" fill="#111" opacity=".3" />
      <path d="M71 101 a13 10 0 0 1 26 0" fill="#111" opacity=".3" />
      <rect x="114" y="74" width="56" height="7" rx="3.5" fill="#111" opacity=".3" />
      <rect x="114" y="88" width="40" height="7" rx="3.5" fill="#111" opacity=".14" />
      <g transform="rotate(-24 182 128)">
        <circle cx="182" cy="128" r="16" fill="#ff6600" />
        <circle cx="182" cy="128" r="6" fill="#fff" />
        <path d="M198 128 h34 v10 M220 128 v8" stroke="#ff6600" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

/* Price tag on a blank product card, for an empty catalogue */
export function TagArt() {
  return (
    <svg viewBox="0 0 240 170" className={art}>
      <rect x="62" y="24" width="96" height="122" rx="8" fill="#fff" stroke="#111" strokeOpacity=".15" />
      <rect x="74" y="36" width="72" height="62" rx="4" fill="#f2f4f6" />
      <path d="M100 67h20M110 57v20" stroke="#07aaf7" strokeWidth="3" strokeLinecap="round" />
      <rect x="74" y="108" width="50" height="7" rx="3.5" fill="#111" opacity=".25" />
      <rect x="74" y="121" width="32" height="7" rx="3.5" fill="#111" opacity=".12" />
      <g transform="rotate(18 170 104)">
        <path d="M150 84h36l14 20-14 20h-36Z" fill="#ff6600" />
        <circle cx="187" cy="104" r="4" fill="#fff" />
        <rect x="158" y="99" width="20" height="4" rx="2" fill="#fff" opacity=".8" />
        <rect x="158" y="107" width="13" height="4" rx="2" fill="#fff" opacity=".6" />
      </g>
    </svg>
  );
}

/* Three stacked folders, for empty categories */
export function FoldersArt() {
  return (
    <svg viewBox="0 0 240 170" className={art}>
      <path d="M58 46h34l8 10h82a6 6 0 0 1 6 6v74a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6Z" fill="#07aaf7" opacity=".3" transform="translate(-14 -14)" />
      <path d="M58 46h34l8 10h82a6 6 0 0 1 6 6v74a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6Z" fill="#ff6600" opacity=".35" transform="translate(-7 -7)" />
      <path d="M58 46h34l8 10h82a6 6 0 0 1 6 6v74a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6Z" fill="#fff" stroke="#111" strokeOpacity=".15" />
      <image href="/brand/emfarsis-wordmark.svg" x="96" y="84" width="56" height="26" />
    </svg>
  );
}

/* Fan of swatches, for empty variations */
export function SwatchArt() {
  const chips = ["#07aaf7", "#ff6600", "#111111", "#f5c400", "#ffffff"];
  return (
    <svg viewBox="0 0 240 170" className={art}>
      {chips.map((c, i) => (
        <g key={c} transform={`rotate(${-36 + i * 18} 120 150)`}>
          <rect x="104" y="28" width="32" height="122" rx="6" fill={c} stroke="#111" strokeOpacity=".15" />
          <rect x="110" y="124" width="20" height="4" rx="2" fill={c === "#111111" ? "#fff" : "#111"} opacity=".35" />
        </g>
      ))}
      <circle cx="120" cy="140" r="5" fill="#fff" stroke="#111" strokeOpacity=".3" />
    </svg>
  );
}

/* Magnifier over an empty list, for filters with no matches */
export function SearchArt() {
  return (
    <svg viewBox="0 0 240 170" className={art}>
      <rect x="44" y="30" width="120" height="16" rx="5" fill="#111" opacity=".08" />
      <rect x="44" y="58" width="120" height="16" rx="5" fill="#111" opacity=".08" />
      <rect x="44" y="86" width="84" height="16" rx="5" fill="#111" opacity=".08" />
      <circle cx="152" cy="98" r="30" fill="#fff" stroke="#111" strokeWidth="6" />
      <path d="M174 120l26 26" stroke="#111" strokeWidth="10" strokeLinecap="round" />
      <path d="M140 98h24" stroke="#ff6600" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

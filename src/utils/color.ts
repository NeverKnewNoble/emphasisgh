const LIGHT_COLOURS = ["#ffffff", "#f2f4f6", "#efe6d2", "#e2e5e9"];

/* Light products get the full-colour brand mark; dark ones get it in white */
export const isLight = (colour: string) => LIGHT_COLOURS.includes(colour.toLowerCase());

const INK = "#111111";
const WHITE = "#ffffff";

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/* WCAG relative luminance of red, green and blue (0 to 255) */
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number[], b: number[]) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

/* Words over a photo shaded with one colour ("#rrggbb"): white or ink, whichever reads better on the
   colour, and the shade's strength in %. The strength is the least that keeps the words at 4.5:1 over
   the worst pixel the photo can have: white under white words, black under ink ones. */
export function wordsOn(fill: string) {
  const colour = channels(fill);
  const light = contrast(channels(WHITE), colour) >= contrast(channels(INK), colour);
  const words = channels(light ? WHITE : INK);
  const pixel = light ? 255 : 0;
  let strength = 75;
  while (strength < 100 && contrast(words, colour.map((c) => (c * strength + pixel * (100 - strength)) / 100)) < 4.5) strength++;
  return { light, strength };
}

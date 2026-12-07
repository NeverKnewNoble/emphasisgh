const LIGHT_COLOURS = ["#ffffff", "#f2f4f6", "#efe6d2", "#e2e5e9"];

/* Light products get the full-colour brand mark; dark ones get it in white */
export const isLight = (colour: string) => LIGHT_COLOURS.includes(colour.toLowerCase());

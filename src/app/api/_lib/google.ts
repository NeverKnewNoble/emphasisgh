/* Google sign-in is on when both values are set; the sign-in pages show the button only then */
export const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

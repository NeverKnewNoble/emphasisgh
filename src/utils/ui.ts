/* Shared class strings for links and buttons */

export const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export const primaryButton = `inline-flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-ink-soft ${focus}`;

export const ghostButton = `inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 bg-white px-6 py-3 text-[15px] font-semibold transition-colors hover:border-ink ${focus}`;

export const orangeButton = `inline-flex items-center justify-center gap-2 rounded-full bg-orange px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#e65c00] ${focus}`;

export const textLink = `rounded-sm font-semibold text-cyan-ink underline-offset-4 hover:underline ${focus}`;

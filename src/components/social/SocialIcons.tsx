"use client";

import { useSiteContent } from "@/hooks/useSiteContent";
import type { SocialIconsProps } from "@/types/home";
import { NETWORK_NAMES, SocialGlyph } from "./SocialGlyph";

/* Social media icon links, from the site content the admin edits; empty addresses are skipped */
export default function SocialIcons({ tone = "dark", className = "" }: SocialIconsProps) {
  const socials = useSiteContent().socials.filter((s) => s.url.trim());
  if (!socials.length) return null;

  const look =
    tone === "dark"
      ? "border-white/20 text-white/80 hover:border-white hover:bg-white hover:text-ink"
      : "border-line text-ink hover:border-ink hover:bg-ink hover:text-white";

  return (
    <ul className={`flex flex-wrap gap-2.5 ${className}`} aria-label="EMFARSIS on social media">
      {socials.map((s) => (
        <li key={s.network}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${NETWORK_NAMES[s.network]} (opens in a new tab)`}
            className={`grid size-11 place-items-center rounded-full border transition-[color,background-color,border-color,translate] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan ${look}`}
          >
            <SocialGlyph network={s.network} />
          </a>
        </li>
      ))}
    </ul>
  );
}

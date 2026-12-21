import type { HeroBannerSlide, HeroSlide } from "@/types/home";

/* Shared by the slide tiles and the slide page */

export const ACCENTS: { id: HeroBannerSlide["accent"]; label: string; swatch: string }[] = [
  { id: "cyan", label: "Blue", swatch: "#07aaf7" },
  { id: "orange", label: "Orange", swatch: "#ff6600" },
  { id: "ink", label: "Black", swatch: "#1c1e22" },
];

export const ACCENT_BG: Record<HeroBannerSlide["accent"], string> = { cyan: "bg-cyan", orange: "bg-orange", ink: "bg-ink" };

export const slideName = (s: HeroSlide) =>
  s.kind === "showcase" ? "Shirt showcase (try your logo)" : s.kind === "image" ? s.alt?.trim() || "Picture slide" : s.title || "New slide";

export const slideKindLabel = (s: HeroSlide) => (s.kind === "image" ? "Picture slide" : s.kind === "banner" ? "Text slide" : "Shirt showcase");

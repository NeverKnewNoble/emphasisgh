import type { ColorDotsProps } from "@/types/site";

/* The colours a product comes in, as small dots under its card ("+3" when there are more) */
export default function ColorDots({ colors, max = 6 }: ColorDotsProps) {
  if (colors.length < 2) return null;
  const shown = colors.slice(0, max);
  const more = colors.length - shown.length;
  return (
    <p className="mt-2 flex items-center gap-1.5">
      <span className="sr-only">{colors.length} colours: {colors.map((c) => c.name).join(", ")}</span>
      {shown.map((c) => (
        <span key={c.id} aria-hidden title={c.name} className="size-4 rounded-full ring-1 ring-ink/20 ring-inset" style={{ backgroundColor: c.hex }} />
      ))}
      {more > 0 && (
        <span aria-hidden className="text-[13px] font-semibold text-graphite">
          +{more}
        </span>
      )}
    </p>
  );
}

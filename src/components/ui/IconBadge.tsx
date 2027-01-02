import type { IconBadgeProps } from "@/types/site";
import ProductIcon from "./ProductIcon";

const glass = "bg-ink/40 text-white ring-1 ring-white/30 backdrop-blur-md";
const light = "bg-white/60 text-ink ring-1 ring-ink/30";

/* A product icon on frosted glass, for use over a header photo.
   md: a square tile with the label underneath; sm: a pill with the label beside the icon */
export default function IconBadge({ kind, label, size = "md", ink = false }: IconBadgeProps) {
  if (size === "sm") {
    return (
      <span className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-2 text-[14px] font-medium ${ink ? light : glass}`}>
        <span className={`grid size-8 place-items-center rounded-full ${ink ? "bg-ink/10" : "bg-white/15"}`}>
          <ProductIcon kind={kind} size={18} strokeWidth={1.8} />
        </span>
        {label}
      </span>
    );
  }
  return (
    <span className="flex flex-col items-center gap-2 text-center">
      <span className={`grid size-20 place-items-center rounded-2xl ${glass}`}>
        <ProductIcon kind={kind} size={34} />
      </span>
      {label && <span className="text-[13px] leading-tight font-medium text-white [text-shadow:0_1px_8px_rgb(17_17_17/0.9)]">{label}</span>}
    </span>
  );
}

import type { EmptyStateProps, EmptyTone } from "@/types/emptyState";

const TONES: Record<EmptyTone, string> = {
  cyan: "bg-cyan/10",
  orange: "bg-orange/[0.07]",
  paper: "bg-paper",
};

/* Shared layout for every empty screen: drawing, heading, one line of direction, actions.
   "compact" is the smaller version used inside admin panels. */
export default function EmptyState({ art, title, body, actions, tone = "cyan", as: Heading = "h1", children, size = "page" }: EmptyStateProps) {
  const compact = size === "compact";
  return (
    <div
      className={`rounded-md ${TONES[tone]} ${
        compact ? "px-5 py-10 sm:py-12" : `px-4 pt-12 pb-12 sm:px-6 sm:pt-16 ${children ? "sm:pb-6" : "sm:pb-16"}`
      }`}
    >
      <div className="text-center">
        <div aria-hidden className={compact ? "[&_svg]:h-28" : undefined}>
          {art}
        </div>
        <Heading
          className={
            compact
              ? "mt-5 text-[clamp(1.06rem,1.7vw,1.27rem)] font-bold tracking-[-0.02em]"
              : "mt-6 font-display text-[clamp(1.53rem,3.06vw,2.38rem)] font-semibold tracking-[-0.02em] text-balance"
          }
        >
          {title}
        </Heading>
        <div className={`mx-auto mt-3 max-w-[46ch] leading-relaxed text-ink/75 ${compact ? "text-[15px]" : "text-[17px]"}`}>{body}</div>
        {actions && <div className={`flex flex-wrap justify-center gap-3 ${compact ? "mt-6" : "mt-8"}`}>{actions}</div>}
      </div>
      {children && <div className="mt-12">{children}</div>}
    </div>
  );
}

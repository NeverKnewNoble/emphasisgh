import type { BoneProps, SkeletonProps } from "@/types/skeleton";

const TONES = {
  light: "bg-paper",
  white: "bg-white ring-1 ring-line",
  dark: "bg-white/10",
};

/* One pulsing placeholder block; size and shape come from className.
   Corners are rounded-md unless className sets its own rounded-* (e.g. rounded-full for pills). */
export function Bone({ className = "", tone = "light" }: BoneProps) {
  const corners = /(^|\s)rounded-/.test(className) ? "" : "rounded-md";
  return <div aria-hidden className={`animate-pulse motion-reduce:animate-none ${corners} ${TONES[tone]} ${className}`} />;
}

/* Wraps a loading screen so screen readers hear one "loading" label instead of empty blocks */
export function Skeleton({ label, className, children }: SkeletonProps) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}

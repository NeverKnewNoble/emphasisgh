"use client";

import type { AdminSwitchProps } from "@/types/admin";

/* On/off toggle announced as a switch */
export default function Switch({ checked, onChange, label }: AdminSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan ${
        checked ? "bg-cyan" : "bg-graphite/35"
      }`}
    >
      <span className={`size-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${checked ? "translate-x-5.5" : "translate-x-0.5"}`} />
    </button>
  );
}

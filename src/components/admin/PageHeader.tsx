import Link from "next/link";
import type { AdminPageHeaderProps } from "@/types/admin";
import { focus } from "@/utils/ui";

export default function PageHeader({ title, description, actions, back }: AdminPageHeaderProps) {
  return (
    <header className="mb-8">
      {back && (
        <Link href={back.href} className={`mb-3 inline-flex items-center gap-1 rounded-sm text-[14px] font-semibold text-graphite hover:text-ink ${focus}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="m15 6-6 6 6 6" />
          </svg>
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold tracking-[-0.03em]">{title}</h1>
          {description && <p className="mt-1.5 max-w-[64ch] text-[15px] text-graphite">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  );
}

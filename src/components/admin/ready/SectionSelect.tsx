"use client";

import Link from "next/link";
import type { SectionSelectProps } from "@/types/admin";
import { adminError, adminInput, adminLabel } from "@/utils/adminUi";
import { sectionGroups } from "@/utils/readyItems";
import { textLink } from "@/utils/ui";

/* Which Shop page tile a product is listed under, grouped by heading */
export default function SectionSelect({ id, value, sections, onChange, error }: SectionSelectProps) {
  const known = !value || sections.some((s) => s.id === value);
  return (
    <div>
      <label htmlFor={id} className={adminLabel}>
        Shop section
      </label>
      <select
        id={id}
        value={known ? (value ?? "") : ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        aria-invalid={!!error || undefined}
        className={adminInput}
      >
        <option value="">None</option>
        {sectionGroups(sections).map((g) => (
          <optgroup key={g.group} label={g.group}>
            {g.items.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.visible ? "" : " (hidden)"}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {error ? (
        <p className={adminError}>{error}</p>
      ) : (
        <p className="mt-1.5 text-[14px] text-graphite">
          The tile it is listed under on the Shop page.{" "}
          <Link href="/admin/ready-made/sections" className={textLink}>
            Manage sections
          </Link>
        </p>
      )}
    </div>
  );
}

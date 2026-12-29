"use client";

import SocialIcons from "@/components/social/SocialIcons";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { FooterContactRowProps } from "@/types/navigation";
import { telHref } from "@/utils/siteContent";

const valueLink =
  "w-fit rounded-sm text-[14px] font-medium leading-relaxed tracking-[0.01em] text-white transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan outline-none";

const glyph = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function ContactRow({ label, icon, children }: FooterContactRowProps) {
  return (
    <div className="flex gap-4">
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-sm bg-white/10 text-white/80">
        {icon}
      </span>
      <div className="flex min-w-0 flex-col gap-1 pt-0.5">
        <span className="text-[13px] leading-snug tracking-[0.01em] text-white/55">{label}</span>
        {children}
      </div>
    </div>
  );
}

/* Footer "Contact us": phones, email and location with an icon each, then the social icons,
   as the admin set them */
export default function FooterContact() {
  const { contact } = useSiteContent();
  const phones = [contact.phone, contact.altPhone].filter(Boolean);
  return (
    <div>
      <h2 className="font-display text-[20px] font-bold tracking-[-0.01em]">Contact us</h2>
      <address className="mt-6 flex flex-col gap-6 not-italic">
        {phones.length > 0 && (
          <ContactRow
            label="Call or WhatsApp"
            icon={
              <svg {...glyph}>
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
              </svg>
            }
          >
            {phones.map((p) => (
              <a key={p} href={telHref(p)} className={valueLink}>
                {p}
              </a>
            ))}
          </ContactRow>
        )}
        {contact.email && (
          <ContactRow
            label="Email"
            icon={
              <svg {...glyph}>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            }
          >
            <a href={`mailto:${contact.email}`} className={`${valueLink} break-all`}>
              {contact.email}
            </a>
          </ContactRow>
        )}
        {contact.location && (
          <ContactRow
            label="Studio"
            icon={
              <svg {...glyph}>
                <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
            }
          >
            <span className="text-[14px] font-medium leading-relaxed tracking-[0.01em] text-pretty text-white">{contact.location}</span>
          </ContactRow>
        )}
      </address>

      <SocialIcons className="mt-7" />
    </div>
  );
}

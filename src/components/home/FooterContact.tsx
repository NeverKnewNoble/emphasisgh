"use client";

import SocialIcons from "@/components/social/SocialIcons";
import { useSiteContent } from "@/hooks/useSiteContent";
import { telHref } from "@/utils/siteContent";

const link =
  "w-fit rounded-sm text-white/70 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan outline-none";
const phoneLink =
  "w-fit rounded-sm text-[18px] font-semibold text-white transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan outline-none";

/* Footer phones (one per line), email, location and social icons, as the admin set them */
export default function FooterContact() {
  const { contact } = useSiteContent();
  return (
    <>
      <address className="mt-8 flex flex-col gap-3 text-[16px] not-italic">
        <span className="text-[15px] text-white/55">Call or WhatsApp</span>
        {[contact.phone, contact.altPhone].filter(Boolean).map((p) => (
          <a key={p} href={telHref(p)} className={phoneLink}>
            {p}
          </a>
        ))}
        {contact.email && (
          <a href={`mailto:${contact.email}`} className={link}>
            {contact.email}
          </a>
        )}
        <span className="text-white/70">{contact.location}</span>
      </address>

      <SocialIcons className="mt-7" />
    </>
  );
}

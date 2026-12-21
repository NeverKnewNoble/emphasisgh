"use client";

import SocialIcons from "@/components/social/SocialIcons";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { ContactMapProps } from "@/types/contact";
import { mapEmbedUrl, mapLinkUrl, telHref } from "@/utils/siteContent";
import { focus } from "@/utils/ui";

const icon = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const value = `w-fit rounded-sm text-graphite hover:text-ink ${focus}`;

/* Phones, email, hours, location and social links, as the admin set them */
export function ContactDetails() {
  const { contact } = useSiteContent();
  return (
    <section aria-labelledby="details-title" className="reveal h-full rounded-md border border-line p-6 shadow-[0_18px_40px_-30px_rgba(17,17,17,0.35)] sm:p-8">
      <h2 id="details-title" className="font-display text-[23px] font-bold tracking-[-0.02em]">
        Contact details
      </h2>
      <ul className="mt-6 flex flex-col gap-6 text-[16px]">
        <li className="flex gap-4">
          <span className="mt-0.5 text-cyan-ink">
            <svg {...icon}>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold">Call or WhatsApp</span>
            {[contact.phone, contact.altPhone].filter(Boolean).map((p) => (
              <a key={p} href={telHref(p)} className={value}>
                {p}
              </a>
            ))}
          </span>
        </li>
        {contact.email && (
          <li className="flex gap-4">
            <span className="mt-0.5 text-cyan-ink">
              <svg {...icon}>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold">Email</span>
              <a href={`mailto:${contact.email}`} className={value}>
                {contact.email}
              </a>
            </span>
          </li>
        )}
        <li className="flex gap-4">
          <span className="mt-0.5 text-cyan-ink">
            <svg {...icon}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold">Hours</span>
            {contact.hours.map((h) => (
              <span key={h} className="text-graphite">
                {h}
              </span>
            ))}
          </span>
        </li>
        <li className="flex gap-4">
          <span className="mt-0.5 text-cyan-ink">
            <svg {...icon}>
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold">Location</span>
            <span className="text-graphite">{contact.location}</span>
          </span>
        </li>
      </ul>

      <div className="mt-7 border-t border-line pt-6">
        <p className="mb-3 text-[16px] font-semibold">Follow us</p>
        <SocialIcons tone="light" />
      </div>
    </section>
  );
}

/* Google Map of the studio. The admin sets what it searches for (address, business name or GPS code). */
export function ContactMap({ query, label, className = "aspect-[4/3] lg:aspect-[16/11]", bleed = false }: ContactMapProps) {
  return (
    <div className={`relative overflow-hidden bg-paper ${bleed ? "border-y border-line" : "rounded-md border border-line"}`}>
      <iframe
        key={query}
        title={`Map showing ${label}`}
        src={mapEmbedUrl(query)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className={`block w-full border-0 ${className}`}
      />
      <a
        href={mapLinkUrl(query)}
        target="_blank"
        rel="noopener noreferrer"
        className={`absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-[15px] font-semibold text-cyan-ink shadow-md transition-colors hover:bg-paper ${focus}`}
      >
        Open in Maps
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </svg>
      </a>
    </div>
  );
}

/* The map on the contact page, across the full width of the page under the form and details */
export function FindUs() {
  const { contact } = useSiteContent();
  return (
    <section id="find-us" aria-labelledby="map-title" className="scroll-mt-40">
      <h2 id="map-title" className="sr-only">
        Find us on the map
      </h2>
      <ContactMap query={contact.mapQuery} label={`EMFARSIS, ${contact.location}`} className="h-[24rem] sm:h-[30rem] lg:h-[34rem]" bleed />
    </section>
  );
}

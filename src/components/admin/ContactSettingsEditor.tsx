"use client";

import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { ContactMap } from "@/components/contact/ContactInfo";
import { NETWORK_NAMES, SocialGlyph } from "@/components/social/SocialGlyph";
import { useSettingWrites } from "@/hooks/useAdminContent";
import { adminQueries } from "@/queries/admin";
import type { Draft, EditorProps } from "@/types/admin";
import type { SocialLink, SocialNetwork } from "@/types/home";
import type { ContactSettings } from "@/types/site";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { saveFailure } from "@/utils/adminContent";
import { mapLinkUrl } from "@/utils/siteContent";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import PageHeader from "./PageHeader";
import { QueryErrorNote } from "./collection/ItemPage";
import SaveBar from "./SaveBar";
import SettingsSkeleton from "@/components/skeleton/admin/SettingsSkeleton";

const NETWORKS = Object.keys(NETWORK_NAMES) as SocialNetwork[];

/* every network gets a row; saved order and addresses first */
const allNetworks = (socials: SocialLink[]) => NETWORKS.map((n) => socials.find((s) => s.network === n) ?? { network: n, url: "" });

function SettingsForm({ initial }: EditorProps<Draft>) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const { save, reset } = useSettingWrites();
  const busy = save.isPending || reset.isPending;
  const [draft, setDraft] = useState<Draft>({ contact: initial.contact, socials: allNetworks(initial.socials) });
  // the map only reloads when asked, not on every key press
  const [mapPreview, setMapPreview] = useState(initial.contact.mapQuery);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const saved = { contact: initial.contact, socials: allNetworks(initial.socials) };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const c = draft.contact;

  const set = (patch: Partial<ContactSettings>) => {
    setDraft((d) => ({ ...d, contact: { ...d.contact, ...patch } }));
  };
  const setSocial = (network: SocialNetwork, url: string) => {
    setDraft((d) => ({ ...d, socials: d.socials.map((s) => (s.network === network ? { ...s, url } : s)) }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!c.phone.trim()) next.phone = "Enter the main phone number.";
    if (!/^\d{9,15}$/.test(c.whatsapp)) next.whatsapp = "Enter the WhatsApp number with the country code and digits only, such as 233206800707.";
    if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) next.email = "Enter a valid email address.";
    if (!c.mapQuery.trim()) next.mapQuery = "Enter the address or place to show on the map.";
    for (const s of draft.socials) if (s.url && !/^https?:\/\//.test(s.url)) next[s.network] = "Start the address with https://";
    setErrors(next);
    if (Object.keys(next).length) {
      notify.warning("Check the highlighted fields", { id: `${id}-save`, description: Object.values(next)[0] });
      return;
    }
    const contact = { ...c, hours: c.hours.map((h) => h.trim()).filter(Boolean) };
    try {
      /* two settings: contact, then socials; each answer replaces its key in the settings cache */
      const savedContact = (await save.mutateAsync({ key: "contact", value: contact })) as ContactSettings;
      const savedSocials = (await save.mutateAsync({ key: "socials", value: draft.socials.filter((s) => s.url.trim()) })) as SocialLink[];
      setDraft({ contact: savedContact, socials: allNetworks(savedSocials) });
      setMapPreview(savedContact.mapQuery);
      notify.success("Changes saved", { id: `${id}-save`, description: "The contact page, footer and checkout use these details now." });
    } catch (err) {
      /* server field problems stay next to the fields */
      const failed = saveFailure(err);
      setErrors(failed.fields);
      if (Object.keys(failed.fields).length)
        notify.warning("Check the highlighted fields", { id: `${id}-save`, description: Object.values(failed.fields)[0] });
      else notify.error(err, { id: `${id}-save`, title: "Changes not saved", retry: () => form.current?.requestSubmit() });
    }
  };

  const field = (name: keyof ContactSettings, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={`${id}-${name}`} className={adminLabel}>
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        value={c[name] as string}
        onChange={(e) => set({ [name]: e.target.value })}
        aria-invalid={!!errors[name] || undefined}
        aria-describedby={hint ? `${id}-${name}-hint` : undefined}
        className={adminInput}
        {...props}
      />
      {errors[name] ? (
        <p className={adminError}>{errors[name]}</p>
      ) : (
        hint && (
          <p id={`${id}-${name}-hint`} className="mt-1.5 text-[14px] text-graphite">
            {hint}
          </p>
        )
      )}
    </div>
  );

  return (
    <form ref={form} noValidate onSubmit={onSubmit}>
      <PageHeader title="Contact & social" description="Phone numbers, opening hours, the map on the contact page, and your social media links." />

      <div className="flex flex-col gap-6">
        {/* Map */}
        <section aria-labelledby={`${id}-map`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-map`} className="text-[17px] font-bold">
            Map location
          </h2>
          <p className="mt-1 text-[15px] text-graphite">
            What customers see on the contact page map. Type a street address, your business name as it appears on Google Maps, or a Ghana Post GPS code.
          </p>
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor={`${id}-mapQuery`} className={adminLabel}>
                  Address or place on the map
                </label>
                <div className="flex gap-2">
                  <input
                    id={`${id}-mapQuery`}
                    value={c.mapQuery}
                    onChange={(e) => set({ mapQuery: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setMapPreview(c.mapQuery);
                      }
                    }}
                    placeholder="e.g. EMFARSIS, Spintex Road, Accra"
                    aria-invalid={!!errors.mapQuery || undefined}
                    className={adminInput}
                  />
                  <button
                    type="button"
                    onClick={() => setMapPreview(c.mapQuery)}
                    className="h-11 shrink-0 rounded-md border border-line bg-white px-3.5 text-[15px] font-semibold transition-colors hover:border-ink"
                  >
                    Preview
                  </button>
                </div>
                {errors.mapQuery && <p className={adminError}>{errors.mapQuery}</p>}
              </div>
              {field(
                "location",
                "Address shown to customers",
                { placeholder: "Spintex Road, Accra" },
                "Short address under “Location” on the contact page and in the footer.",
              )}
              <a href={mapLinkUrl(c.mapQuery)} target="_blank" rel="noopener noreferrer" className={`${textLink} w-fit text-[15px]`}>
                Check this place on Google Maps
              </a>
            </div>
            <ContactMap query={mapPreview} label={c.location || "the studio"} className="aspect-[16/10]" />
          </div>
        </section>

        {/* Contact */}
        <section aria-labelledby={`${id}-contact`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-contact`} className="text-[17px] font-bold">
            Phone, email and hours
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field("phone", "Main phone", { type: "tel", placeholder: "020 680 0707" })}
            {field("altPhone", "Second phone (optional)", { type: "tel" })}
            {field(
              "whatsapp",
              "WhatsApp number for chat links",
              { inputMode: "numeric", placeholder: "233206800707" },
              "Country code and digits only, no + or spaces.",
            )}
            {field("email", "Email", { type: "email" })}
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-hours`} className={adminLabel}>
                Opening hours
              </label>
              <textarea
                id={`${id}-hours`}
                rows={3}
                value={c.hours.join("\n")}
                onChange={(e) => set({ hours: e.target.value.split("\n") })}
                aria-describedby={`${id}-hours-hint`}
                className={adminTextarea}
              />
              <p id={`${id}-hours-hint`} className="mt-1.5 text-[14px] text-graphite">
                One line per row, such as “Mon to Fri, 8:30am to 5:30pm”.
              </p>
            </div>
          </div>
        </section>

        {/* Social */}
        <section aria-labelledby={`${id}-social`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-social`} className="text-[17px] font-bold">
            Social media
          </h2>
          <p className="mt-1 text-[15px] text-graphite">Icons appear in the footer and on the contact page. Leave an address empty to hide that icon.</p>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {draft.socials.map((s) => (
              <li key={s.network}>
                <label htmlFor={`${id}-${s.network}`} className={`${adminLabel} flex items-center gap-2`}>
                  <SocialGlyph network={s.network} size={18} />
                  {NETWORK_NAMES[s.network]}
                </label>
                <input
                  id={`${id}-${s.network}`}
                  type="url"
                  value={s.url}
                  onChange={(e) => setSocial(s.network, e.target.value)}
                  placeholder={s.network === "whatsapp" ? "https://wa.me/233…" : `https://${s.network === "x" ? "x" : s.network}.com/…`}
                  aria-invalid={!!errors[s.network] || undefined}
                  className={adminInput}
                />
                {errors[s.network] && <p className={adminError}>{errors[s.network]}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <SaveBar
        dirty={dirty}
        message={dirty ? "Unsaved changes" : null}
        onDiscard={() => {
          setDraft(saved);
          setMapPreview(saved.contact.mapQuery);
          setErrors({});
        }}
        onReset={async function restore() {
          if (busy) return;
          try {
            const contact = (await reset.mutateAsync("contact")) as ContactSettings;
            const socials = (await reset.mutateAsync("socials")) as SocialLink[];
            const original = { contact, socials: allNetworks(socials) };
            setDraft(original);
            setMapPreview(original.contact.mapQuery);
            setErrors({});
            notify.success("Original details restored", { id: `${id}-save`, description: "The contact page, footer and checkout use them now." });
          } catch (err) {
            notify.error(err, { id: `${id}-save`, title: "Original details not restored", retry: () => void restore() });
          }
        }}
      />
    </form>
  );
}

export default function ContactSettingsEditor() {
  const { data: settings, error } = useQuery(adminQueries.settings());
  if (error && !settings) return <QueryErrorNote error={error} />;
  if (!settings) return <SettingsSkeleton label="Loading contact settings" />;
  return <SettingsForm initial={{ contact: settings.contact, socials: settings.socials }} />;
}

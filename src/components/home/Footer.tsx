import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { CONTACT, FOOTER_COLUMNS } from "@/utils/sampleData";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const link =
  "rounded-sm text-white/70 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan outline-none";

export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-360 px-5 pt-16 pb-10 lg:px-10 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_repeat(3,1fr)] lg:gap-10">
          <div>
            <Link href="/" aria-label="EMFARSIS home" className="inline-flex items-center gap-2.5 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan">
              <Image src="/brand/emfarsis-mark.svg" alt="" width={64} height={30} className="h-8 w-auto" />
              <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={132} height={28} className="h-5 w-auto" />
            </Link>
            <p className="mt-5 max-w-[30ch] text-[15px] leading-relaxed text-white/70">
              Design, printing and branding for businesses, churches and events across Ghana.
            </p>

            <address className="mt-8 flex flex-col gap-3 text-[15px] not-italic">
              <a href={CONTACT.phoneHref} className={link}>
                <span className="block text-[13px] text-white/45">Call or WhatsApp</span>
                <span className="font-semibold text-white">{CONTACT.phone}</span>
                <span className="text-white/45">, </span>
                <span className="font-semibold text-white">{CONTACT.altPhone}</span>
              </a>
              <span className="text-white/70">{CONTACT.location}</span>
            </address>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="font-display text-[14px] font-semibold tracking-[-0.01em] text-white">{col.title}</h2>
              <ul className="mt-5 flex flex-col gap-3 text-[15px]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-white/15 pt-8 text-[14px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> EMFARSIS. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li><Link href="/privacy" className={link}>Privacy</Link></li>
            <li><Link href="/terms" className={link}>Terms of sale</Link></li>
            <li className="text-white/50">MoMo, Visa and Mastercard accepted</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

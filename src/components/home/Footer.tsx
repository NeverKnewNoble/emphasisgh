import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { FOOTER_LINKS, FOOTER_PHOTO } from "@/utils/sampleData";
import FooterContact from "./FooterContact";
import FooterQuote from "./FooterQuote";
import PaymentIcons from "@/components/ui/PaymentIcons";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const link =
  "rounded-sm transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan outline-none";

/* Site footer: logo and a few main links, then a photo, contact details and a quick quote form */
export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-360 px-5 pt-14 pb-10 lg:px-10 lg:pt-16">
        <div className="flex flex-col gap-6 border-b border-white/15 pb-8 md:flex-row md:items-center md:justify-between">
          <Link
            href="/"
            aria-label="EMFARSIS home"
            className="inline-flex w-fit items-center rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
          >
            <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={150} height={32} className="h-9 w-auto" />
          </Link>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[16px] text-white/85 lg:gap-x-12">
              {FOOTER_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={link}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="grid gap-12 pt-12 md:grid-cols-2 lg:grid-cols-[0.8fr_1fr_1.25fr] lg:gap-14">
          <div className="relative hidden self-start lg:block">
            <span aria-hidden className="absolute -top-3 -left-3 h-3/4 w-3/4 rounded-md border border-orange/70" />
            <span aria-hidden className="absolute -right-3 -bottom-3 h-3/4 w-3/4 rounded-md border border-orange/70" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-md">
              <Image src={FOOTER_PHOTO.src} alt={FOOTER_PHOTO.alt} fill sizes="22rem" className="object-cover" />
            </div>
          </div>
          <FooterContact />
          <FooterQuote />
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-white/15 pt-8 text-[14px] text-white/55 lg:flex-row lg:items-center lg:justify-between">
          <p>
            © <CopyrightYear /> EMFARSIS. All rights reserved.
          </p>
          <PaymentIcons variant="dark" showSecureNote />
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <Link href="/privacy" className={link}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={link}>
                Terms of sale
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

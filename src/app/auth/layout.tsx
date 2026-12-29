import Image from "next/image";
import Link from "next/link";
import ProductArt from "@/components/products/ProductArt";
import { getSiteContent } from "@/app/api/_lib/catalog";
import { AUTH_PROOFS } from "@/utils/sampleData";
import { telHref } from "@/utils/siteContent";

export default async function AuthLayout({ children }: LayoutProps<"/auth">) {
  /* cached ("use cache", tag site), so the layout still prerenders; admin contact edits show here */
  const { contact } = await getSiteContent();
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="EMFARSIS home"
            className="flex items-center gap-2.5 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
          >
            <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={132} height={28} className="h-5 w-auto" priority />
          </Link>
          <Link
            href="/"
            className="rounded-sm text-[14px] font-medium text-graphite transition-colors hover:text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
          >
            Back to shop
          </Link>
        </div>

        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[26rem]">{children}</div>
        </main>

        <p className="text-[13px] text-graphite">
          Need help? Call or WhatsApp{" "}
          <a href={telHref(contact.phone)} className="font-semibold text-ink underline-offset-4 hover:underline">
            {contact.phone}
          </a>
        </p>
      </div>

      <aside aria-hidden className="relative hidden overflow-hidden bg-cyan lg:block">
        <div className="absolute inset-x-12 top-12 z-10 xl:inset-x-16 xl:top-16">
          <p className="max-w-[16ch] font-display text-[clamp(1.53rem,2.21vw,2.21rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
            Your designs, saved and ready to reprint.
          </p>
        </div>
        <div className="absolute inset-x-8 bottom-0 top-[30%]">
          {AUTH_PROOFS.map((p) => (
            <div
              key={p.art}
              className={`absolute aspect-square rounded-md p-[3%] shadow-[0_30px_50px_-24px_rgba(17,17,17,0.55)] ${p.tone} ${p.className}`}
            >
              <ProductArt kind={p.art} color={p.color} />
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

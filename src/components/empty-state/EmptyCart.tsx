import Link from "next/link";
import PromoCode from "@/components/cart/PromoCode";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { BagArt } from "./illustrations";

export default function EmptyCart() {
  const cards = [
    {
      title: "Sign in or create an account",
      body: "See saved designs and reorder past prints.",
      action: (
        <Link href="/auth/login" className={ghostButton}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          Sign in
        </Link>
      ),
    },
    {
      title: "Track an order",
      body: "Check where your print job is and when it will be ready.",
      action: (
        <Link href="/account/orders" className={ghostButton}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z" />
            <path d="M3 7.5 12 12l9-4.5M12 12v9" />
          </svg>
          Track an order
        </Link>
      ),
    },
    {
      title: "Shop with a promo code",
      body: "Got a code from us? Add it now and we'll apply it to your order.",
      action: <PromoCode />,
    },
  ];

  return (
    <EmptyState
      art={<BagArt />}
      title="Your cart is empty"
      body="Business cards, flyers, banners, T-shirts and more are waiting for your design."
      actions={
        <Link href="/shop" className={primaryButton}>
          Start shopping
        </Link>
      }
    >
      <ul className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.title} className="flex flex-col items-center rounded-md bg-white px-6 py-8 text-center">
            <h2 className="text-[18px] font-bold tracking-[-0.01em]">{c.title}</h2>
            <p className="mt-2 max-w-[34ch] text-[15px] leading-relaxed text-graphite">{c.body}</p>
            <div className="mt-6 w-full">{c.action}</div>
          </li>
        ))}
      </ul>
    </EmptyState>
  );
}

import Link from "next/link";
import type { EmptyHelpProps } from "@/types/emptyState";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { BoxArt } from "./illustrations";

export default function EmptyOrders({ whatsapp }: EmptyHelpProps) {
  return (
    <EmptyState
      tone="cyan"
      art={<BoxArt />}
      title="No orders yet"
      body="When you place an order, you'll see it here with its proof, print progress and pickup or delivery date."
      actions={
        <>
          <Link href="/shop" className={primaryButton}>
            Start an order
          </Link>
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello EMFARSIS, I'm checking on an order I placed by phone.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={ghostButton}
          >
            Ordered by phone? Ask on WhatsApp
          </a>
        </>
      }
    />
  );
}

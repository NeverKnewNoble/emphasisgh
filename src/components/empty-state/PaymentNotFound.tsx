import type { EmptyHelpProps } from "@/types/emptyState";
import { focus } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { SearchArt } from "./illustrations";

/* /checkout?payment=unknown: Paystack sent the shopper back without an order we can match */
export default function PaymentNotFound({ whatsapp }: EmptyHelpProps) {
  return (
    <EmptyState
      tone="paper"
      art={<SearchArt />}
      title="We couldn't find that payment"
      body="If money left your account, message us on WhatsApp and we will sort it out."
      actions={
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex rounded-full bg-[#25d366] px-7 py-3.5 text-[15px] font-semibold text-white ${focus}`}
        >
          Message us on WhatsApp
        </a>
      }
    />
  );
}

import type { PaymentBadgeProps, StatusBadgeProps } from "@/types/admin";
import { PAYMENT_LABELS, STATUS_LABELS } from "@/utils/adminOrders";

const STATUS_TONES = {
  new: "bg-orange text-white",
  proof: "bg-cyan/15 text-cyan-ink",
  printing: "bg-cyan/15 text-cyan-ink",
  ready: "bg-ink text-white",
  completed: "bg-paper text-graphite ring-1 ring-line",
  cancelled: "bg-paper text-graphite line-through decoration-graphite/50 ring-1 ring-line",
};

const PAYMENT_TONES = {
  paid: "text-[#137a4a]",
  pending: "text-[#9a6200]",
  failed: "text-[#c8102e]",
  refunded: "text-graphite",
};

const PAYMENT_DOTS = {
  paid: "bg-[#1e9e61]",
  pending: "bg-[#e0a100]",
  failed: "bg-[#c8102e]",
  refunded: "bg-graphite",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap ${STATUS_TONES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

/* Coloured dot plus words, so the state never depends on colour alone */
export function PaymentBadge({ status }: PaymentBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap ${PAYMENT_TONES[status]}`}>
      <span aria-hidden className={`size-2 rounded-full ${PAYMENT_DOTS[status]}`} />
      {PAYMENT_LABELS[status]}
    </span>
  );
}

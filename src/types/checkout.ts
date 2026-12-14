import type { ReactNode } from "react";
import type { CartLine } from "./cart";
import type { DeliveryOption } from "./product";

export type PaymentMethod = "momo" | "card" | "cash";

export interface CheckoutViewProps {
  delivery: DeliveryOption[];
  rush: { rate: number; timing: string };
}

/* What the confirmation screen shows after "Place order" */
export interface PlacedOrder {
  number: string;
  lines: CartLine[];
  phone: string;
  deliveryLabel: string;
  rush: boolean;
  payment: PaymentMethod;
  total: number;
}

export interface SectionProps {
  step: number;
  title: string;
  children: ReactNode;
}

export interface RadioCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail: string;
  /* price or note on the right of the title */
  aside?: string;
  /* small tag on the top edge, e.g. "Fastest" */
  badge?: string;
}

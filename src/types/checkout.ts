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

export interface ConfirmationProps {
  order: PlacedOrder;
  whatsapp: string;
  /* the order was saved but the online payment couldn't start: offer "Try payment again" */
  paymentError?: string;
  /* the email typed at checkout, sent again when retrying the payment */
  email?: string;
}

/* what CheckoutView keeps after "Place order" succeeds */
export interface PlacedState {
  order: PlacedOrder;
  paymentError?: string;
  email?: string;
}

/* saved in sessionStorage before going to Paystack: guests need the phone to read the order status */
export interface PendingPayment {
  number: string;
  phone: string;
}

/* the confirmation after Paystack sends the shopper back to /checkout?placed={number} */
export interface PaymentReturnProps {
  number: string;
  whatsapp: string;
}

/* "Try payment again" on a saved order */
export interface RetryPaymentProps {
  number: string;
  phone?: string;
  email?: string;
}

/* a field error from the API under a checkout input */
export interface FieldErrorProps {
  id: string;
  message?: string;
}

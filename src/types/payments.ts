/* A way to pay that Paystack takes in Ghana, shown as a small badge */
export type PaymentBrand = "visa" | "mastercard" | "mtn-momo" | "telecel-cash" | "airteltigo-money";

export interface PaymentIconsProps {
  /* "dark" on the ink footer, "light" on white pages; the badges stay white either way */
  variant?: "dark" | "light";
  /* show "Secure payments by Paystack" with a lock under the badges */
  showSecureNote?: boolean;
  /* which badges to show, in order; every one by default */
  brands?: PaymentBrand[];
  className?: string;
}

import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { CONTACT, DELIVERY_OPTIONS } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Your cart | EMFARSIS" };

export default function CartPage() {
  return <CartView delivery={DELIVERY_OPTIONS} whatsapp={CONTACT.whatsapp} />;
}

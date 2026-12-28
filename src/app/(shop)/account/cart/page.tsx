import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { getDeliveryOptions, getSiteContent } from "@/app/api/_lib/catalog";

export const metadata: Metadata = { title: "Your cart | EMFARSIS" };

export default async function CartPage() {
  const [{ delivery }, { contact }] = await Promise.all([getDeliveryOptions(), getSiteContent()]);
  return <CartView delivery={delivery} whatsapp={contact.whatsapp} />;
}

import type { Metadata } from "next";
import OrdersView from "@/components/account/OrdersView";
import { CONTACT, SAMPLE_ACCOUNT } from "@/utils/sampleData";

export const metadata: Metadata = { title: "My orders | EMFARSIS" };

export default function OrdersPage() {
  return <OrdersView account={SAMPLE_ACCOUNT} whatsapp={CONTACT.whatsapp} />;
}

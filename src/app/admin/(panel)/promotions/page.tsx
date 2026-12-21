import type { Metadata } from "next";
import List from "@/components/admin/promotions/PromotionsList";

export const metadata: Metadata = { title: "Promotions" };

export default function Page() {
  return <List />;
}

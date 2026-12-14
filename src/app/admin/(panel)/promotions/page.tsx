import type { Metadata } from "next";
import PromotionsEditor from "@/components/admin/PromotionsEditor";

export const metadata: Metadata = { title: "Promotions" };

export default function Page() {
  return <PromotionsEditor />;
}

import type { Metadata } from "next";
import ReadyItemsList from "@/components/admin/ReadyItemsList";

export const metadata: Metadata = { title: "Products for sale" };

export default function Page() {
  return <ReadyItemsList />;
}

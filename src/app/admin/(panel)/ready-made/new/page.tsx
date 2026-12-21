import type { Metadata } from "next";
import ReadyItemEditor from "@/components/admin/ReadyItemEditor";

export const metadata: Metadata = { title: "Add a product for sale" };

export default function Page() {
  return <ReadyItemEditor />;
}

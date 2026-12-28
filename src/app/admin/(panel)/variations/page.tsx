import type { Metadata } from "next";
import VariationsView from "@/components/admin/VariationsView";

export const metadata: Metadata = { title: "Variations" };

/* Static shell: the variation sets load in the browser */
export default function AdminVariationsPage() {
  return <VariationsView />;
}

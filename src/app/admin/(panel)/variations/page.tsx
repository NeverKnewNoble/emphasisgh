import type { Metadata } from "next";
import VariationsView from "@/components/admin/VariationsView";
import { variationSets } from "@/utils/admin";

export const metadata: Metadata = { title: "Variations" };

export default function AdminVariationsPage() {
  return <VariationsView variations={variationSets()} />;
}

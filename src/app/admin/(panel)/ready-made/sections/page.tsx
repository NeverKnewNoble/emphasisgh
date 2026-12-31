import type { Metadata } from "next";
import ReadySectionsList from "@/components/admin/ready/ReadySectionsList";

export const metadata: Metadata = { title: "Shop sections" };

export default function Page() {
  return <ReadySectionsList />;
}

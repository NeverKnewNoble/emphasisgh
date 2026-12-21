import type { Metadata } from "next";
import List from "@/components/admin/slides/SlidesList";

export const metadata: Metadata = { title: "Home page" };

export default function Page() {
  return <List />;
}

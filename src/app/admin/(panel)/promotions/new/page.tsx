import type { Metadata } from "next";
import Editor from "@/components/admin/promotions/DealEditor";

export const metadata: Metadata = { title: "Add a deal" };

export default function Page() {
  return <Editor />;
}

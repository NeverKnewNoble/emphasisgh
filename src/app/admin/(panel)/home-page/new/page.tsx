import type { Metadata } from "next";
import Editor from "@/components/admin/slides/SlideEditor";

export const metadata: Metadata = { title: "Add a banner" };

/* Every new slide is a banner picture; an old ?kind= link is ignored */
export default function Page() {
  return <Editor />;
}

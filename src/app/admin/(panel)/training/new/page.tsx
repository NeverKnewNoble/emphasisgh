import type { Metadata } from "next";
import Editor from "@/components/admin/training/TrainingItemEditor";

export const metadata: Metadata = { title: "Add a course" };

export default function Page() {
  return <Editor />;
}

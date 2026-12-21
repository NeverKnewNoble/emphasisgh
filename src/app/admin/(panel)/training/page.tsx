import type { Metadata } from "next";
import List from "@/components/admin/training/TrainingList";

export const metadata: Metadata = { title: "Training" };

export default function Page() {
  return <List />;
}

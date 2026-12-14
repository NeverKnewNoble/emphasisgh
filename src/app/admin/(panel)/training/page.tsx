import type { Metadata } from "next";
import TrainingEditor from "@/components/admin/TrainingEditor";

export const metadata: Metadata = { title: "Training" };

export default function Page() {
  return <TrainingEditor />;
}

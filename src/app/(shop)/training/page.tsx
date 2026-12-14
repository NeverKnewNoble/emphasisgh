import type { Metadata } from "next";
import TrainingView from "@/components/training/TrainingView";

export const metadata: Metadata = {
  title: "Training | EMFARSIS",
  description: "Graphic design, screen printing and print business courses at the EMFARSIS studio in Accra.",
};

export default function TrainingPage() {
  return (
    <div className="bg-white">
      <TrainingView />
    </div>
  );
}

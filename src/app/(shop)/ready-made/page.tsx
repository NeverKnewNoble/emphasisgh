import type { Metadata } from "next";
import ReadyMadeView from "@/components/ready/ReadyMadeView";

export const metadata: Metadata = {
  title: "Ready-made | EMFARSIS",
  description: "T-shirts, caps, mugs and more, designed and printed in the EMFARSIS studio and ready to buy.",
};

export default function ReadyMadePage() {
  return (
    <div className="bg-white">
      <ReadyMadeView />
    </div>
  );
}

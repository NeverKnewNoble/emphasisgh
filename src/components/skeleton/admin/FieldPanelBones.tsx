import type { FieldPanelBonesProps } from "@/types/skeleton";
import { adminPanel } from "@/utils/adminUi";
import { Bone } from "../Bone";

/* Placeholder for one white admin panel: a heading, then labels with their inputs */
export default function FieldPanelBones({ fields = 4, columns = 2, intro = false, className = "" }: FieldPanelBonesProps) {
  return (
    <div className={`${adminPanel} p-5 ${className}`}>
      <Bone className="h-5 w-40" />
      {intro && <Bone className="mt-2 h-4 w-[min(30rem,100%)]" />}
      <div className={`mt-4 grid gap-4 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i}>
            <Bone className="mb-2 h-4 w-28" />
            <Bone className="h-11" />
          </div>
        ))}
      </div>
    </div>
  );
}

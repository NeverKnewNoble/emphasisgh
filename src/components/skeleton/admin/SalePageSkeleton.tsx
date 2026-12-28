import { adminPanel } from "@/utils/adminUi";
import { Bone } from "../Bone";

/* Placeholder for the "Sale page" settings form above the deal tiles */
export default function SalePageSkeleton() {
  return (
    <div className={`${adminPanel} mb-8 p-5`}>
      <Bone className="h-5 w-28" />
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {[0, 1].map((i) => (
          <div key={i}>
            <Bone className="mb-2 h-4 w-24" />
            <Bone className="h-11" />
          </div>
        ))}
        <div className="sm:col-span-2">
          <Bone className="mb-2 h-4 w-28" />
          <Bone className="h-18" />
        </div>
        <div className="flex flex-wrap items-start gap-4 sm:col-span-2">
          <Bone className="aspect-[1920/720] w-40 shrink-0" />
          <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2.5">
            <Bone className="h-10 w-36" />
            <Bone className="h-4 w-full" />
          </div>
        </div>
      </div>
      <Bone className="mt-4 h-11 w-40 rounded-full" />
    </div>
  );
}

import type { PanelTitleSkeletonProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

const panel = "rounded-md bg-white ring-1 ring-line";

function PanelTitle({ width = "w-28" }: PanelTitleSkeletonProps) {
  return (
    <div className="border-b border-line px-5 py-4">
      <Bone className={`h-6 ${width}`} />
    </div>
  );
}

/* One order while GET /api/admin/orders/[number] loads: items with totals and history, then the status, payment, customer and delivery column */
export default function OrderDetailSkeleton() {
  return (
    <Skeleton label="Loading order">
      <PageHeaderSkeleton back />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className={panel}>
            <PanelTitle width="w-24" />
            <ul className="divide-y divide-line">
              {Array.from({ length: 2 }, (_, i) => (
                <li key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 px-5 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
                  <Bone className="aspect-square" />
                  <div className="min-w-0">
                    <Bone className="h-5 w-48 max-w-full" />
                    <Bone className="mt-2 h-4 w-40 max-w-full" />
                    <Bone className="mt-1.5 h-4 w-36 max-w-full" />
                    <Bone className="mt-1.5 h-4 w-32 max-w-full" />
                  </div>
                  <div className="col-start-2 sm:col-start-3 sm:flex sm:flex-col sm:items-end">
                    <Bone className="h-5 w-20" />
                    <Bone className="mt-1.5 h-4 w-32" />
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 border-t border-line px-5 py-4">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="flex justify-between">
                  <Bone className="h-5 w-20" />
                  <Bone className="h-5 w-16" />
                </div>
              ))}
              <div className="flex justify-between border-t border-line pt-2">
                <Bone className="h-6 w-14" />
                <Bone className="h-6 w-20" />
              </div>
            </div>
          </div>

          <div className={panel}>
            <PanelTitle width="w-20" />
            <ol className="flex flex-col gap-6 px-5 py-5">
              {Array.from({ length: 3 }, (_, i) => (
                <li key={i} className="flex gap-4">
                  <Bone className="mt-1.5 size-3 shrink-0 rounded-full" />
                  <div className="min-w-0">
                    <Bone className="h-5 w-24" />
                    <Bone className="mt-1.5 h-4 w-48 max-w-full" />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className={panel}>
            <PanelTitle width="w-36" />
            <div className="flex flex-col gap-3 px-5 py-5">
              <Bone className="h-12 w-full rounded-full" />
              <Bone className="h-5 w-24" />
              <Bone className="h-11 w-full" />
              <Bone className="h-5 w-40" />
              <Bone className="h-24 w-full" />
              <Bone className="h-12 w-full rounded-full" />
            </div>
          </div>

          <div className={panel}>
            <PanelTitle width="w-24" />
            <div className="grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-2.5 px-5 py-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="contents">
                  <Bone className="h-5 w-16" />
                  <Bone className="h-5 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>

          <div className={panel}>
            <PanelTitle width="w-28" />
            <div className="flex flex-col gap-2 px-5 py-4">
              <Bone className="h-5 w-36" />
              <Bone className="h-5 w-52 max-w-full" />
              <Bone className="h-5 w-32" />
              <Bone className="h-5 w-44" />
            </div>
          </div>

          <div className={panel}>
            <PanelTitle width="w-24" />
            <div className="px-5 py-4">
              <Bone className="h-5 w-full" />
              <Bone className="mt-1.5 h-5 w-2/3" />
            </div>
          </div>
        </div>
      </div>
    </Skeleton>
  );
}

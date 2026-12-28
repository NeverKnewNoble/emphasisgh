import type { AdminListSkeletonProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

const ROWS = 6;
/* "All" plus one chip per status */
const CHIP_WIDTHS = ["w-16", "w-20", "w-28", "w-28", "w-36", "w-32", "w-32"];

/* Orders list while it loads: status chips, search and payment filter, then a table (cards on small screens) */
export default function OrdersTableSkeleton({ withHeader }: AdminListSkeletonProps) {
  return (
    <Skeleton label="Loading orders">
      {withHeader && <PageHeaderSkeleton actions={1} />}

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-hidden px-5 pb-1 lg:mx-0 lg:px-0">
        {CHIP_WIDTHS.map((w, i) => (
          <Bone key={i} tone="white" className={`h-10 shrink-0 rounded-full ${w}`} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <Bone tone="white" className="h-11 min-w-0 flex-1 basis-64" />
        <Bone tone="white" className="h-11 w-44" />
      </div>
      <Bone tone="white" className="mt-5 mb-3 h-5 w-40" />

      {/* Table on wide screens */}
      <div className="hidden overflow-hidden rounded-md bg-white ring-1 ring-line md:block">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_6rem_6rem_5rem] gap-3 border-b border-line bg-paper/60 px-5 py-3.5">
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} tone="white" className={`h-4 w-16 ${i === 5 ? "justify-self-end" : ""}`} />
          ))}
        </div>
        <ul className="divide-y divide-line">
          {Array.from({ length: ROWS }, (_, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_6rem_6rem_5rem] items-center gap-3 px-5 py-3.5">
              <span>
                <Bone className="h-5 w-24" />
                <Bone className="mt-1.5 h-4 w-32 max-w-full" />
              </span>
              <span>
                <Bone className="h-5 w-32 max-w-full" />
                <Bone className="mt-1.5 h-4 w-16" />
              </span>
              <span>
                <Bone className="h-5 w-48 max-w-full" />
                <Bone className="mt-1.5 h-4 w-14" />
              </span>
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-5 w-16 justify-self-end" />
            </li>
          ))}
        </ul>
      </div>

      {/* Cards on small screens */}
      <ul className="flex flex-col gap-3 md:hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="rounded-md bg-white p-4 ring-1 ring-line">
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <Bone className="h-5 w-24" />
                <Bone className="mt-1.5 h-4 w-44 max-w-full" />
              </span>
              <Bone className="h-6 w-20 shrink-0 rounded-full" />
            </span>
            <span className="mt-3 flex items-center justify-between">
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-5 w-16" />
            </span>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

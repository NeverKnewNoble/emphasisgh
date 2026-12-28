import { Bone, Skeleton } from "../Bone";

/* Products list while it loads: visibility filter, search and category, then product rows */
export default function ProductsTableSkeleton() {
  return (
    <Skeleton label="Loading products">
      <div className="flex flex-wrap gap-3">
        <Bone tone="white" className="h-11 w-64" />
        <Bone tone="white" className="h-11 min-w-0 flex-1 basis-56" />
        <Bone tone="white" className="h-11 w-44" />
      </div>
      <Bone tone="white" className="mt-4 mb-3 h-5 w-36" />

      <ul className="divide-y divide-line overflow-hidden rounded-md bg-white ring-1 ring-line">
        {Array.from({ length: 6 }, (_, i) => (
          <li
            key={i}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5 md:grid-cols-[3.5rem_minmax(0,1.6fr)_minmax(0,1fr)_7rem_auto_auto]"
          >
            <Bone className="aspect-square" />
            <div className="min-w-0">
              <Bone className="h-5 w-48 max-w-full" />
              <Bone className="mt-1.5 h-4 w-36 max-w-full" />
            </div>
            <div className="col-start-2 md:col-start-auto">
              <Bone className="h-4 w-28 max-w-full" />
              <Bone className="mt-1.5 h-4 w-36 max-w-full" />
            </div>
            <Bone className="col-start-2 h-5 w-24 md:col-start-auto" />
            <div className="col-start-2 flex items-center gap-2.5 md:col-start-auto">
              <Bone className="h-7 w-12 rounded-full" />
              <Bone className="h-4 w-10" />
            </div>
            <div className="col-start-2 flex items-center gap-4 md:col-start-auto md:justify-end">
              <Bone className="h-4 w-8" />
              <Bone className="h-4 w-12" />
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

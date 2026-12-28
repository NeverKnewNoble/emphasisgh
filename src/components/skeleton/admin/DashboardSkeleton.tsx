import { Bone, Skeleton } from "../Bone";

const panel = "rounded-md bg-white ring-1 ring-line";

/* Dashboard body while GET /api/admin/dashboard loads: five figure tiles, recent orders, needs attention and catalogue */
export default function DashboardSkeleton() {
  return (
    <Skeleton label="Loading the dashboard">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className={`${panel} p-5`}>
            <Bone className="h-8 w-12" />
            <Bone className="mt-3 h-4 w-28 max-w-full" />
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={panel}>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Bone className="h-6 w-36" />
            <Bone className="h-4 w-20" />
          </div>
          <ul className="divide-y divide-line">
            {Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5">
                <Bone className="aspect-square" />
                <span className="min-w-0">
                  <Bone className="h-5 w-40 max-w-full" />
                  <Bone className="mt-1.5 h-4 w-56 max-w-full" />
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  <Bone className="h-5 w-16" />
                  <Bone className="h-6 w-20 rounded-full" />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-6">
          <div className={panel}>
            <div className="border-b border-line px-5 py-4">
              <Bone className="h-6 w-40" />
            </div>
            <ul className="divide-y divide-line">
              {Array.from({ length: 3 }, (_, i) => (
                <li key={i} className="px-5 py-3.5">
                  <Bone className="h-4 w-36" />
                  <Bone className="mt-1.5 h-4 w-52 max-w-full" />
                </li>
              ))}
            </ul>
          </div>

          <div className={`${panel} p-5`}>
            <Bone className="h-6 w-28" />
            <div className="mt-4 grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Bone key={i} className="h-[4.25rem]" />
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <Bone className="h-10 w-28 rounded-full" />
              <Bone className="h-10 w-32 rounded-full" />
            </div>
          </div>

          <Bone tone="white" className="mx-1 h-5 w-48" />
        </div>
      </div>
    </Skeleton>
  );
}

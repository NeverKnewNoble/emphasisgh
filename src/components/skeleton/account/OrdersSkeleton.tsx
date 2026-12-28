import { Bone, Skeleton } from "../Bone";

/* One order card: number and date with a status pill, the five-step track, two item rows, the total bar */
function OrderCardBones() {
  return (
    <li className="rounded-md border border-line bg-white">
      <div className="flex items-start justify-between gap-6 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <Bone className="h-6 w-36" />
          <Bone className="mt-2 h-4 w-28" />
        </div>
        <Bone className="h-7 w-24 rounded-full" />
      </div>
      <div className="px-5 py-5 sm:px-6">
        <div className="mb-6 grid grid-cols-5 gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Bone key={i} className="h-1.5 rounded-full" />
          ))}
        </div>
        <ul className="divide-y divide-line">
          {Array.from({ length: 2 }).map((_, i) => (
            <li key={i} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-4 py-3 first:pt-0 last:pb-0">
              <Bone className="aspect-square" />
              <div>
                <Bone className="h-5 w-40 max-w-full" />
                <Bone className="mt-2 h-4 w-56 max-w-full" />
              </div>
              <Bone className="h-5 w-16" />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-4 sm:px-6">
        <Bone className="h-5 w-44" />
        <Bone className="h-4 w-32" />
      </div>
    </li>
  );
}

/* Placeholder for /account/orders while the session and the order list load */
export default function OrdersSkeleton() {
  return (
    <Skeleton label="Loading your orders">
      <Bone className="h-10 w-48 max-w-full" />
      <Bone className="mt-3 h-5 w-64 max-w-full" />
      <Bone className="mt-10 mb-4 h-6 w-28" />
      <ul className="flex flex-col gap-5">
        <OrderCardBones />
        <OrderCardBones />
      </ul>
    </Skeleton>
  );
}

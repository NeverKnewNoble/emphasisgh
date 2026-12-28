import { Bone, Skeleton } from "../Bone";

/* Placeholder for /account/cart: cart lines on the left, the order summary on the right */
export default function CartSkeleton() {
  return (
    <Skeleton label="Loading your cart" className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <Bone className="h-10 w-56 max-w-full" />
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {Array.from({ length: 2 }).map((_, i) => (
            <li key={i} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-5 py-6 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
              <Bone className="aspect-square" />
              <div className="min-w-0">
                <Bone className="h-6 w-48 max-w-full" />
                <Bone className="mt-3 h-4 w-64 max-w-full" />
                <div className="mt-4 flex items-center gap-4">
                  <Bone className="h-10 w-36 rounded-full" />
                  <Bone className="h-4 w-16" />
                </div>
              </div>
              <div className="col-start-2 sm:col-start-3 sm:flex sm:flex-col sm:items-end">
                <Bone className="h-6 w-20" />
                <Bone className="mt-2 h-4 w-28" />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-md border border-line p-6 xl:self-start">
        <Bone className="h-6 w-40" />
        <div className="mt-5 flex flex-col gap-3">
          <Bone className="h-5" />
          <Bone className="h-5" />
        </div>
        <Bone className="mt-5 h-8" />
        <Bone className="mt-6 h-13 rounded-full" />
        <Bone className="mt-3 h-12 rounded-full" />
      </div>
    </Skeleton>
  );
}

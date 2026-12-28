import { Bone, Skeleton } from "../Bone";

/* Placeholder for /account/designs: heading, one line of help, then a grid of design cards */
export default function DesignsSkeleton() {
  return (
    <Skeleton label="Loading your designs">
      <Bone className="h-10 w-64 max-w-full" />
      <Bone className="mt-3 h-5 w-96 max-w-full" />
      <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <li key={i} className="flex flex-col overflow-hidden rounded-md border border-line bg-white">
            <Bone className="aspect-[4/3] rounded-none" />
            <div className="px-5 pt-4 pb-5">
              <Bone className="h-5 w-40 max-w-full" />
              <Bone className="mt-2 h-4 w-28" />
              <Bone className="mt-2 h-4 w-32" />
              <div className="mt-5 flex items-center gap-4">
                <Bone className="h-10 w-32 rounded-full" />
                <Bone className="h-4 w-16" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

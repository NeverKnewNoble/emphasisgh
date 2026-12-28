import { Bone, Skeleton } from "../Bone";

/* Placeholder for /account/favourites: heading row, then product cards in the same grid as the list */
export default function FavouritesSkeleton() {
  return (
    <Skeleton label="Loading your favourites">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Bone className="h-10 w-64 max-w-full" />
          <Bone className="mt-3 h-5 w-72 max-w-full" />
        </div>
        <Bone className="h-5 w-28" />
      </div>
      <ul className="mt-8 grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i}>
            <Bone className="aspect-square" />
            <Bone className="mt-4 h-4 w-24" />
            <Bone className="mt-2 h-5 w-40 max-w-full" />
            <Bone className="mt-2 h-5 w-32" />
            <div className="mt-4 flex items-center gap-4">
              <Bone className="h-10 w-36 rounded-full" />
              <Bone className="h-4 w-16" />
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

import { Bone, Skeleton } from "../Bone";

/* The search page while results load: dark header with title and search box, then a grid of result cards */
export default function SearchSkeleton() {
  return (
    <Skeleton label="Loading search results">
      <div className="bg-ink">
        <div className="mx-auto max-w-360 px-5 py-12 lg:px-10 lg:py-14">
          <Bone tone="dark" className="h-10 w-72 max-w-full" />
          <Bone tone="dark" className="mt-8 h-15 max-w-3xl" />
        </div>
      </div>
      <ul className="mx-auto grid max-w-360 grid-cols-2 gap-4 px-5 py-12 sm:grid-cols-3 lg:grid-cols-4 lg:px-10 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i}>
            <Bone className="aspect-[4/5]" />
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

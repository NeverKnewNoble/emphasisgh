import { Bone, Skeleton } from "../Bone";

/* A Shop section while it loads: the menu on the left, then a heading and a grid of product cards */
export default function ReadySectionSkeleton() {
  return (
    <Skeleton label="Loading products" className="mx-auto max-w-360 px-5 py-8 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12 lg:px-10 lg:py-12 xl:gap-16">
      <div className="mb-8 flex gap-2 lg:mb-0 lg:flex-col lg:gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Bone key={i} className="h-9 w-24 rounded-full lg:h-5 lg:w-36 lg:rounded-md" />
        ))}
      </div>
      <div>
        <Bone className="h-4 w-40" />
        <Bone className="mt-5 h-10 w-64" />
        <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <Bone className="aspect-square" />
              <Bone className="mt-4 h-5 w-3/4" />
              <Bone className="mt-2 h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </Skeleton>
  );
}

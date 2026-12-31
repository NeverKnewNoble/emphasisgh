import { Bone, Skeleton } from "../Bone";

/* A product type's list page while it streams in: breadcrumb row, sidebar, header and a grid of product cards */
export default function ProductTypeSkeleton() {
  return (
    <Skeleton label="Loading products" className="bg-white">
      <div className="mx-auto h-12 max-w-360 px-5 lg:px-10" />
      <div className="mx-auto grid max-w-360 grid-cols-1 gap-y-8 px-5 pt-4 pb-20 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-12 lg:px-10 xl:grid-cols-[21rem_minmax(0,1fr)]">
        <Bone className="hidden h-120 lg:row-span-2 lg:block" />
        <div>
          <Bone className="h-36" />
          <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Bone key={i} className="aspect-4/5" />
            ))}
          </div>
        </div>
      </div>
    </Skeleton>
  );
}

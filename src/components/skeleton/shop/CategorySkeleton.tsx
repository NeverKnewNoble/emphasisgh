import { Bone, Skeleton } from "../Bone";

/* A shop category while it streams in: breadcrumb row, dark header band, then a row of product cards */
export default function CategorySkeleton() {
  return (
    <Skeleton label="Loading category" className="bg-white">
      <div className="mx-auto h-12 max-w-360 px-5 lg:px-10" />
      <div className="bg-ink">
        <div className="mx-auto max-w-360 px-5 py-16 lg:px-10 lg:pl-98">
          <Bone tone="dark" className="h-12 w-2/3 max-w-md" />
          <Bone tone="dark" className="mt-6 h-4 w-full max-w-lg" />
          <Bone tone="dark" className="mt-3 h-4 w-4/5 max-w-md" />
        </div>
      </div>
      <div className="mx-auto grid max-w-360 grid-cols-2 gap-5 px-5 py-14 sm:grid-cols-3 lg:grid-cols-5 lg:px-10 lg:pl-98">
        {Array.from({ length: 5 }, (_, i) => (
          <Bone key={i} className="aspect-4/5" />
        ))}
      </div>
    </Skeleton>
  );
}

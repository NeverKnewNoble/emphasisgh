import { Bone, Skeleton } from "../Bone";

/* Product page while its details stream in: picture on the left, name, summary and options on the right */
export default function ProductSkeleton() {
  return (
    <Skeleton label="Loading product" className="mx-auto grid max-w-360 gap-10 px-5 pt-16 pb-24 lg:grid-cols-2 lg:px-10">
      <Bone className="aspect-square" />
      <div>
        <Bone className="h-10 w-3/4" />
        <Bone className="mt-6 h-4 w-full" />
        <Bone className="mt-3 h-4 w-5/6" />
        <Bone className="mt-10 h-24" />
      </div>
    </Skeleton>
  );
}

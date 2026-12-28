import { Bone, Skeleton } from "../Bone";

/* One ready-made product while it loads: photo, then name, description and buy box */
export default function ReadyItemSkeleton() {
  return (
    <Skeleton label="Loading product" className="mx-auto grid max-w-360 gap-10 px-5 pt-16 pb-24 lg:grid-cols-2 lg:px-10">
      <Bone className="aspect-square" />
      <div>
        <Bone className="h-10 w-3/4" />
        <Bone className="mt-6 h-4 w-full" />
        <Bone className="mt-10 h-24" />
      </div>
    </Skeleton>
  );
}

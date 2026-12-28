import type { TileGridSkeletonProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

/* Placeholder for an admin tiles page: header, summary line, then tiles laid out like TileGrid */
export default function TileGridSkeleton({ label, mediaRatio = "4 / 3", tiles = 6, before }: TileGridSkeletonProps) {
  return (
    <Skeleton label={label}>
      <PageHeaderSkeleton actions={1} />
      {before}
      <Bone tone="white" className="mb-4 h-5 w-64 max-w-full" />
      <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: tiles }, (_, i) => (
          <li key={i} aria-hidden className="flex flex-col overflow-hidden rounded-md bg-white ring-1 ring-line">
            <div style={{ aspectRatio: mediaRatio }}>
              <Bone className="h-full rounded-none" />
            </div>
            <div className="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-1">
              <Bone className="h-5 w-3/4" />
              <Bone className="h-4 w-1/2" />
            </div>
            <div className="mt-2 flex items-center gap-2 border-t border-line px-3 py-2">
              <Bone className="h-6 w-24 rounded-full" />
              <Bone className="ml-auto size-9" />
              <Bone className="size-9" />
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

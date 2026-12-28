import type { AdminPageHeaderSkeletonProps } from "@/types/skeleton";
import { Bone } from "../Bone";

/* Placeholder shaped like the admin PageHeader, on the admin's paper background */
export default function PageHeaderSkeleton({ back = false, description = true, actions = 0 }: AdminPageHeaderSkeletonProps) {
  return (
    <div className="mb-8">
      {back && <Bone tone="white" className="mb-3 h-5 w-36" />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Bone tone="white" className="h-9 w-60 max-w-full" />
          {description && <Bone tone="white" className="mt-2.5 h-5 w-[min(36rem,100%)]" />}
        </div>
        {actions > 0 && (
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: actions }, (_, i) => (
              <Bone key={i} tone="white" className="h-13 w-44 rounded-full" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

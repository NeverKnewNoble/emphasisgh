import type { AdminLoadingProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";

/* Generic admin placeholder (page Suspense fallbacks and the first browser read) */
export default function AdminLoading({ label }: AdminLoadingProps) {
  return (
    <Skeleton label={label}>
      <Bone tone="white" className="h-96" />
    </Skeleton>
  );
}

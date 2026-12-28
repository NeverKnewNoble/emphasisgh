import { Bone } from "../Bone";

/* The avatar, name and email at the top of the account side navigation while the session loads (large screens only) */
export default function AccountUserSkeleton() {
  return (
    <div aria-hidden className="mb-6 hidden items-center gap-3 lg:flex">
      <Bone className="size-12 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1">
        <Bone className="h-5 w-32" />
        <Bone className="mt-1.5 h-4 w-40 max-w-full" />
      </div>
    </div>
  );
}

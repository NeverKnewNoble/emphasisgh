import { Bone, Skeleton } from "../Bone";

/* a label above an input */
function FieldBones() {
  return (
    <div>
      <Bone className="h-5 w-32" />
      <Bone className="mt-2 h-12" />
    </div>
  );
}

/* Placeholder for /account/profile while the browser reads who is signed in */
export default function ProfileSkeleton() {
  return (
    <Skeleton label="Loading your profile">
      <div className="flex items-center gap-5">
        <Bone className="size-18 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <Bone className="h-10 w-48 max-w-full" />
          <Bone className="mt-2 h-5 w-80 max-w-full" />
        </div>
      </div>
      <div className="mt-10 flex flex-col gap-10">
        <div className="rounded-md border border-line px-5 pt-5 pb-6 sm:px-7">
          <Bone className="h-6 w-28" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <FieldBones />
            <FieldBones />
            <FieldBones />
            <FieldBones />
          </div>
        </div>
        <div className="rounded-md border border-line px-5 pt-5 pb-6 sm:px-7">
          <Bone className="h-6 w-24" />
          <div className="mt-6 grid gap-5">
            <FieldBones />
            <Bone className="h-5 w-64 max-w-full" />
          </div>
        </div>
        <Bone className="h-12 w-40 rounded-full" />
      </div>
    </Skeleton>
  );
}

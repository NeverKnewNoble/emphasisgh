import { Bone, Skeleton } from "../Bone";

/* Placeholder for the reset-password form while the emailed link's ?token= is read */
export default function AuthFormSkeleton() {
  return (
    <Skeleton label="Loading" className="h-80">
      <Bone className="h-10 w-72 max-w-full" />
      <Bone className="mt-4 h-5 w-64 max-w-full" />
      <Bone className="mt-8 h-5 w-32" />
      <Bone className="mt-2 h-12" />
      <Bone className="mt-8 h-13 rounded-full" />
    </Skeleton>
  );
}

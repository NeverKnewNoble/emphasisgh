import type { CheckoutStepBonesProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";

/* one numbered checkout step with its fields */
function StepBones({ fields }: CheckoutStepBonesProps) {
  return (
    <div className="rounded-md border border-line p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <Bone className="size-8 shrink-0 rounded-full" />
        <Bone className="h-6 w-44" />
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i}>
            <Bone className="h-5 w-32" />
            <Bone className="mt-2 h-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* Placeholder for /checkout: the step-by-step form on the left, the order summary on the right */
export default function CheckoutSkeleton() {
  return (
    <Skeleton label="Loading checkout" className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <div className="flex flex-col gap-6">
        <div>
          <Bone className="h-5 w-28" />
          <Bone className="mt-3 h-11 w-48" />
        </div>
        <StepBones fields={4} />
        <StepBones fields={2} />
      </div>
      <div className="rounded-md border border-line p-6 xl:self-start">
        <Bone className="h-6 w-40" />
        <ul className="mt-5 flex flex-col gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <li key={i} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-3">
              <Bone className="aspect-square" />
              <div>
                <Bone className="h-5 w-32 max-w-full" />
                <Bone className="mt-2 h-4 w-20" />
              </div>
              <Bone className="h-5 w-14" />
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5">
          <Bone className="h-5" />
          <Bone className="h-5" />
        </div>
        <Bone className="mt-5 h-8" />
        <Bone className="mt-6 h-13 rounded-full" />
      </div>
    </Skeleton>
  );
}

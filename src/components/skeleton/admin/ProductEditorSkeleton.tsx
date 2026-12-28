import type { FieldSkeletonProps, ProductEditorSkeletonProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

const panel = "rounded-md bg-white px-5 pt-4 pb-5 ring-1 ring-line";

/* A label and an input */
function Field({ tall }: FieldSkeletonProps) {
  return (
    <div>
      <Bone className="mb-1.5 h-4 w-24" />
      <Bone className={tall ? "h-28" : "h-11"} />
    </div>
  );
}

/* The product form while its lists (and the product, when editing) load:
   Details, Photos, Price and Variations panels, then the Visibility, preview and save column */
export default function ProductEditorSkeleton({ label = "Loading product" }: ProductEditorSkeletonProps) {
  return (
    <Skeleton label={label}>
      <PageHeaderSkeleton back />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className={panel}>
            <Bone className="mb-4 h-6 w-20" />
            <div className="flex flex-col gap-4">
              <Field />
              <Field />
              <Field tall />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field />
                <Field />
              </div>
            </div>
          </div>

          <div className={panel}>
            <Bone className="mb-1 h-6 w-20" />
            <Bone className="mb-4 h-4 w-72 max-w-full" />
            <Bone className="mb-5 h-32" />
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 3 }, (_, i) => (
                <Bone key={i} className="aspect-square" />
              ))}
            </div>
          </div>

          <div className={panel}>
            <Bone className="mb-4 h-6 w-16" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field />
              <Field />
            </div>
            <Bone className="mt-5 h-24" />
          </div>

          <div className={panel}>
            <Bone className="mb-1 h-6 w-24" />
            <Bone className="mb-4 h-4 w-64 max-w-full" />
            <div className="flex flex-wrap gap-2">
              {["w-24", "w-32", "w-28", "w-20"].map((w) => (
                <Bone key={w} className={`h-10 rounded-full ${w}`} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className={panel}>
            <Bone className="mb-3 h-6 w-24" />
            <div className="flex flex-col gap-2">
              <Bone className="h-[4.25rem]" />
              <Bone className="h-[4.25rem]" />
            </div>
          </div>

          <div className="rounded-md bg-white p-5 ring-1 ring-line">
            <Bone className="h-4 w-40" />
            <Bone className="mt-3 aspect-square" />
            <Bone className="mt-3 h-5 w-36" />
            <Bone className="mt-1.5 h-4 w-28" />
          </div>

          <Bone tone="white" className="h-12 rounded-full" />
        </div>
      </div>
    </Skeleton>
  );
}

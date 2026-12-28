import { Bone, Skeleton } from "../Bone";

/* Category rows while GET /api/admin/categories loads: move buttons, picture, name, sections, then show switch and links */
export default function CategoriesSkeleton() {
  return (
    <Skeleton label="Loading categories">
      <ul className="flex flex-col gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="rounded-md bg-white ring-1 ring-line">
            <div className="flex flex-wrap items-start gap-4 p-4 sm:flex-nowrap sm:p-5">
              <div className="flex flex-col gap-1">
                <Bone className="size-8" />
                <Bone className="size-8" />
              </div>
              <Bone className="size-18 shrink-0" />
              <div className="min-w-0 flex-1 basis-60">
                <Bone className="h-6 w-44 max-w-full" />
                <Bone className="mt-1.5 h-4 w-52 max-w-full" />
                <Bone className="mt-2 h-4 w-full max-w-[60ch]" />
                <div className="mt-3 flex flex-wrap gap-2">
                  {["w-28", "w-24", "w-32"].map((w) => (
                    <Bone key={w} className={`h-7 rounded-full ${w}`} />
                  ))}
                </div>
              </div>
              <div className="flex w-full items-center justify-between gap-4 border-t border-line pt-4 sm:w-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <Bone className="h-7 w-28 rounded-full" />
                <Bone className="h-5 w-36" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

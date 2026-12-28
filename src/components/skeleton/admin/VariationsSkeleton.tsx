import { Bone, Skeleton } from "../Bone";

const CHOICES = [
  ["w-20", "w-24", "w-28", "w-20"],
  ["w-32", "w-28", "w-36"],
  ["w-16", "w-16", "w-20", "w-16", "w-20"],
];

/* Variation cards while GET /api/admin/variations loads: name, summary line, edit and delete, then the choices */
export default function VariationsSkeleton() {
  return (
    <Skeleton label="Loading variations">
      <ul className="flex flex-col gap-4">
        {CHOICES.map((choices, i) => (
          <li key={i} className="rounded-md bg-white p-5 ring-1 ring-line">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Bone className="h-6 w-36" />
                <Bone className="mt-1.5 h-4 w-72 max-w-full" />
              </div>
              <Bone className="h-5 w-24" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {choices.map((w, j) => (
                <Bone key={j} className={`h-8 rounded-full ${w}`} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Skeleton>
  );
}

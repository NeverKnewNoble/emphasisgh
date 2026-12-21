import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/training/TrainingItemEditor";
import { EditorSkeleton } from "@/components/admin/SaveBar";
import { TRAINING_SESSIONS } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Course" };

/* the sample items are prebuilt; items the admin adds render on request */
export function generateStaticParams() {
  return TRAINING_SESSIONS.map((x) => ({ id: x.id }));
}

export default function Page({ params, searchParams }: PageProps<"/admin/training/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/training/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor courseId={id} added={query.added === "1"} />;
}

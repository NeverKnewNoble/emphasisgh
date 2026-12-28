import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/training/TrainingItemEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Course" };

export default function Page({ params, searchParams }: PageProps<"/admin/training/[id]">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading course" side="fields" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/training/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor courseId={id} added={query.added === "1"} />;
}

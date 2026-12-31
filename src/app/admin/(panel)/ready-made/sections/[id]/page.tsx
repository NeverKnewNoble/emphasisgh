import type { Metadata } from "next";
import { Suspense } from "react";
import ReadySectionEditor from "@/components/admin/ready/ReadySectionEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Shop section" };

export default function Page({ params, searchParams }: PageProps<"/admin/ready-made/sections/[id]">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading section" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/ready-made/sections/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ReadySectionEditor sectionId={id} added={query.added === "1"} />;
}

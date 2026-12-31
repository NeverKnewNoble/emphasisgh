import type { Metadata } from "next";
import { Suspense } from "react";
import ReadySectionEditor from "@/components/admin/ready/ReadySectionEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Add a Shop section" };

export default function Page({ searchParams }: PageProps<"/admin/ready-made/sections/new">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading section" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

/* ?group=Clothing starts the new section under that heading */
async function Content({ searchParams }: Pick<PageProps<"/admin/ready-made/sections/new">, "searchParams">) {
  const { group } = await searchParams;
  return <ReadySectionEditor group={typeof group === "string" ? group.slice(0, 60) : undefined} />;
}

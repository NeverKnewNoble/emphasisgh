import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/slides/SlideEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Banner" };

export default function Page({ params, searchParams }: PageProps<"/admin/home-page/[id]">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading banner" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/home-page/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor slideId={id} added={query.added === "1"} />;
}

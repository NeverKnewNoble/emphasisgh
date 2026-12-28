import type { Metadata } from "next";
import { Suspense } from "react";
import ReadyItemEditor from "@/components/admin/ReadyItemEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Product for sale" };

export default function Page({ params, searchParams }: PageProps<"/admin/ready-made/[id]">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading product" side="fields" mainPanels={3} sidePanels={2} />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/ready-made/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ReadyItemEditor itemId={id} added={query.added === "1"} />;
}

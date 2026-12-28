import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/promotions/DealEditor";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";

export const metadata: Metadata = { title: "Deal" };

export default function Page({ params, searchParams }: PageProps<"/admin/promotions/[id]">) {
  return (
    <Suspense fallback={<ItemEditorSkeleton label="Loading deal" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/promotions/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor dealId={id} added={query.added === "1"} />;
}

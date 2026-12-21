import type { Metadata } from "next";
import { Suspense } from "react";
import ReadyItemEditor from "@/components/admin/ReadyItemEditor";
import { EditorSkeleton } from "@/components/admin/SaveBar";
import { READY_ITEMS } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Product for sale" };

/* the sample products are prebuilt; products the admin adds render on request */
export function generateStaticParams() {
  return READY_ITEMS.map((i) => ({ id: i.id }));
}

export default function Page({ params, searchParams }: PageProps<"/admin/ready-made/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/ready-made/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ReadyItemEditor itemId={id} added={query.added === "1"} />;
}

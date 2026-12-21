import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/promotions/DealEditor";
import { EditorSkeleton } from "@/components/admin/SaveBar";
import { PROMO_DEALS } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Deal" };

/* the sample items are prebuilt; items the admin adds render on request */
export function generateStaticParams() {
  return PROMO_DEALS.map((x) => ({ id: x.id }));
}

export default function Page({ params, searchParams }: PageProps<"/admin/promotions/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/promotions/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor dealId={id} added={query.added === "1"} />;
}

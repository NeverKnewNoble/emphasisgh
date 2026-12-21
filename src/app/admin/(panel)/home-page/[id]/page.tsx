import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/slides/SlideEditor";
import { EditorSkeleton } from "@/components/admin/SaveBar";
import { HERO_SLIDES } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Slide" };

/* the sample items are prebuilt; items the admin adds render on request */
export function generateStaticParams() {
  return HERO_SLIDES.map((x) => ({ id: x.id }));
}

export default function Page({ params, searchParams }: PageProps<"/admin/home-page/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/admin/home-page/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <Editor slideId={id} added={query.added === "1"} />;
}

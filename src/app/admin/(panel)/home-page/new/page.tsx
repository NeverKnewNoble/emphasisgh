import type { Metadata } from "next";
import { Suspense } from "react";
import Editor from "@/components/admin/slides/SlideEditor";
import { EditorSkeleton } from "@/components/admin/SaveBar";

export const metadata: Metadata = { title: "Add a slide" };

/* ?kind=image adds a picture slide, ?kind=banner a text slide */
export default function Page({ searchParams }: PageProps<"/admin/home-page/new">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/admin/home-page/new">, "searchParams">) {
  const { kind } = await searchParams;
  return <Editor newKind={kind === "banner" ? "banner" : "image"} />;
}

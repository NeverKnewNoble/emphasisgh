import type { Metadata } from "next";
import { Suspense } from "react";
import ReadyItemView, { ReadyItemSkeleton } from "@/components/ready/ReadyItemView";
import { READY_ITEMS } from "@/utils/sampleData";

/* The sample items are prebuilt; items the admin adds later render on request */
export function generateStaticParams() {
  return READY_ITEMS.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/ready-made/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = READY_ITEMS.find((i) => i.slug === slug);
  return { title: `${item?.name ?? "Ready-made"} | EMFARSIS`, description: item?.description };
}

export default function ReadyItemPage({ params }: PageProps<"/ready-made/[slug]">) {
  return (
    <div className="bg-white">
      <Suspense fallback={<ReadyItemSkeleton />}>
        <ReadyItemContent params={params} />
      </Suspense>
    </div>
  );
}

async function ReadyItemContent({ params }: { params: PageProps<"/ready-made/[slug]">["params"] }) {
  const { slug } = await params;
  return <ReadyItemView slug={slug} />;
}

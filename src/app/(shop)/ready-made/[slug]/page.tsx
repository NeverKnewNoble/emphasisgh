import type { Metadata } from "next";
import { Suspense } from "react";
import ReadyItemView from "@/components/ready/ReadyItemView";
import ReadyItemSkeleton from "@/components/skeleton/shop/ReadyItemSkeleton";
import type { ReadyItemContentProps } from "@/types/site";
import { notFound } from "next/navigation";
import { getLiveReadyItem, listLiveReadyItems } from "@/app/api/_lib/catalog";
import { atLeastOne } from "@/utils/staticParams";

/* Active items are prebuilt; items the admin adds later render on request */
export async function generateStaticParams() {
  return atLeastOne((await listLiveReadyItems()).map((i) => ({ slug: i.slug })), { slug: "__placeholder__" });
}

export async function generateMetadata({ params }: PageProps<"/ready-made/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = await getLiveReadyItem(slug);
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

async function ReadyItemContent({ params }: ReadyItemContentProps) {
  const { slug } = await params;
  if (!(await getLiveReadyItem(slug))) notFound();
  return <ReadyItemView slug={slug} />;
}

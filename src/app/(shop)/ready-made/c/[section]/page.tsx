import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ReadySectionView from "@/components/ready/ReadySectionView";
import ReadySectionSkeleton from "@/components/skeleton/shop/ReadySectionSkeleton";
import type { ReadySectionContentProps } from "@/types/site";
import { listLiveReadySections } from "@/app/api/_lib/catalog";
import { shopGroups } from "@/utils/readyItems";
import { atLeastOne } from "@/utils/staticParams";

/* A visible section (e.g. "t-shirts") or a whole group ("clothing", from "Shop all clothing");
   a section wins when both use the same web address */
async function findListing(slug: string) {
  const sections = await listLiveReadySections();
  const section = sections.find((s) => s.slug === slug);
  if (section) return { name: section.name, group: section.group };
  const group = shopGroups(sections).find((g) => g.slug === slug);
  return group ? { name: group.name, group: undefined } : null;
}

/* Visible sections and groups are prebuilt; ones the admin adds later render on request */
export async function generateStaticParams() {
  const sections = await listLiveReadySections();
  const slugs = new Set([...sections.map((s) => s.slug), ...shopGroups(sections).map((g) => g.slug)]);
  return atLeastOne([...slugs].map((section) => ({ section })), { section: "__placeholder__" });
}

export async function generateMetadata({ params }: PageProps<"/ready-made/c/[section]">): Promise<Metadata> {
  const { section } = await params;
  const listing = await findListing(section);
  return {
    title: `${listing?.name ?? "Shop"} | EMFARSIS`,
    description: listing
      ? `${listing.name}${listing.group ? ` in ${listing.group.toLowerCase()}` : ""}, designed and printed in the EMFARSIS studio and ready to buy.`
      : undefined,
  };
}

export default function ReadySectionPage({ params }: PageProps<"/ready-made/c/[section]">) {
  return (
    <div className="bg-white">
      <Suspense fallback={<ReadySectionSkeleton />}>
        <ReadySectionContent params={params} />
      </Suspense>
    </div>
  );
}

async function ReadySectionContent({ params }: ReadySectionContentProps) {
  const { section } = await params;
  if (!(await findListing(section))) notFound();
  return <ReadySectionView slug={section} />;
}

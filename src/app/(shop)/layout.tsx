import { HydrationBoundary } from "@tanstack/react-query";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import { TAGS } from "@/app/api/_lib/cache";
import { getMenu, getSiteContent, listShopCategories } from "@/app/api/_lib/catalog";
import { hydrate } from "@/app/api/_lib/hydrate";
import { siteKeys } from "@/queries/site";
import { searchStarters } from "@/utils/catalog";

/* All three reads are cached ("use cache" + tags), so every shop page still prerenders.
   Site content goes into the browser cache as ["site"], which useSiteContent() reads. */
export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [menu, site, categories] = await Promise.all([getMenu(), getSiteContent(), listShopCategories()]);
  const state = await hydrate([{ queryKey: siteKeys.content, data: site }], [TAGS.site, TAGS.ready]);

  return (
    <HydrationBoundary state={state}>
      <Navbar menu={menu} searchStarters={searchStarters(categories)} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </HydrationBoundary>
  );
}

import Link from "next/link";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductArt from "@/components/products/ProductArt";
import Breadcrumb from "@/components/shop/Breadcrumb";
import CategorySidebar from "@/components/shop/CategorySidebar";
import type { ProductTypeViewProps } from "@/types/shop";
import { getShopCategory } from "@/app/api/_lib/catalog";
import { formatCedi, pluralise } from "@/utils/format";

/* A menu item with two or more products, e.g. "Backdrop banners": the category's sidebar on the
   left and a grid of its products; each card opens that product's order form */
export default async function ProductTypeView({ type }: ProductTypeViewProps) {
  const cat = await getShopCategory(type.categorySlug);

  return (
    <div className="bg-white">
      <Breadcrumb
        crumbs={[
          { label: "Home", href: "/" },
          { label: type.categoryName, href: `/shop/${type.categorySlug}` },
        ]}
        current={type.name}
      />

      <div className="mx-auto grid max-w-360 grid-cols-1 gap-y-8 px-5 pt-4 pb-20 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-12 lg:px-10 lg:pb-24 xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* Header: name, intro and the type's picture when it has one */}
        <header className="flex flex-col gap-6 rounded-md bg-paper p-6 sm:flex-row sm:items-center sm:p-8 lg:col-start-2 lg:row-start-1">
          <div className="min-w-0 flex-1">
            {type.groupName && <p className="text-[14px] font-semibold text-cyan-ink">{type.groupName}</p>}
            <h1 className="mt-1 font-display text-[clamp(1.5rem,2.72vw,2.2rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-balance">
              {type.name}
            </h1>
            {type.intro && <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-ink/80">{type.intro}</p>}
            <p className="mt-3 text-[14px] text-graphite">{pluralise(type.products.length, "product")}</p>
          </div>
          {type.picture && (
            <div className="aspect-4/3 w-full shrink-0 overflow-hidden rounded-md sm:w-56 lg:w-64">
              {/* eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin */}
              <img src={type.picture} alt="" className="h-full w-full object-cover" />
            </div>
          )}
        </header>

        {/* Sidebar: the category's groups with this type marked */}
        {cat && (
          <aside className="lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
            <CategorySidebar cat={cat} currentSlug={type.slug} />
          </aside>
        )}

        {/* Products */}
        <section aria-label={`${type.name} products`} className="lg:col-start-2 lg:row-start-2">
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {type.products.map((p) => (
              <li key={p.slug} className="relative">
                <Link
                  href={p.href}
                  className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
                >
                  <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper transition-colors group-hover:border-ink/30">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
                      <img
                        src={p.image}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    ) : (
                      <div className="h-full w-full p-[10%] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                        <ProductArt kind={p.art} color={p.color} />
                      </div>
                    )}
                  </div>
                  <h2 className="mt-4 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{p.name}</h2>
                  <p className="mt-1 text-[15px]">
                    From <span className="font-semibold">{formatCedi(p.price)}</span>
                  </p>
                  {p.summary && <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-graphite">{p.summary}</p>}
                </Link>
                <FavouriteButton
                  className="absolute top-3 right-3"
                  item={{
                    id: `${type.categorySlug}/${p.slug}`,
                    href: p.href,
                    name: p.name,
                    categoryName: type.categoryName,
                    art: p.art,
                    color: p.color,
                    price: p.price,
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

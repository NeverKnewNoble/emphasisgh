import Link from "next/link";
import Carousel from "./Carousel";
import ProductArt from "@/components/products/ProductArt";
import { CATEGORY_TILES } from "@/utils/sampleData";

export default function ShopCategories() {
  return (
    <section aria-labelledby="categories-title" className="bg-white pt-4 pb-16 sm:pb-20">
      <div className="reveal mx-auto max-w-360">
        <h2
          id="categories-title"
          className="mb-8 px-5 font-display text-[clamp(1.9rem,3.5vw,2.8rem)] font-bold leading-[1.1] tracking-[-0.03em] lg:px-10"
        >
          Shop by category
        </h2>

        <Carousel labelledBy="categories-title" itemsLabel="categories" arrowTop="clamp(5.5rem, 8vw, 6.5rem)">
          {CATEGORY_TILES.map(({ label, href, art, color, tone }) => (
            <li
              key={href}
              className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-[22%] lg:w-[calc((100%-7*1.25rem)/7.5)]"
            >
              <Link
                href={href}
                className="lift group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-colors hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan outline-none"
              >
                <div
                  className={`aspect-square ${tone ?? "bg-ink bg-[radial-gradient(circle_at_50%_40%,#2a2e35,#111111_70%)]"}`}
                >
                  <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                    <ProductArt kind={art} color={color} />
                  </div>
                </div>
                <span className="flex min-h-17 items-center px-4 py-3 text-[16px] font-semibold leading-snug">
                  {label}
                </span>
              </Link>
            </li>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

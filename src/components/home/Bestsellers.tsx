import Link from "next/link";
import Carousel from "./Carousel";
import ProductArt from "@/components/products/ProductArt";
import { formatCedi } from "@/utils/format";
import { BESTSELLERS } from "@/utils/sampleData";

export default function Bestsellers() {
  return (
    <section aria-labelledby="bestsellers-title" className="bg-white pb-20 sm:pb-24">
      <div className="mx-auto max-w-360">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 px-5 lg:px-10">
          <h2
            id="bestsellers-title"
            className="font-display text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-[1.1] tracking-[-0.03em]"
          >
            Bestsellers on sale
          </h2>
          <Link
            href="/sale"
            className="text-[15px] font-semibold text-cyan-ink underline-offset-4 hover:underline focus-visible:underline outline-none"
          >
            Shop all sale
          </Link>
        </div>

        <Carousel labelledBy="bestsellers-title" itemsLabel="bestsellers">
          {BESTSELLERS.map(({ name, href, art, color, was, now, unit, offer }) => (
            <li
              key={href}
              className="w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-5*1.25rem)/5.4)]"
            >
              <Link
                href={href}
                className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
              >
                <div className="aspect-square overflow-hidden rounded-md bg-cyan bg-[radial-gradient(circle_at_50%_35%,#3dbdf9,#07aaf7_45%,#0590d2)]">
                  <div className="h-full w-full p-[6%] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                    <ProductArt kind={art} color={color} />
                  </div>
                </div>
                <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">
                  {name}
                </h3>
                <p className="mt-1.5 text-[16px]">
                  {was !== undefined && (
                    <>
                      <span className="sr-only">Was </span>
                      <s className="text-graphite">{formatCedi(was)}</s>{" "}
                      <span className="sr-only">now </span>
                    </>
                  )}
                  <span className="font-semibold">{formatCedi(now)}</span>
                </p>
                <p className="mt-0.5 text-[14px] text-graphite">{unit}</p>
                <p className="mt-1.5 text-[14px] font-semibold text-cyan-ink">{offer}</p>
              </Link>
            </li>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

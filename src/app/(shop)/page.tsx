import Hero from "@/components/home/Hero";
import PromoTiles from "@/components/home/PromoTiles";
import CardFinishes from "@/components/home/CardFinishes";
import ShopCategories from "@/components/home/ShopCategories";
import Bestsellers from "@/components/home/Bestsellers";
import ShopCta from "@/components/home/ShopCta";

export default function Home() {
  return (
    <>
      <Hero />
      <CardFinishes />
      <ShopCategories />
      <PromoTiles />
      <Bestsellers />
      <ShopCta />
    </>
  );
}

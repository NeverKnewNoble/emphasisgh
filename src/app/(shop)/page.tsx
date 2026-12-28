import Hero from "@/components/home/Hero";
// import PromoTiles from "@/components/home/PromoTiles";
import PromoBlocks from "@/components/home/PromoBlocks";
import CardFinishes from "@/components/home/CardFinishes";
import ShopCategories from "@/components/home/ShopCategories";
import Bestsellers from "@/components/home/Bestsellers";
import ReadyToBuy from "@/components/home/ReadyToBuy";
import ShopCta from "@/components/home/ShopCta";

export default function Home() {
  return (
    <>
      <Hero />
      <CardFinishes />
      <ShopCategories />
      <PromoBlocks />
      {/* T-shirt and mug deal tiles, hidden for now */}
      {/* <PromoTiles /> */}
      <Bestsellers />
      <ReadyToBuy />
      <ShopCta />
    </>
  );
}

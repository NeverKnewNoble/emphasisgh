import type { Metadata } from "next";
import FavouritesView from "@/components/favourites/FavouritesView";

export const metadata: Metadata = { title: "Favourites | EMFARSIS" };

export default function FavouritesPage() {
  return <FavouritesView />;
}

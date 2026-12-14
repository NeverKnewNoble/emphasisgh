import type { Metadata } from "next";
import HeroSlidesEditor from "@/components/admin/HeroSlidesEditor";

export const metadata: Metadata = { title: "Home page" };

export default function AdminHomePage() {
  return <HeroSlidesEditor />;
}

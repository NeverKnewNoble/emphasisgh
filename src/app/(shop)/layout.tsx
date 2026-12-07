import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </>
  );
}

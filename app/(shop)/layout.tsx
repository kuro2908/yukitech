import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CompareBar } from "@/components/compare-bar";
import { COMPARE_MAX, readCompareIds } from "@/lib/cart";
import { getProductsByIds } from "@/lib/catalog";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const compare = getProductsByIds(await readCompareIds()).map((p) => ({ id: p.id, name: p.name, image: p.image, category_name: p.category_name }));
  return (
    <>
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <CompareBar items={compare} max={COMPARE_MAX} />
    </>
  );
}

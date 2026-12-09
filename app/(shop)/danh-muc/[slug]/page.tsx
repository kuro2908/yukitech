import { notFound } from "next/navigation";
import { getCategory } from "@/lib/catalog";
import { ProductListing, type SP } from "@/components/product-listing";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = getCategory((await params).slug);
  return { title: c?.name ?? "Danh mục" };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category || !category.is_visible) notFound();
  return <ProductListing sp={await searchParams} category={category} basePath={`/danh-muc/${slug}`} />;
}

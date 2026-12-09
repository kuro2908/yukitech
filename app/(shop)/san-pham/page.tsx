import type { Metadata } from "next";
import { ProductListing, type SP } from "@/components/product-listing";

export const metadata: Metadata = { title: "Tất cả sản phẩm" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  return <ProductListing sp={await searchParams} basePath="/san-pham" />;
}

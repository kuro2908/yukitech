import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { productForEdit, productFormOptions } from "@/components/admin/product-form-data";

export const metadata = { title: "Chỉnh sửa sản phẩm" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = productForEdit(Number(id));
  if (!product) notFound();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/san-pham" className="link text-sm">← Danh sách sản phẩm</Link>
          <h1 className="mt-1 text-2xl font-bold">Chỉnh sửa: {product.name}</h1>
        </div>
        {product.is_visible ? (
          <Link href={`/san-pham/${product.slug}`} target="_blank" className="btn-outline btn-sm">
            <ExternalLink className="size-4" /> Xem trên cửa hàng
          </Link>
        ) : null}
      </div>
      <ProductForm key={product.id} product={product} {...productFormOptions()} />
    </div>
  );
}

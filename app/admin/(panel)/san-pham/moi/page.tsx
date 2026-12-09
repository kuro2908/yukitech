import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { productFormOptions } from "@/components/admin/product-form-data";

export const metadata = { title: "Thêm sản phẩm" };

export default function NewProduct() {
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/san-pham" className="link text-sm">← Danh sách sản phẩm</Link>
        <h1 className="mt-1 text-2xl font-bold">Thêm sản phẩm mới</h1>
      </div>
      <ProductForm {...productFormOptions()} />
    </div>
  );
}

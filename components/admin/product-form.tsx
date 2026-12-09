"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, useTransition } from "react";
import { ImagePlus, Info, Loader2, X } from "lucide-react";
import { saveProductAction } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/auth";
import { FieldError, Notice, cx } from "../ui";

type Opt = { id: number; name: string };
export type SpecDefLite = { id: number; category_id: number; group_name: string; label: string; unit: string | null; tooltip: string | null; data_type: string };
export type ProductInput = {
  id: number;
  name: string;
  slug: string;
  category_id: number;
  brand_id: number;
  model: string | null;
  short_desc: string | null;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  badge: string | null;
  pros: string;
  cons: string;
  warranty_months: number;
  is_visible: number;
  is_featured: number;
  image: string | null;
  gallery: string[];
  tags: string[];
  specs: Record<number, string>;
};

export function ProductForm({ product, categories, brands, specDefs }: { product?: ProductInput; categories: Opt[]; brands: Opt[]; specDefs: SpecDefLite[] }) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(saveProductAction, {});
  const [, start] = useTransition();
  const [categoryId, setCategoryId] = useState<number>(product?.category_id ?? categories[0]?.id ?? 0);
  const [previews, setPreviews] = useState<string[]>([]);
  const [keep, setKeep] = useState<string[]>(product?.gallery ?? []);
  const e = state.errors ?? {};

  const groups = useMemo(() => {
    const m = new Map<string, SpecDefLite[]>();
    for (const d of specDefs.filter((d) => d.category_id === categoryId)) m.set(d.group_name, [...(m.get(d.group_name) ?? []), d]);
    return [...m.entries()];
  }, [specDefs, categoryId]);

  const input = (name: string, label: string, opts: { value?: string | number | null; required?: boolean; placeholder?: string; type?: string; help?: string } = {}) => (
    <div>
      <label className="label" htmlFor={`p-${name}`}>
        {label} {opts.required && <span className="text-danger">*</span>}
      </label>
      <input
        id={`p-${name}`}
        name={name}
        type={opts.type ?? "text"}
        defaultValue={opts.value ?? ""}
        placeholder={opts.placeholder}
        className={cx("input", e[name] && "input-error")}
      />
      {opts.help && !e[name] && <p className="mt-1 text-xs text-subtle">{opts.help}</p>}
      <FieldError msg={e[name]} />
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        start(() => dispatch(fd));
      }}
      className="grid gap-6 xl:grid-cols-[1fr_360px]"
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="space-y-6">
        {state.message && !state.ok && <Notice tone="error">{state.message}</Notice>}
        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold">Thông tin cơ bản</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">{input("name", "Tên sản phẩm", { value: product?.name, required: true, placeholder: "VD: Chuột Logitech G Pro X Superlight 2" })}</div>
            {input("slug", "Đường dẫn (slug)", { value: product?.slug, help: "Để trống sẽ tự tạo từ tên sản phẩm." })}
            {input("model", "Model / mã nhà sản xuất", { value: product?.model })}
            <div>
              <label className="label" htmlFor="p-category">
                Danh mục <span className="text-danger">*</span>
              </label>
              <select id="p-category" name="category_id" value={categoryId} onChange={(ev) => setCategoryId(Number(ev.target.value))} className={cx("input", e.category_id && "input-error")}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <FieldError msg={e.category_id} />
            </div>
            <div>
              <label className="label" htmlFor="p-brand">
                Thương hiệu <span className="text-danger">*</span>
              </label>
              <select id="p-brand" name="brand_id" defaultValue={product?.brand_id ?? ""} className={cx("input", e.brand_id && "input-error")}>
                <option value="">— Chọn thương hiệu —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <FieldError msg={e.brand_id} />
            </div>
            <div className="md:col-span-2">{input("short_desc", "Mô tả ngắn", { value: product?.short_desc, placeholder: "Một câu nổi bật hiển thị trên thẻ sản phẩm" })}</div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="p-description">Mô tả chi tiết</label>
              <textarea id="p-description" name="description" rows={5} defaultValue={product?.description ?? ""} className="input" />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <div>
            <h2 className="font-display text-lg font-bold">Thông số kỹ thuật</h2>
            <p className="text-sm text-muted">
              Cấu trúc thông số thay đổi theo danh mục đã chọn.{" "}
              <Link href="/admin/thong-so" className="link">Cấu hình nhóm thông số</Link>
            </p>
          </div>
          {groups.length === 0 && <p className="text-sm text-subtle">Danh mục này chưa có thông số nào.</p>}
          {groups.map(([g, defs]) => (
            <fieldset key={`${categoryId}-${g}`} className="rounded-xl border border-line p-4">
              <legend className="px-2 text-sm font-semibold text-primary">{g}</legend>
              <div className="grid gap-4 md:grid-cols-2">
                {defs.map((d) => (
                  <div key={d.id}>
                    <label className="label flex items-center gap-1" htmlFor={`spec-${d.id}`}>
                      {d.label}
                      {d.unit && <span className="text-subtle">({d.unit})</span>}
                      {d.tooltip && (
                        <span title={d.tooltip} className="text-subtle">
                          <Info className="size-3.5" />
                        </span>
                      )}
                    </label>
                    <input
                      id={`spec-${d.id}`}
                      name={`spec_${d.id}`}
                      inputMode={d.data_type === "number" ? "decimal" : undefined}
                      defaultValue={product?.category_id === categoryId ? (product?.specs[d.id] ?? "") : ""}
                      placeholder={d.data_type === "number" ? "Số" : ""}
                      className={cx("input", e[`spec_${d.id}`] && "input-error")}
                    />
                    <FieldError msg={e[`spec_${d.id}`]} />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold">Ưu / nhược điểm & thẻ tư vấn</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor="p-pros">Ưu điểm (mỗi dòng một ý)</label>
              <textarea id="p-pros" name="pros" rows={4} defaultValue={product?.pros ?? ""} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="p-cons">Nhược điểm (mỗi dòng một ý)</label>
              <textarea id="p-cons" name="cons" rows={4} defaultValue={product?.cons ?? ""} className="input" />
            </div>
            <div className="md:col-span-2">
              {input("tags", "Thẻ cho bộ tư vấn", {
                value: product?.tags.join(", "),
                placeholder: "gaming, wireless, lightweight",
                help: "Bộ tư vấn SmartChoice so khớp các thẻ này với trọng số tiêu chí của từng lựa chọn.",
              })}
            </div>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold">Giá & kho</h2>
          {input("price", "Giá bán (₫)", { value: product?.price, required: true, type: "number" })}
          {input("compare_price", "Giá gốc (₫)", { value: product?.compare_price, type: "number", help: "Để trống nếu không giảm giá." })}
          {input("stock", "Tồn kho", { value: product?.stock ?? 0, required: true, type: "number" })}
          {input("warranty_months", "Bảo hành (tháng)", { value: product?.warranty_months ?? 24, type: "number" })}
          {input("badge", "Nhãn nổi bật", { value: product?.badge, placeholder: "VD: Mới, Bán chạy, -15%" })}
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="is_visible" defaultChecked={product ? !!product.is_visible : true} className="size-4 accent-primary" /> Hiển thị trên cửa hàng
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="is_featured" defaultChecked={!!product?.is_featured} className="size-4 accent-primary" /> Sản phẩm nổi bật (trang chủ)
          </label>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold">Hình ảnh</h2>
          {product?.image && (
            <div>
              <p className="label">Ảnh chính hiện tại</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.image} alt="" className="aspect-square w-full rounded-xl border border-line bg-primary-tint object-contain" />
            </div>
          )}
          {input("image_url", "Đường dẫn ảnh chính", { value: product?.image, placeholder: "/images/products/... hoặc https://", help: "Có thể dùng URL ngoài, hoặc để trống và tải ảnh lên." })}
          {keep.length > 0 && (
            <div>
              <p className="label">Thư viện ảnh</p>
              <div className="grid grid-cols-4 gap-2">
                {keep.map((g) => (
                  <div key={g} className="relative">
                    <input type="hidden" name="keep_gallery" value={g} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g} alt="" className="aspect-square w-full rounded-lg border border-line object-cover" />
                    <button type="button" onClick={() => setKeep((k) => k.filter((x) => x !== g))} className="absolute -top-1.5 -right-1.5 rounded-full bg-danger p-0.5 text-white" aria-label="Bỏ ảnh">
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <label className={cx("flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted hover:border-primary", e.images ? "border-danger" : "border-outline")}>
            <ImagePlus className="size-7 text-primary" />
            Tải ảnh lên (PNG, JPG, WEBP – tối đa 5MB/ảnh)
            <input
              type="file"
              name="images"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="sr-only"
              onChange={(ev) => setPreviews(Array.from(ev.target.files ?? []).map((f) => URL.createObjectURL(f)))}
            />
          </label>
          <FieldError msg={e.images} />
          {previews.length > 0 && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {previews.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p} src={p} alt="" className="aspect-square w-full rounded-lg border border-line object-cover" />
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="set_main_from_upload" defaultChecked={!product?.image} className="size-4 accent-primary" /> Dùng ảnh tải lên đầu tiên làm ảnh chính
              </label>
            </>
          )}
        </section>

        <div className="sticky bottom-4 z-10 flex gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-pop backdrop-blur">
          <Link href="/admin/san-pham" className="btn-outline flex-1 bg-white">Hủy</Link>
          <button disabled={pending} className="btn-primary flex-1">
            {pending && <Loader2 className="size-4 animate-spin" />} {product ? "Lưu thay đổi" : "Tạo sản phẩm"}
          </button>
        </div>
      </div>
    </form>
  );
}

import "server-only";
import { getDb } from "@/lib/db";
import { getBrands, getCategories, getProduct } from "@/lib/catalog";
import type { ProductInput, SpecDefLite } from "./product-form";

export function productFormOptions() {
  const categories = getCategories(true).map((c) => ({ id: c.id, name: c.name + (c.is_visible ? "" : " (ẩn)") }));
  const brands = getBrands(true).map((b) => ({ id: b.id, name: b.name }));
  const specDefs = getDb()
    .prepare("SELECT id, category_id, group_name, label, unit, tooltip, data_type FROM spec_definitions ORDER BY sort, id")
    .all() as SpecDefLite[];
  return { categories, brands, specDefs };
}

export function productForEdit(id: number): ProductInput | null {
  const p = getProduct({ id }, true);
  if (!p) return null;
  const row = getDb().prepare("SELECT is_featured FROM products WHERE id = ?").get(id) as { is_featured: number };
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category_id: p.category_id,
    brand_id: p.brand_id,
    model: p.model,
    short_desc: p.short_desc,
    description: p.description,
    price: p.price,
    compare_price: p.compare_price,
    stock: p.stock,
    badge: p.badge,
    pros: p.pros ?? "",
    cons: p.cons ?? "",
    warranty_months: p.warranty_months,
    is_visible: p.is_visible,
    is_featured: row.is_featured,
    image: p.image,
    gallery: p.gallery,
    tags: p.tags,
    specs: Object.fromEntries(p.specs.filter((s) => s.value != null).map((s) => [s.spec_id, s.value as string])),
  };
}

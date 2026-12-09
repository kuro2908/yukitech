import "server-only";
import { getDb } from "./db";
import { slugify } from "./format";

export type Category = { id: number; slug: string; name: string; description: string | null; icon: string | null; is_visible: number; sort: number; product_count?: number };
export type Brand = { id: number; slug: string; name: string; country: string | null; is_visible: number; product_count?: number };

export type ProductCard = {
  id: number;
  slug: string;
  name: string;
  price: number;
  compare_price: number | null;
  image: string | null;
  badge: string | null;
  stock: number;
  short_desc: string | null;
  sold_count: number;
  category_id: number;
  category_slug: string;
  category_name: string;
  brand_name: string;
  brand_slug: string;
  rating: number | null;
  review_count: number;
  chips: string[];
};

export type SpecRow = {
  spec_id: number;
  key: string;
  label: string;
  group_name: string;
  unit: string | null;
  tooltip: string | null;
  data_type: "text" | "number";
  compare_rule: "none" | "higher" | "lower";
  value: string | null;
};

/** Thông số hiển thị dạng chip trên thẻ sản phẩm. */
export const CARD_SPECS: Record<string, string[]> = {
  chuot: ["weight", "sensor", "polling"],
  "ban-phim": ["layout", "switch_type", "connection"],
  "tai-nghe": ["form", "anc", "battery"],
  "man-hinh": ["resolution", "refresh", "panel"],
};

export function formatSpec(value: string | null | undefined, unit: string | null | undefined) {
  if (value == null || value === "") return "—";
  return unit ? `${Number.isFinite(Number(value)) ? Number(value).toLocaleString("vi-VN") : value} ${unit}` : value;
}

const CARD_SELECT = `
  SELECT p.id, p.slug, p.name, p.price, p.compare_price, p.image, p.badge, p.stock, p.short_desc, p.sold_count,
         p.category_id, c.slug AS category_slug, c.name AS category_name, b.name AS brand_name, b.slug AS brand_slug,
         (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS rating,
         (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS review_count,
         p.created_at
  FROM products p
  JOIN categories c ON c.id = p.category_id
  JOIN brands b ON b.id = p.brand_id`;

function attachChips(rows: Omit<ProductCard, "chips">[]): ProductCard[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((r) => r.id);
  const specs = db
    .prepare(
      `SELECT ps.product_id, sd.key, sd.unit, ps.value FROM product_specs ps JOIN spec_definitions sd ON sd.id = ps.spec_id
       WHERE ps.product_id IN (${ids.map(() => "?").join(",")})`,
    )
    .all(...ids) as { product_id: number; key: string; unit: string | null; value: string }[];
  return rows.map((r) => {
    const keys = CARD_SPECS[r.category_slug] ?? [];
    const chips = keys
      .map((k) => specs.find((s) => s.product_id === r.id && s.key === k))
      .filter(Boolean)
      .map((s) => formatSpec(s!.value, s!.unit));
    return { ...r, chips };
  });
}

export function getCategories(includeHidden = false): Category[] {
  return getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_visible = 1) AS product_count
       FROM categories c ${includeHidden ? "" : "WHERE c.is_visible = 1"} ORDER BY c.sort, c.id`,
    )
    .all() as Category[];
}

export function getCategory(slug: string): Category | undefined {
  return getDb().prepare("SELECT * FROM categories WHERE slug = ?").get(slug) as Category | undefined;
}

export function getBrands(includeHidden = false): Brand[] {
  return getDb()
    .prepare(
      `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
       FROM brands b ${includeHidden ? "" : "WHERE b.is_visible = 1"} ORDER BY b.name`,
    )
    .all() as Brand[];
}

export type ListParams = {
  category?: string;
  q?: string;
  brands?: string[];
  min?: number;
  max?: number;
  specs?: Record<string, string[]>;
  sort?: string;
  page?: number;
  perPage?: number;
  inStock?: boolean;
};

export const SORTS: Record<string, { label: string; sql: string }> = {
  popular: { label: "Bán chạy", sql: "p.sold_count DESC" },
  newest: { label: "Mới nhất", sql: "p.created_at DESC, p.id DESC" },
  rating: { label: "Đánh giá cao", sql: "rating IS NULL, rating DESC, review_count DESC" },
  price_asc: { label: "Giá tăng dần", sql: "p.price ASC" },
  price_desc: { label: "Giá giảm dần", sql: "p.price DESC" },
};

function matchesQuery(p: { name: string; brand_name: string; category_name: string; model?: string | null }, q: string) {
  const hay = slugify(`${p.name} ${p.brand_name} ${p.category_name} ${p.model ?? ""}`).replace(/-/g, " ");
  return slugify(q)
    .split("-")
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function listProducts(params: ListParams) {
  const db = getDb();
  const where: string[] = ["p.is_visible = 1", "c.is_visible = 1", "b.is_visible = 1"];
  const args: (string | number)[] = [];
  let category: Category | undefined;
  if (params.category) {
    category = getCategory(params.category);
    where.push("c.slug = ?");
    args.push(params.category);
  }
  if (params.brands?.length) {
    where.push(`b.slug IN (${params.brands.map(() => "?").join(",")})`);
    args.push(...params.brands);
  }
  if (params.min != null) {
    where.push("p.price >= ?");
    args.push(params.min);
  }
  if (params.max != null) {
    where.push("p.price <= ?");
    args.push(params.max);
  }
  if (params.inStock) where.push("p.stock > 0");
  for (const [key, values] of Object.entries(params.specs ?? {})) {
    if (!values.length) continue;
    where.push(
      `p.id IN (SELECT ps.product_id FROM product_specs ps JOIN spec_definitions sd ON sd.id = ps.spec_id
        WHERE sd.key = ? AND sd.category_id = p.category_id AND ps.value IN (${values.map(() => "?").join(",")}))`,
    );
    args.push(key, ...values);
  }
  const sort = SORTS[params.sort ?? "popular"] ?? SORTS.popular;
  let rows = db
    .prepare(`SELECT * FROM (${CARD_SELECT} WHERE ${where.join(" AND ")}) p ORDER BY ${sort.sql.replace(/p\./g, "p.")}`)
    .all(...args) as (Omit<ProductCard, "chips"> & { created_at: string })[];
  if (params.q?.trim()) {
    const models = new Map(
      (db.prepare("SELECT id, model FROM products").all() as { id: number; model: string | null }[]).map((m) => [m.id, m.model]),
    );
    rows = rows.filter((r) => matchesQuery({ ...r, model: models.get(r.id) }, params.q!));
  }
  const total = rows.length;
  const perPage = params.perPage ?? 12;
  const page = Math.max(1, params.page ?? 1);
  const items = attachChips(rows.slice((page - 1) * perPage, page * perPage));
  return { items, total, page, pages: Math.max(1, Math.ceil(total / perPage)), category };
}

export function getProductsByIds(ids: number[]): ProductCard[] {
  if (!ids.length) return [];
  const rows = getDb()
    .prepare(`${CARD_SELECT} WHERE p.id IN (${ids.map(() => "?").join(",")})`)
    .all(...ids) as Omit<ProductCard, "chips">[];
  const cards = attachChips(rows);
  return ids.map((id) => cards.find((c) => c.id === id)).filter(Boolean) as ProductCard[];
}

export function featuredProducts(limit = 4): ProductCard[] {
  const rows = getDb()
    .prepare(`${CARD_SELECT} WHERE p.is_visible = 1 AND c.is_visible = 1 ORDER BY p.is_featured DESC, p.sold_count DESC LIMIT ?`)
    .all(limit) as Omit<ProductCard, "chips">[];
  return attachChips(rows);
}

export function relatedProducts(categoryId: number, excludeId: number, limit = 4): ProductCard[] {
  const rows = getDb()
    .prepare(`${CARD_SELECT} WHERE p.is_visible = 1 AND p.category_id = ? AND p.id != ? ORDER BY p.sold_count DESC LIMIT ?`)
    .all(categoryId, excludeId, limit) as Omit<ProductCard, "chips">[];
  return attachChips(rows);
}

export type FilterOptions = {
  brands: { slug: string; name: string; count: number }[];
  specs: { key: string; label: string; unit: string | null; tooltip: string | null; values: { value: string; count: number }[] }[];
  priceMin: number;
  priceMax: number;
};

export function getFilterOptions(categorySlug?: string): FilterOptions {
  const db = getDb();
  const catWhere = categorySlug ? "AND c.slug = ?" : "";
  const catArgs = categorySlug ? [categorySlug] : [];
  const brands = db
    .prepare(
      `SELECT b.slug, b.name, COUNT(*) AS count FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id
       WHERE p.is_visible = 1 AND b.is_visible = 1 ${catWhere} GROUP BY b.id ORDER BY b.name`,
    )
    .all(...catArgs) as FilterOptions["brands"];
  const range = db
    .prepare(`SELECT MIN(p.price) AS mn, MAX(p.price) AS mx FROM products p JOIN categories c ON c.id = p.category_id WHERE p.is_visible = 1 ${catWhere}`)
    .get(...catArgs) as { mn: number | null; mx: number | null };
  let specs: FilterOptions["specs"] = [];
  if (categorySlug) {
    const defs = db
      .prepare(
        `SELECT sd.id, sd.key, sd.label, sd.unit, sd.tooltip, sd.data_type FROM spec_definitions sd JOIN categories c ON c.id = sd.category_id
         WHERE c.slug = ? AND sd.filterable = 1 ORDER BY sd.sort`,
      )
      .all(categorySlug) as { id: number; key: string; label: string; unit: string | null; tooltip: string | null; data_type: string }[];
    specs = defs.map((d) => {
      const values = db
        .prepare(
          `SELECT ps.value, COUNT(*) AS count FROM product_specs ps JOIN products p ON p.id = ps.product_id
           WHERE ps.spec_id = ? AND p.is_visible = 1 GROUP BY ps.value`,
        )
        .all(d.id) as { value: string; count: number }[];
      values.sort((a, b) => (d.data_type === "number" ? Number(a.value) - Number(b.value) : a.value.localeCompare(b.value, "vi")));
      return { key: d.key, label: d.label, unit: d.unit, tooltip: d.tooltip, values };
    });
  }
  return { brands, specs, priceMin: range.mn ?? 0, priceMax: range.mx ?? 0 };
}

export type ProductDetail = {
  id: number;
  slug: string;
  name: string;
  model: string | null;
  short_desc: string | null;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  image: string | null;
  gallery: string[];
  pros: string;
  cons: string;
  badge: string | null;
  warranty_months: number;
  is_visible: number;
  sold_count: number;
  category_id: number;
  category_slug: string;
  category_name: string;
  brand_id: number;
  brand_name: string;
  brand_slug: string;
  specs: SpecRow[];
  tags: string[];
};

export function getProductSpecs(productId: number, categoryId: number): SpecRow[] {
  return getDb()
    .prepare(
      `SELECT sd.id AS spec_id, sd.key, sd.label, sd.group_name, sd.unit, sd.tooltip, sd.data_type, sd.compare_rule, ps.value
       FROM spec_definitions sd LEFT JOIN product_specs ps ON ps.spec_id = sd.id AND ps.product_id = ?
       WHERE sd.category_id = ? ORDER BY sd.sort, sd.id`,
    )
    .all(productId, categoryId) as SpecRow[];
}

export function getProduct(where: { slug?: string; id?: number }, includeHidden = false): ProductDetail | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name AS category_name, b.name AS brand_name, b.slug AS brand_slug
       FROM products p JOIN categories c ON c.id = p.category_id JOIN brands b ON b.id = p.brand_id
       WHERE ${where.slug ? "p.slug = ?" : "p.id = ?"} ${includeHidden ? "" : "AND p.is_visible = 1"}`,
    )
    .get(where.slug ?? where.id ?? null) as (Omit<ProductDetail, "specs" | "tags" | "gallery"> & { gallery: string }) | undefined;
  if (!row) return null;
  const tags = (db.prepare("SELECT tag FROM product_tags WHERE product_id = ?").all(row.id) as { tag: string }[]).map((t) => t.tag);
  let gallery: string[] = [];
  try {
    gallery = JSON.parse(row.gallery || "[]");
  } catch {}
  return { ...row, gallery, specs: getProductSpecs(row.id, row.category_id), tags };
}

export type ReviewSummary = { avg: number; count: number; dist: Record<number, number>; withImages: number };

export function getReviewSummary(productId: number): ReviewSummary {
  const db = getDb();
  const rows = db
    .prepare("SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = ? AND status = 'approved' GROUP BY rating")
    .all(productId) as { rating: number; n: number }[];
  const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let count = 0;
  for (const r of rows) {
    dist[r.rating] = r.n;
    sum += r.rating * r.n;
    count += r.n;
  }
  const { n: withImages } = db
    .prepare(
      "SELECT COUNT(DISTINCT r.id) AS n FROM reviews r JOIN review_images ri ON ri.review_id = r.id WHERE r.product_id = ? AND r.status = 'approved'",
    )
    .get(productId) as { n: number };
  return { avg: count ? Math.round((sum / count) * 10) / 10 : 0, count, dist, withImages };
}

export type Review = {
  id: number;
  product_id: number;
  user_id: number;
  author: string;
  rating: number;
  title: string | null;
  content: string;
  pros: string | null;
  cons: string | null;
  usage_time: string | null;
  status: string;
  admin_reply: string | null;
  helpful_count: number;
  created_at: string;
  images: string[];
  verified: boolean;
};

export function hydrateReviews(rows: Omit<Review, "images" | "verified">[]): Review[] {
  if (!rows.length) return [];
  const db = getDb();
  const ids = rows.map((r) => r.id);
  const imgs = db
    .prepare(`SELECT review_id, url FROM review_images WHERE review_id IN (${ids.map(() => "?").join(",")})`)
    .all(...ids) as { review_id: number; url: string }[];
  const verifiedStmt = db.prepare(
    `SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered' LIMIT 1`,
  );
  return rows.map((r) => ({
    ...r,
    images: imgs.filter((i) => i.review_id === r.id).map((i) => i.url),
    verified: !!verifiedStmt.get(r.user_id, r.product_id),
  }));
}

export function listReviews(productId: number, opts: { star?: number; withImages?: boolean; sort?: string; limit?: number }) {
  const where = ["r.product_id = ?", "r.status = 'approved'"];
  const args: (string | number)[] = [productId];
  if (opts.star) {
    where.push("r.rating = ?");
    args.push(opts.star);
  }
  if (opts.withImages) where.push("EXISTS (SELECT 1 FROM review_images ri WHERE ri.review_id = r.id)");
  const order =
    opts.sort === "newest" ? "r.created_at DESC" : opts.sort === "lowest" ? "r.rating ASC, r.created_at DESC" : opts.sort === "highest" ? "r.rating DESC, r.created_at DESC" : "r.helpful_count DESC, r.created_at DESC";
  const rows = getDb()
    .prepare(
      `SELECT r.*, u.full_name AS author FROM reviews r JOIN users u ON u.id = r.user_id WHERE ${where.join(" AND ")} ORDER BY ${order} ${opts.limit ? "LIMIT " + Number(opts.limit) : ""}`,
    )
    .all(...args) as Omit<Review, "images" | "verified">[];
  return hydrateReviews(rows);
}

/** Tổng hợp các ưu/nhược điểm được khách nhắc tới nhiều nhất. */
export function topMentions(productId: number) {
  const rows = getDb()
    .prepare("SELECT pros, cons FROM reviews WHERE product_id = ? AND status = 'approved'")
    .all(productId) as { pros: string | null; cons: string | null }[];
  const count = (field: "pros" | "cons") => {
    const m = new Map<string, number>();
    for (const r of rows)
      for (const l of (r[field] ?? "").split("\n").map((x) => x.trim()).filter(Boolean)) m.set(l, (m.get(l) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  };
  return { pros: count("pros"), cons: count("cons") };
}

export function searchSuggestions(q: string, limit = 6) {
  if (!q.trim()) return [];
  return listProducts({ q, perPage: limit }).items.map((p) => ({
    slug: p.slug,
    name: p.name,
    price: p.price,
    image: p.image,
    category: p.category_name,
  }));
}

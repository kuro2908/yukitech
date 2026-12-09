import Link from "next/link";
import Form from "next/form";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { getBrands, getCategories } from "@/lib/catalog";
import { vnd } from "@/lib/format";
import { deleteProductAction, toggleProductVisibilityAction, updateStockAction } from "@/app/actions/admin";
import { ActionButton, StockEditor } from "@/components/admin/admin-ui";
import { EmptyState, Notice, Pagination, ProductImage, Stars, cx } from "@/components/ui";

export const metadata = { title: "Quản lý sản phẩm" };
const PER = 12;

type SP = { q?: string; category?: string; brand?: string; status?: string; stock?: string; page?: string; saved?: string };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = getDb();
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (sp.q) {
    where.push("(p.name LIKE ? OR p.slug LIKE ? OR p.model LIKE ?)");
    args.push(`%${sp.q}%`, `%${sp.q}%`, `%${sp.q}%`);
  }
  if (sp.category) {
    where.push("c.slug = ?");
    args.push(sp.category);
  }
  if (sp.brand) {
    where.push("b.slug = ?");
    args.push(sp.brand);
  }
  if (sp.status === "visible") where.push("p.is_visible = 1");
  if (sp.status === "hidden") where.push("p.is_visible = 0");
  if (sp.stock === "low") where.push("p.stock BETWEEN 1 AND 5");
  if (sp.stock === "out") where.push("p.stock = 0");
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const base = `FROM products p JOIN categories c ON c.id = p.category_id JOIN brands b ON b.id = p.brand_id ${w}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n ${base}`).get(...args) as { n: number }).n;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.slug, p.image, p.price, p.compare_price, p.stock, p.is_visible, p.is_featured, p.sold_count, c.name AS category, b.name AS brand,
        (SELECT ROUND(AVG(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS reviews
       ${base} ORDER BY p.updated_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, PER, (page - 1) * PER) as {
    id: number;
    name: string;
    slug: string;
    image: string;
    price: number;
    compare_price: number | null;
    stock: number;
    is_visible: number;
    is_featured: number;
    sold_count: number;
    category: string;
    brand: string;
    rating: number | null;
    reviews: number;
  }[];
  const saved = sp.saved ? (db.prepare("SELECT name FROM products WHERE id = ?").get(Number(sp.saved)) as { name: string } | undefined) : undefined;
  const cats = getCategories(true);
  const brands = getBrands(true);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([k, v]) => v && k !== "saved") as [string, string][]);
    return `/admin/san-pham?${u}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý sản phẩm</h1>
          <p className="text-sm text-muted">{total} sản phẩm</p>
        </div>
        <Link href="/admin/san-pham/moi" className="btn-primary">
          <Plus className="size-4" /> Thêm sản phẩm
        </Link>
      </div>
      {saved && <Notice tone="success">Đã lưu sản phẩm “{saved.name}”.</Notice>}
      <Form action="/admin/san-pham" className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="q">Tìm kiếm</label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input id="q" name="q" defaultValue={sp.q} placeholder="Tên, model, slug…" className="input pl-9" />
          </div>
        </div>
        <Select name="category" label="Danh mục" value={sp.category} options={cats.map((c) => [c.slug, c.name])} />
        <Select name="brand" label="Thương hiệu" value={sp.brand} options={brands.map((b) => [b.slug, b.name])} />
        <Select name="status" label="Hiển thị" value={sp.status} options={[["visible", "Đang hiển thị"], ["hidden", "Đang ẩn"]]} />
        <Select name="stock" label="Tồn kho" value={sp.stock} options={[["low", "Sắp hết (1–5)"], ["out", "Hết hàng"]]} />
        <button className="btn-primary">Lọc</button>
        <Link href="/admin/san-pham" className="btn-ghost">Xóa lọc</Link>
      </Form>
      {rows.length === 0 ? (
        <EmptyState title="Không tìm thấy sản phẩm" desc="Thử bỏ bớt bộ lọc hoặc từ khóa khác." action={<Link href="/admin/san-pham" className="btn-outline">Xóa bộ lọc</Link>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[960px]">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Danh mục / Hãng</th>
                <th className="text-right">Giá bán</th>
                <th className="text-center">Tồn kho</th>
                <th className="text-center">Đã bán</th>
                <th>Đánh giá</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={cx(!p.is_visible && "bg-slate-50 text-muted")}>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductImage src={p.image} alt={p.name} className="size-12 rounded-lg" />
                      <div>
                        <Link href={`/admin/san-pham/${p.id}`} className="font-semibold hover:text-primary">{p.name}</Link>
                        <p className="text-xs text-subtle">#{p.id} · {p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {p.category}
                    <p className="text-xs text-subtle">{p.brand}</p>
                  </td>
                  <td className="text-right">
                    <span className="font-semibold">{vnd(p.price)}</span>
                    {p.compare_price && <p className="text-xs text-subtle line-through">{vnd(p.compare_price)}</p>}
                  </td>
                  <td className="text-center">
                    <StockEditor stock={p.stock} save={updateStockAction.bind(null, p.id)} />
                  </td>
                  <td className="text-center">{p.sold_count}</td>
                  <td>
                    {p.reviews ? (
                      <span className="flex items-center gap-1 text-xs">
                        <Stars value={p.rating ?? 0} size={12} /> {p.rating} ({p.reviews})
                      </span>
                    ) : (
                      <span className="text-xs text-subtle">Chưa có</span>
                    )}
                  </td>
                  <td>
                    <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", p.is_visible ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700")}>
                      {p.is_visible ? "Hiển thị" : "Đang ẩn"}
                    </span>
                    {p.is_featured ? <span className="ml-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">Nổi bật</span> : null}
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/san-pham/${p.id}`} className="rounded-lg p-2 text-muted hover:bg-primary-tint hover:text-primary" title="Sửa" aria-label="Sửa">
                        <Pencil className="size-4" />
                      </Link>
                      <ActionButton action={toggleProductVisibilityAction.bind(null, p.id)} title={p.is_visible ? "Ẩn" : "Hiện"} className="rounded-lg p-2 text-muted hover:bg-primary-tint hover:text-primary">
                        {p.is_visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </ActionButton>
                      <ActionButton
                        action={deleteProductAction.bind(null, p.id)}
                        confirm={`Xóa sản phẩm “${p.name}”? Sản phẩm đã có đơn hàng sẽ được ẩn thay vì xóa.`}
                        title="Xóa"
                        className="rounded-lg p-2 text-muted hover:bg-rose-50 hover:text-danger"
                      >
                        <Trash2 className="size-4" />
                      </ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={pages} makeHref={qs} />
    </div>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <div className="min-w-40">
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={value ?? ""} className="input">
        <option value="">Tất cả</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}

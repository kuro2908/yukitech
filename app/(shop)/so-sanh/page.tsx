import Link from "next/link";
import { AlertTriangle, CheckCircle2, GitCompareArrows, Info, Plus, Trophy, XCircle, Sparkles } from "lucide-react";
import { readCompareIds } from "@/lib/cart";
import { getCategories, getProduct, getReviewSummary, listProducts, formatSpec, type ProductDetail } from "@/lib/catalog";
import { lines, vnd } from "@/lib/format";
import { Breadcrumbs, EmptyState, ProductImage, Stars, cx, CategoryIcon } from "@/components/ui";
import { AddToCartButton } from "@/components/shop-buttons";
import { SpecTooltip } from "@/components/spec-tooltip";
import { RemoveCompare, ReplaceSelect, SyncCompare } from "@/components/compare-client";

export const metadata = { title: "So sánh sản phẩm" };

type Row = { label: string; tooltip?: string | null; values: React.ReactNode[]; raw: string[]; best?: number[] };

function bestIndexes(raw: string[], rule: string): number[] {
  if (rule === "none") return [];
  const nums = raw.map((v) => (v === "" ? NaN : Number(v)));
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length < 2 || new Set(valid).size < 2) return [];
  const target = rule === "higher" ? Math.max(...valid) : Math.min(...valid);
  return nums.map((n, i) => (n === target ? i : -1)).filter((i) => i >= 0);
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string; diff?: string }> }) {
  const sp = await searchParams;
  if (sp.ids) {
    const ids = sp.ids.split(",").map(Number).filter(Boolean);
    return <SyncCompare ids={ids} />;
  }
  const ids = await readCompareIds();
  const products = ids.map((id) => getProduct({ id })).filter(Boolean) as ProductDetail[];
  const diffOnly = sp.diff === "1";

  if (products.length < 2) {
    const categories = getCategories();
    return (
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "So sánh sản phẩm" }]} />
        <EmptyState
          icon={<GitCompareArrows className="size-8" />}
          title={products.length === 1 ? "Cần thêm ít nhất 1 sản phẩm cùng loại để so sánh" : "Bảng so sánh đang trống"}
          desc={
            products.length === 1
              ? `Bạn đã chọn “${products[0].name}”. Hãy thêm 1–3 ${products[0].category_name.toLowerCase()} khác để xem bảng đối chiếu song song.`
              : "Nhấn nút “So sánh” trên thẻ sản phẩm hoặc trang chi tiết để thêm 2–4 sản phẩm cùng loại. Thanh so sánh nổi sẽ luôn hiển thị ở cuối màn hình."
          }
          action={
            products.length === 1 ? (
              <Link href={`/danh-muc/${products[0].category_slug}`} className="btn-primary">
                <Plus className="size-4" /> Chọn thêm {products[0].category_name.toLowerCase()}
              </Link>
            ) : (
              <Link href="/tu-van" className="btn-outline">
                <Sparkles className="size-4" /> Chưa biết chọn gì? Hỏi SmartChoice
              </Link>
            )
          }
        />
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/danh-muc/${c.slug}`} className="card flex items-center gap-3 p-4 hover:border-primary">
              <CategoryIcon icon={c.icon} className="size-6 text-primary" />
              <span className="font-semibold">So sánh {c.name.toLowerCase()}</span>
            </Link>
          ))}
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="size-5 shrink-0" /> Chỉ so sánh được sản phẩm cùng danh mục (ví dụ chuột với chuột). Hệ thống sẽ cảnh báo nếu bạn thêm khác loại.
          </div>
          <div className="flex gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
            <Info className="size-5 shrink-0" /> Tối đa 4 sản phẩm mỗi lần so sánh để bảng thông số luôn dễ đọc.
          </div>
        </div>
      </div>
    );
  }

  const category = products[0];
  const candidates = listProducts({ category: category.category_slug, perPage: 50 }).items.filter((p) => !ids.includes(p.id));
  const summaries = products.map((p) => getReviewSummary(p.id));

  const general: Row[] = [
    {
      label: "Giá bán",
      values: products.map((p) => vnd(p.price)),
      raw: products.map((p) => String(p.price)),
      best: bestIndexes(products.map((p) => String(p.price)), "lower"),
    },
    {
      label: "Đánh giá người dùng",
      values: summaries.map((s) => (s.count ? `${s.avg.toFixed(1)} ★ (${s.count})` : "Chưa có")),
      raw: summaries.map((s) => String(s.avg)),
      best: bestIndexes(summaries.map((s) => String(s.avg || "")), "higher"),
    },
    { label: "Thương hiệu", values: products.map((p) => p.brand_name), raw: products.map((p) => p.brand_name) },
    { label: "Bảo hành", values: products.map((p) => `${p.warranty_months} tháng`), raw: products.map((p) => String(p.warranty_months)) },
    {
      label: "Tình trạng kho",
      values: products.map((p) => (p.stock > 0 ? `Còn ${p.stock}` : "Hết hàng")),
      raw: products.map((p) => (p.stock > 0 ? "1" : "0")),
    },
  ];
  const groups = [...new Set(category.specs.map((s) => s.group_name))].map((g) => ({
    name: g,
    rows: category.specs
      .filter((s) => s.group_name === g)
      .map((def): Row => {
        const raw = products.map((p) => p.specs.find((s) => s.key === def.key)?.value ?? "");
        return {
          label: def.label,
          tooltip: def.tooltip,
          raw,
          values: raw.map((v) => formatSpec(v, def.unit)),
          best: bestIndexes(raw, def.compare_rule),
        };
      }),
  }));
  const isDiff = (r: Row) => new Set(r.raw.map((x) => x.trim().toLowerCase())).size > 1;
  const diffCount = [...general, ...groups.flatMap((g) => g.rows)].filter(isDiff).length;
  const cols = `minmax(170px,1.1fr) repeat(${products.length}, minmax(180px,1fr))${products.length < 4 ? " minmax(150px,0.8fr)" : ""}`;

  const renderRows = (rows: Row[]) =>
    rows
      .filter((r) => !diffOnly || isDiff(r))
      .map((r) => {
        const diff = isDiff(r);
        return (
          <div key={r.label} className={cx("grid border-t border-line text-sm", diff && "bg-amber-50/60")} style={{ gridTemplateColumns: cols }}>
            <div className={cx("flex items-center gap-1.5 px-4 py-3 text-muted", diff && "border-l-4 border-accent pl-3")}>
              {r.label}
              {r.tooltip && <SpecTooltip text={r.tooltip} label={r.label} />}
            </div>
            {r.values.map((v, i) => (
              <div key={i} className={cx("px-4 py-3", r.best?.includes(i) ? "font-semibold text-primary" : "")}>
                {r.best?.includes(i) && <Trophy className="mr-1 inline size-3.5 text-accent" aria-label="Tốt nhất" />}
                {v}
              </div>
            ))}
            {products.length < 4 && <div />}
          </div>
        );
      });

  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "So sánh sản phẩm", href: "/so-sanh" }, { label: `${category.category_name} (${products.length} thiết bị)` }]} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">YUKITECH Lab · Cập nhật thông số {new Date().getFullYear()}</span>
          <h1 className="mt-2 text-3xl font-bold">So sánh {category.category_name.toLowerCase()}</h1>
          <p className="mt-1 text-sm text-muted">
            {diffCount} tiêu chí khác nhau được đánh dấu <span className="rounded bg-amber-100 px-1.5 font-semibold text-amber-800">màu cam</span>,{" "}
            <Trophy className="inline size-3.5 text-accent" /> là giá trị tốt nhất.
          </p>
        </div>
        <Link
          href={diffOnly ? "/so-sanh" : "/so-sanh?diff=1"}
          scroll={false}
          className="card flex items-center gap-3 px-4 py-3"
          role="switch"
          aria-checked={diffOnly}
        >
          <span>
            <span className="block text-sm font-semibold">Chỉ xem thông số khác nhau</span>
            <span className="block text-xs text-subtle">{diffOnly ? "Đang BẬT • ẩn các dòng giống nhau" : "Đang TẮT • hiển thị tất cả"}</span>
          </span>
          <span className={cx("flex h-6 w-11 items-center rounded-full p-0.5 transition", diffOnly ? "bg-primary" : "bg-outline")}>
            <span className={cx("size-5 rounded-full bg-white shadow transition", diffOnly && "translate-x-5")} />
          </span>
        </Link>
      </div>

      <div className="card overflow-x-auto lg:overflow-visible">
        <div className="min-w-[760px]">
          {/* Tiêu đề cố định khi cuộn */}
          <div className="z-20 grid border-b border-line bg-white/95 backdrop-blur lg:sticky lg:top-[160px]" style={{ gridTemplateColumns: cols }}>
            <div className="flex flex-col justify-end bg-primary-tint/60 p-4">
              <p className="text-[11px] font-bold tracking-wider text-primary uppercase">Thiết bị đang chọn</p>
              <p className="mt-1 font-display text-lg font-bold">{products.length}/4 sản phẩm</p>
              <p className="mt-1 text-xs text-muted">So sánh trực tiếp thông số kỹ thuật, đánh giá và giá bán.</p>
            </div>
            {products.map((p) => (
              <div key={p.id} className="flex flex-col p-4">
                <Link href={`/san-pham/${p.slug}`}>
                  <ProductImage src={p.image} alt={p.name} className="aspect-[4/3] w-full rounded-xl bg-primary-tint" />
                </Link>
                <p className="mt-3 text-[11px] font-semibold tracking-wide text-subtle uppercase">{p.brand_name}</p>
                <Link href={`/san-pham/${p.slug}`} className="line-clamp-2 min-h-[2.5rem] font-display text-sm font-semibold hover:text-primary">
                  {p.name}
                </Link>
                <p className="mt-1 font-display text-lg font-bold">{vnd(p.price)}</p>
                <div className="mt-3 flex flex-col gap-2">
                  <AddToCartButton productId={p.id} disabled={p.stock === 0} compact />
                  <div className="flex items-center gap-1">
                    <ReplaceSelect currentId={p.id} options={candidates.map((c) => ({ id: c.id, name: c.name }))} />
                    <RemoveCompare id={p.id} />
                  </div>
                </div>
              </div>
            ))}
            {products.length < 4 && (
              <Link
                href={`/danh-muc/${category.category_slug}`}
                className="m-4 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline text-center text-sm text-muted hover:border-primary hover:text-primary"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-white shadow-card">
                  <Plus className="size-5" />
                </span>
                Thêm thiết bị thứ {products.length + 1}
                <span className="text-xs text-subtle">Tối đa 4 sản phẩm</span>
              </Link>
            )}
          </div>

          <h2 className="flex items-center gap-2 bg-primary-tint px-4 py-3 font-display font-bold">
            <Info className="size-4 text-primary" /> Thông tin chung & đánh giá
          </h2>
          {renderRows(general)}
          {groups.map((g) => {
            const rows = renderRows(g.rows);
            if (!rows.length) return null;
            return (
              <div key={g.name}>
                <h2 className="border-t border-line bg-primary-tint px-4 py-3 font-display font-bold">{g.name}</h2>
                {rows}
              </div>
            );
          })}
          <h2 className="border-t border-line bg-primary-tint px-4 py-3 font-display font-bold">Đánh giá tổng quan (Ưu & nhược điểm)</h2>
          <div className="grid border-t border-line text-sm" style={{ gridTemplateColumns: cols }}>
            <div className="px-4 py-3 text-muted">Ưu điểm</div>
            {products.map((p) => (
              <ul key={p.id} className="space-y-1.5 px-4 py-3">
                {lines(p.pros).map((x) => (
                  <li key={x} className="flex gap-1.5">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" /> {x}
                  </li>
                ))}
              </ul>
            ))}
            {products.length < 4 && <div />}
          </div>
          <div className="grid border-t border-line text-sm" style={{ gridTemplateColumns: cols }}>
            <div className="px-4 py-3 text-muted">Nhược điểm</div>
            {products.map((p) => (
              <ul key={p.id} className="space-y-1.5 px-4 py-3">
                {lines(p.cons).map((x) => (
                  <li key={x} className="flex gap-1.5">
                    <XCircle className="mt-0.5 size-3.5 shrink-0 text-danger" /> {x}
                  </li>
                ))}
              </ul>
            ))}
            {products.length < 4 && <div />}
          </div>
          {diffOnly && diffCount === 0 && <p className="border-t border-line p-6 text-center text-sm text-muted">Các sản phẩm có thông số giống nhau hoàn toàn.</p>}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary-tint p-5">
        <p className="text-sm text-muted">Vẫn chưa chắc chắn? Để SmartChoice chấm điểm mức độ phù hợp theo nhu cầu riêng của bạn.</p>
        <Link href="/tu-van" className="btn-primary">
          <Sparkles className="size-4" /> Tư vấn với SmartChoice
        </Link>
      </div>
    </div>
  );
}

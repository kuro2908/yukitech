import Link from "next/link";
import { Filter, Info, SearchX, X, Sparkles } from "lucide-react";
import { getFilterOptions, listProducts, SORTS, type Category } from "@/lib/catalog";
import { readCompareIds } from "@/lib/cart";
import { shortVnd } from "@/lib/format";
import { ProductCard } from "./product-card";
import { AutoSubmitForm } from "./auto-submit-form";
import { Breadcrumbs, EmptyState, Pagination } from "./ui";

export type SP = Record<string, string | string[] | undefined>;

const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

const PRICE_PRESETS: Record<string, [number, number | null][]> = {
  default: [
    [0, 1000000],
    [1000000, 3000000],
    [3000000, 8000000],
    [8000000, null],
  ],
  "man-hinh": [
    [0, 5000000],
    [5000000, 10000000],
    [10000000, 15000000],
    [15000000, null],
  ],
};

export async function ProductListing({ sp, category, basePath }: { sp: SP; category?: Category; basePath: string }) {
  const q = typeof sp.q === "string" ? sp.q : "";
  const brands = arr(sp.brand);
  const specs: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(sp)) if (k.startsWith("s_")) specs[k.slice(2)] = arr(v);
  const priceRange = typeof sp.price === "string" ? sp.price : "";
  const [minS, maxS] = priceRange.split("-");
  const min = typeof sp.min === "string" && sp.min ? Number(sp.min) : minS ? Number(minS) : undefined;
  const max = typeof sp.max === "string" && sp.max ? Number(sp.max) : maxS ? Number(maxS) : undefined;
  const sort = typeof sp.sort === "string" && SORTS[sp.sort] ? sp.sort : "popular";
  const page = Number(sp.page) || 1;
  const inStock = sp.stock === "1";

  const result = listProducts({ category: category?.slug, q, brands, specs, min, max, sort, page, inStock });
  const options = getFilterOptions(category?.slug);
  const compareIds = await readCompareIds();
  const presets = PRICE_PRESETS[category?.slug ?? ""] ?? PRICE_PRESETS.default;

  const makeHref = (patch: Record<string, string | string[] | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) for (const x of arr(v)) u.append(k, x);
    for (const [k, v] of Object.entries(patch)) {
      u.delete(k);
      if (v != null) for (const x of arr(v)) u.append(k, x);
    }
    const s = u.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const chips: { label: string; href: string }[] = [];
  if (q) chips.push({ label: `Từ khóa: “${q}”`, href: makeHref({ q: null, page: null }) });
  for (const b of brands) chips.push({ label: options.brands.find((x) => x.slug === b)?.name ?? b, href: makeHref({ brand: brands.filter((x) => x !== b), page: null }) });
  for (const [k, vs] of Object.entries(specs)) {
    const def = options.specs.find((s) => s.key === k);
    for (const v of vs)
      chips.push({ label: `${def?.label ?? k}: ${v}${def?.unit ? " " + def.unit : ""}`, href: makeHref({ [`s_${k}`]: vs.filter((x) => x !== v), page: null }) });
  }
  if (min != null || max != null)
    chips.push({ label: `Giá: ${shortVnd(min ?? 0)} – ${max != null ? shortVnd(max) : "trở lên"}`, href: makeHref({ price: null, min: null, max: null, page: null }) });
  if (inStock) chips.push({ label: "Còn hàng", href: makeHref({ stock: null, page: null }) });

  const title = q ? `Kết quả tìm kiếm cho “${q}”` : category ? category.name : "Tất cả sản phẩm";

  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, ...(category ? [{ label: "Sản phẩm", href: "/san-pham" }] : []), { label: title }]} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-muted">
            {category?.description ?? "Toàn bộ thiết bị ngoại vi đã qua kiểm định YUKITECH Lab."} · <strong className="text-ink">{result.total}</strong> sản phẩm
          </p>
        </div>
        <AutoSubmitForm action={basePath} className="flex items-center gap-2">
          {Object.entries(sp).flatMap(([k, v]) =>
            k === "sort" || k === "page" ? [] : arr(v).map((x, i) => <input key={`${k}-${i}`} type="hidden" name={k} value={x} />),
          )}
          <label htmlFor="sort" className="text-sm text-muted">
            Sắp xếp
          </label>
          <select id="sort" name="sort" defaultValue={sort} className="input w-auto py-2">
            {Object.entries(SORTS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.label}
              </option>
            ))}
          </select>
        </AutoSubmitForm>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside>
          <details className="card group p-5 lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center justify-between font-display font-semibold">
              <span className="flex items-center gap-2">
                <Filter className="size-4 text-primary" /> Bộ lọc thông minh
              </span>
              {chips.length > 0 && (
                <Link href={q ? `${basePath}?q=${encodeURIComponent(q)}` : basePath} className="text-xs font-medium text-primary">
                  Xóa lọc
                </Link>
              )}
            </summary>
            <AutoSubmitForm action={basePath} className="mt-4 space-y-6 text-sm">
              {q && <input type="hidden" name="q" value={q} />}
              {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
              <fieldset>
                <legend className="mb-2 font-semibold">Khoảng giá</legend>
                <div className="space-y-1.5">
                  {presets.map(([a, b]) => {
                    const val = `${a}-${b ?? ""}`;
                    return (
                      <label key={val} className="flex cursor-pointer items-center gap-2">
                        <input type="radio" name="price" value={val} defaultChecked={priceRange === val} className="accent-primary" />
                        {b ? `${shortVnd(a)} – ${shortVnd(b)}` : `Trên ${shortVnd(a)}`}
                      </label>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input name="min" type="number" min={0} step={100000} placeholder="Từ" defaultValue={typeof sp.min === "string" ? sp.min : ""} className="input px-2.5 py-1.5" />
                  <span>–</span>
                  <input name="max" type="number" min={0} step={100000} placeholder="Đến" defaultValue={typeof sp.max === "string" ? sp.max : ""} className="input px-2.5 py-1.5" />
                </div>
                <button className="btn-soft btn-sm mt-2 w-full">Áp dụng khoảng giá</button>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-semibold">Thương hiệu</legend>
                <div className="space-y-1.5">
                  {options.brands.map((b) => (
                    <label key={b.slug} className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" name="brand" value={b.slug} defaultChecked={brands.includes(b.slug)} className="accent-primary" />
                      <span className="flex-1">{b.name}</span>
                      <span className="text-xs text-subtle">{b.count}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {options.specs.map((s) => (
                <fieldset key={s.key}>
                  <legend className="mb-2 flex items-center gap-1 font-semibold">
                    {s.label}
                    {s.tooltip && (
                      <span className="group/tt relative">
                        <Info className="size-3.5 text-subtle" tabIndex={0} aria-label={s.tooltip} />
                        <span className="invisible absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-lg bg-ink p-2.5 text-xs font-normal text-white opacity-0 shadow-pop transition group-hover/tt:visible group-hover/tt:opacity-100 group-focus-within/tt:visible group-focus-within/tt:opacity-100">
                          {s.tooltip}
                        </span>
                      </span>
                    )}
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {s.values.map((v) => (
                      <label key={v.value} className="cursor-pointer">
                        <input type="checkbox" name={`s_${s.key}`} value={v.value} defaultChecked={specs[s.key]?.includes(v.value)} className="peer sr-only" />
                        <span className="chip peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                          {v.value}
                          {s.unit ? ` ${s.unit}` : ""} <span className="text-subtle">({v.count})</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" name="stock" value="1" defaultChecked={inStock} className="accent-primary" /> Chỉ hiện sản phẩm còn hàng
              </label>
              {!category && (
                <p className="rounded-xl bg-primary-tint p-3 text-xs text-muted">
                  Chọn một danh mục để lọc theo thông số riêng (DPI, switch, tấm nền…):{" "}
                  {["chuot", "ban-phim", "tai-nghe", "man-hinh"].map((c, i) => (
                    <Link key={c} href={`/danh-muc/${c}`} className="link">
                      {["Chuột", "Bàn phím", "Tai nghe", "Màn hình"][i]}
                      {i < 3 ? ", " : ""}
                    </Link>
                  ))}
                </p>
              )}
            </AutoSubmitForm>
          </details>
        </aside>

        <div>
          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">Đang lọc:</span>
              {chips.map((c) => (
                <Link key={c.label} href={c.href} scroll={false} className="chip border-primary/30 bg-primary-tint text-primary hover:bg-primary-soft">
                  {c.label} <X className="size-3" />
                </Link>
              ))}
            </div>
          )}
          {result.items.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-8" />}
              title="Không tìm thấy sản phẩm phù hợp"
              desc={
                q
                  ? `Không có sản phẩm nào khớp “${q}”. Hãy thử từ khóa ngắn hơn, kiểm tra chính tả hoặc bỏ bớt bộ lọc.`
                  : "Thử nới rộng khoảng giá hoặc bỏ bớt một vài thông số đang chọn."
              }
              action={
                <>
                  <Link href={basePath} className="btn-outline">
                    Xóa toàn bộ bộ lọc
                  </Link>
                  <Link href="/tu-van" className="btn-primary">
                    <Sparkles className="size-4" /> Nhờ SmartChoice gợi ý
                  </Link>
                </>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
                {result.items.map((p) => (
                  <ProductCard key={p.id} p={p} inCompare={compareIds.includes(p.id)} />
                ))}
              </div>
              <Pagination page={result.page} pages={result.pages} makeHref={(p) => makeHref({ page: String(p) })} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

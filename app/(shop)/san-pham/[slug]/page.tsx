import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CheckCircle2, MessageSquarePlus, PackageCheck, RefreshCcw, ShieldCheck, Truck, XCircle, Camera, BookOpen } from "lucide-react";
import { getProduct, getReviewSummary, listReviews, relatedProducts, topMentions, formatSpec } from "@/lib/catalog";
import { readCompareIds } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { lines } from "@/lib/format";
import { Breadcrumbs, Price, Stars, cx, SectionHeading } from "@/components/ui";
import { Gallery, PurchaseBox } from "@/components/product-detail-client";
import { SpecTooltip } from "@/components/spec-tooltip";
import { ReviewItem } from "@/components/review-list";
import { ProductCard } from "@/components/product-card";

type SP = { rv_star?: string; rv_img?: string; rv_sort?: string };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProduct({ slug: (await params).slug });
  return { title: p?.name ?? "Sản phẩm", description: p?.short_desc ?? undefined };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const p = getProduct({ slug });
  if (!p) notFound();
  const [compareIds, user] = await Promise.all([readCompareIds(), getCurrentUser()]);
  const summary = getReviewSummary(p.id);
  const star = Number(sp.rv_star) || undefined;
  const withImages = sp.rv_img === "1";
  const rvSort = sp.rv_sort ?? "helpful";
  const reviews = listReviews(p.id, { star, withImages, sort: rvSort });
  const mentions = topMentions(p.id);
  const related = relatedProducts(p.category_id, p.id, 4);
  const groups = [...new Set(p.specs.map((s) => s.group_name))];
  const keySpecs = p.specs.filter((s) => s.value).slice(0, 6);
  const glossary = p.specs.filter((s) => s.tooltip && s.value);
  const images = [p.image, ...p.gallery].filter(Boolean) as string[];

  const rvHref = (patch: Partial<SP>) => {
    const u = new URLSearchParams();
    const next = { rv_star: sp.rv_star, rv_img: sp.rv_img, rv_sort: sp.rv_sort, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) u.set(k, v);
    const s = u.toString();
    return `/san-pham/${p.slug}${s ? "?" + s : ""}#danh-gia`;
  };

  return (
    <div className="container-page pt-6">
      <Breadcrumbs
        items={[
          { label: "Trang chủ", href: "/" },
          { label: p.category_name, href: `/danh-muc/${p.category_slug}` },
          { label: p.name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <Gallery images={images} alt={p.name} />
          <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs text-muted">
            <span className="card flex flex-col items-center gap-1 p-3">
              <PackageCheck className="size-5 text-primary" /> Hàng chính hãng, nguyên seal
            </span>
            <span className="card flex flex-col items-center gap-1 p-3">
              <ShieldCheck className="size-5 text-primary" /> Bảo hành {p.warranty_months} tháng
            </span>
            <span className="card flex flex-col items-center gap-1 p-3">
              <RefreshCcw className="size-5 text-primary" /> Đổi mới 30 ngày
            </span>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {p.badge && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">{p.badge}</span>}
            <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary uppercase">{p.brand_name}</span>
            {p.model && <span className="text-xs text-subtle">Model: {p.model}</span>}
          </div>
          <h1 className="mt-3 text-3xl leading-tight font-bold">{p.name}</h1>
          <p className="mt-2 text-muted">{p.short_desc}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {summary.count > 0 ? (
              <a href="#danh-gia" className="flex items-center gap-1.5 hover:text-primary">
                <Stars value={summary.avg} />
                <strong>{summary.avg.toFixed(1)}</strong>
                <span className="text-subtle">({summary.count} đánh giá đã duyệt)</span>
              </a>
            ) : (
              <span className="text-subtle">Chưa có đánh giá</span>
            )}
            <span className="text-outline">|</span>
            <span className="text-muted">Đã bán {p.sold_count}</span>
          </div>

          <div className="card mt-5 p-5">
            <Price price={p.price} compare={p.compare_price} size="xl" />
            <p className="mt-2 flex items-center gap-1.5 text-sm">
              {p.stock > 0 ? (
                <>
                  <CheckCircle2 className="size-4 text-success" />
                  <span className="text-success">Còn hàng</span>
                  {p.stock <= 5 && <span className="font-semibold text-amber-700"> — chỉ còn {p.stock} sản phẩm</span>}
                </>
              ) : (
                <>
                  <XCircle className="size-4 text-danger" />
                  <span className="text-danger">Tạm hết hàng</span>
                </>
              )}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {keySpecs.map((s) => (
                <div key={s.key} className="rounded-xl bg-primary-tint px-3 py-2">
                  <p className="text-[11px] text-subtle">{s.label}</p>
                  <p className="text-sm font-semibold">{formatSpec(s.value, s.unit)}</p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <PurchaseBox productId={p.id} stock={p.stock} inCompare={compareIds.includes(p.id)} />
            </div>
            <div className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-3">
              <span className="flex items-center gap-1.5">
                <Truck className="size-4 text-primary" /> Giao nhanh 2H nội thành
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-primary" /> Miễn phí ship đơn từ 2 triệu
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary" /> Thanh toán COD / VietQR
              </span>
            </div>
          </div>
        </div>
      </div>

      <nav className="z-30 mt-10 lg:sticky -mx-4 overflow-x-auto border-y border-line bg-white/95 px-4 backdrop-blur lg:top-[160px]">
        <div className="flex gap-6 text-sm font-semibold whitespace-nowrap text-muted">
          {[
            ["#tong-quan", "1. Tổng quan & trải nghiệm"],
            ["#thong-so", "2. Thông số kỹ thuật"],
            ["#thuat-ngu", "3. Giải thích thuật ngữ"],
            ["#danh-gia", `4. Đánh giá (${summary.count})`],
            ["#tuong-tu", "5. Sản phẩm tương tự"],
          ].map(([h, l]) => (
            <a key={h} href={h} className="py-3 hover:text-primary">
              {l}
            </a>
          ))}
        </div>
      </nav>

      {/* TỔNG QUAN */}
      <section id="tong-quan" className="scroll-mt-48 pt-10">
        <SectionHeading eyebrow="Phân tích từ YUKITECH Lab" title="Tổng quan & trải nghiệm thực tế" />
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="card space-y-3 p-6 text-sm leading-relaxed whitespace-pre-line text-muted">{p.description}</div>
          <div className="card p-6">
            <h3 className="mb-4 font-bold">Đánh giá công tâm từ kỹ thuật viên YUKITECH</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="size-4" /> Ưu điểm nổi bật
                </p>
                <ul className="space-y-1.5 text-sm text-emerald-900">
                  {lines(p.pros).map((x) => (
                    <li key={x}>• {x}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                  <XCircle className="size-4" /> Lưu ý cần cân nhắc
                </p>
                <ul className="space-y-1.5 text-sm text-amber-900">
                  {lines(p.cons).map((x) => (
                    <li key={x}>• {x}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THÔNG SỐ */}
      <section id="thong-so" className="scroll-mt-48 pt-14">
        <SectionHeading eyebrow="Bảng kiểm định kỹ thuật" title="Thông số kỹ thuật chi tiết (Lab Specs)" desc="Rê chuột hoặc nhấn vào biểu tượng ⓘ để xem giải thích thuật ngữ." />
        <div className="grid gap-5 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g} className="card overflow-visible">
              <h3 className="border-b border-line px-5 py-3 font-display text-sm font-bold text-primary">{g}</h3>
              <dl className="divide-y divide-line">
                {p.specs
                  .filter((s) => s.group_name === g)
                  .map((s) => (
                    <div key={s.key} className="grid grid-cols-[1fr_1.2fr] gap-3 px-5 py-2.5 text-sm">
                      <dt className="flex items-center gap-1.5 text-muted">
                        {s.label}
                        {s.tooltip && <SpecTooltip text={s.tooltip} label={s.label} />}
                      </dt>
                      <dd className="font-medium">{formatSpec(s.value, s.unit)}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* THUẬT NGỮ */}
      {glossary.length > 0 && (
        <section id="thuat-ngu" className="scroll-mt-48 pt-14">
          <SectionHeading eyebrow="Từ điển YUKITECH Clear Choice" title="Giải mã thuật ngữ kỹ thuật bằng ngôn ngữ đơn giản" />
          <div className="grid gap-4 md:grid-cols-3">
            {glossary.slice(0, 6).map((s) => (
              <div key={s.key} className="card p-5">
                <p className="flex items-center gap-2 font-display font-semibold text-primary">
                  <BookOpen className="size-4" /> {s.label}: {formatSpec(s.value, s.unit)}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.tooltip}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ĐÁNH GIÁ */}
      <section id="danh-gia" className="scroll-mt-48 pt-14">
        <SectionHeading
          eyebrow="Đánh giá từ khách hàng"
          title="Đánh giá sản phẩm"
          action={
            <Link href={user ? `/san-pham/${p.slug}/danh-gia/viet` : `/dang-nhap?next=/san-pham/${p.slug}/danh-gia/viet`} className="btn-primary">
              <MessageSquarePlus className="size-4" /> Viết đánh giá của bạn
            </Link>
          }
        />
        <div className="card grid gap-6 p-6 md:grid-cols-[200px_1fr_1fr]">
          <div className="text-center md:border-r md:border-line md:pr-6">
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Điểm đánh giá chung</p>
            <p className="mt-1 font-display text-6xl font-extrabold">{summary.avg ? summary.avg.toFixed(1) : "–"}</p>
            <Stars value={summary.avg} size={18} />
            <p className="mt-1 text-xs text-subtle">{summary.count} đánh giá đã kiểm duyệt</p>
          </div>
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((s) => {
              const n = summary.dist[s] ?? 0;
              const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
              return (
                <Link key={s} href={rvHref({ rv_star: String(s) })} scroll={false} className="flex items-center gap-3 text-sm hover:text-primary">
                  <span className="w-10">{s} sao</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-primary-tint">
                    <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-10 text-right text-subtle">{pct}%</span>
                </Link>
              );
            })}
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold">Khách hàng nhắc đến nhiều</p>
            <div className="flex flex-wrap gap-1.5">
              {mentions.pros.map(([t, n]) => (
                <span key={t} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">
                  ＋ {t} ({n})
                </span>
              ))}
              {mentions.cons.map(([t, n]) => (
                <span key={t} className="rounded-full bg-rose-50 px-2.5 py-1 text-xs text-rose-800">
                  － {t} ({n})
                </span>
              ))}
              {!mentions.pros.length && !mentions.cons.length && <span className="text-subtle">Chưa đủ dữ liệu tổng hợp.</span>}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={rvHref({ rv_star: undefined, rv_img: undefined })} scroll={false} className={cx("chip", !star && !withImages && "border-primary bg-primary text-white")}>
            Tất cả ({summary.count})
          </Link>
          <Link href={rvHref({ rv_img: withImages ? undefined : "1" })} scroll={false} className={cx("chip", withImages && "border-primary bg-primary text-white")}>
            <Camera className="size-3.5" /> Có hình ảnh ({summary.withImages})
          </Link>
          {[5, 4, 3, 2, 1].map((s) => (
            <Link
              key={s}
              href={rvHref({ rv_star: star === s ? undefined : String(s) })}
              scroll={false}
              className={cx("chip", star === s && "border-primary bg-primary text-white")}
            >
              {s} ★ ({summary.dist[s] ?? 0})
            </Link>
          ))}
          <span className="ml-auto flex items-center gap-2 text-sm">
            <span className="text-muted">Sắp xếp:</span>
            {[
              ["helpful", "Hữu ích nhất"],
              ["newest", "Mới nhất"],
              ["highest", "Điểm cao"],
              ["lowest", "Điểm thấp"],
            ].map(([k, l]) => (
              <Link key={k} href={rvHref({ rv_sort: k })} scroll={false} className={cx("font-medium", rvSort === k ? "text-primary underline" : "text-muted hover:text-primary")}>
                {l}
              </Link>
            ))}
          </span>
        </div>

        <div className="card mt-4 px-6">
          {reviews.length ? (
            reviews.map((r) => <ReviewItem key={r.id} r={r} />)
          ) : (
            <div className="py-12 text-center">
              <p className="font-display font-semibold">{summary.count ? "Không có đánh giá khớp bộ lọc" : "Chưa có đánh giá nào"}</p>
              <p className="mt-1 text-sm text-muted">
                {summary.count ? "Thử bỏ bớt bộ lọc số sao hoặc hình ảnh." : "Hãy là người đầu tiên chia sẻ trải nghiệm thực tế về sản phẩm này."}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* TƯƠNG TỰ */}
      {related.length > 0 && (
        <section id="tuong-tu" className="scroll-mt-48 pt-14">
          <SectionHeading
            eyebrow="Đối thủ cùng phân khúc"
            title={`So sánh với các ${p.category_name.toLowerCase()} khác`}
            action={
              <Link href={`/so-sanh?ids=${[p.id, ...related.slice(0, 2).map((r) => r.id)].join(",")}`} className="btn-outline">
                So sánh nhanh 3 sản phẩm
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} inCompare={compareIds.includes(r.id)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

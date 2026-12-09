import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Crown, RotateCcw, SlidersHorizontal, Sparkles, SearchX, Eye } from "lucide-react";
import { parseAnswers, runAdvisor, type Recommendation } from "@/lib/advisor";
import { getProduct, formatSpec, CARD_SPECS } from "@/lib/catalog";
import { readCompareIds } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { vnd } from "@/lib/format";
import { Breadcrumbs, Price, ProductImage, Stars, cx } from "@/components/ui";
import { AddToCartButton, CompareToggle } from "@/components/shop-buttons";
import { SaveAdvisorButton } from "@/components/save-advisor-button";

export const metadata = { title: "Kết quả tư vấn – SmartChoice" };

function ScoreRing({ score, size = 72 }: { score: number; size?: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const color = score >= 90 ? "#0f9d6b" : score >= 70 ? "#006194" : "#ff6b00";
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" role="img" aria-label={`${score}% phù hợp`}>
      <circle cx="36" cy="36" r={r} fill="none" stroke="#e5eeff" strokeWidth="7" />
      <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 36 36)" />
      <text x="36" y="41" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0b1c30">
        {score}%
      </text>
    </svg>
  );
}

function Reasons({ r }: { r: Recommendation }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-xl bg-emerald-50 p-4">
        <p className="mb-2 text-sm font-semibold text-emerald-800">Vì sao sản phẩm này phù hợp với bạn?</p>
        <ul className="space-y-1.5 text-sm text-emerald-900">
          {r.reasons.length ? (
            r.reasons.map((x) => (
              <li key={x} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> {x}
              </li>
            ))
          ) : (
            <li>Phù hợp ở mức tổng thể với nhu cầu đã chọn.</li>
          )}
        </ul>
      </div>
      <div className="rounded-xl bg-amber-50 p-4">
        <p className="mb-2 text-sm font-semibold text-amber-800">Lưu ý cần cân nhắc</p>
        <ul className="space-y-1.5 text-sm text-amber-900">
          {r.notes.length ? (
            r.notes.map((x) => (
              <li key={x} className="flex gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {x}
              </li>
            ))
          ) : (
            <li>Không có lưu ý đáng kể.</li>
          )}
        </ul>
      </div>
    </div>
  );
}

export default async function AdvisorResultPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const answers = parseAnswers(sp);
  const result = runAdvisor(answers);
  const [compareIds, user] = await Promise.all([readCompareIds(), getCurrentUser()]);
  const query = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();
  const adjustHref = `/tu-van/bat-dau?${query}`;

  if (!result.category) {
    return (
      <div className="container-page max-w-xl pt-16 text-center">
        <h1 className="text-2xl font-bold">Chưa có đủ thông tin để tư vấn</h1>
        <p className="mt-2 text-muted">Vui lòng hoàn thành khảo sát nhu cầu để nhận đề xuất.</p>
        <Link href="/tu-van/bat-dau" className="btn-primary mt-6">
          Bắt đầu khảo sát
        </Link>
      </div>
    );
  }

  const list = result.recommendations.length ? result.recommendations : result.nearest;
  const [top, ...alts] = list;
  const keys = CARD_SPECS[result.category.slug] ?? [];
  const details = list.map((r) => getProduct({ id: r.product.id }));
  const summary = `${result.category.name}: ${result.selections.slice(1).map((s) => s.label).join(", ")}`;

  return (
    <div>
      <div className="border-b border-line bg-white">
        <div className="container-page flex flex-wrap items-center gap-2 py-3 text-sm">
          <span className="flex items-center gap-1.5 font-semibold text-muted">
            <span className="size-2 rounded-full bg-success" /> Đang lọc đề xuất cho:
          </span>
          {result.selections.map((s) => (
            <span key={s.label} className="chip">
              {s.label}
            </span>
          ))}
          <span className="ml-auto flex gap-2">
            <Link href={adjustHref} className="btn-outline btn-sm">
              <SlidersHorizontal className="size-3.5" /> Điều chỉnh tiêu chí
            </Link>
            <Link href="/tu-van/bat-dau" className="btn-ghost btn-sm">
              <RotateCcw className="size-3.5" /> Tư vấn lại từ đầu
            </Link>
          </span>
        </div>
      </div>

      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "SmartChoice", href: "/tu-van" }, { label: "Kết quả tư vấn" }]} />

        {result.recommendations.length ? (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="eyebrow">
                <Sparkles className="size-3.5" /> Thuật toán SmartChoice
              </span>
              <h1 className="mt-2 max-w-3xl text-3xl leading-tight font-bold md:text-4xl">
                Tìm thấy {result.recommendations.length} thiết bị phù hợp nhất với nhu cầu của bạn
              </h1>
              <p className="mt-2 text-muted">
                Phân tích dựa trên {result.criteriaCount} tiêu chí kỹ thuật và ngân sách đã chọn.{" "}
                {!result.perfect && "Không có sản phẩm đạt 100%, dưới đây là các lựa chọn gần nhất (≥ 70%) kèm giải thích."}
              </p>
            </div>
            <SaveAdvisorButton loggedIn={!!user} query={query} summary={summary} topProductId={top?.product.id ?? null} />
          </div>
        ) : (
          <div className="card mb-8 flex flex-wrap items-center gap-5 border-amber-200 bg-amber-50/60 p-6">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <SearchX className="size-7" />
            </span>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">Chưa có thiết bị đạt mức phù hợp 70%</h1>
              <p className="mt-1 text-sm text-muted">
                Tiêu chí hiện tại khá khắt khe (thường do ngân sách thấp hơn mặt bằng hoặc ưu tiên mâu thuẫn nhau). Hãy thử nới ngân sách hoặc bỏ bớt một ưu tiên. Dưới đây là 3
                phương án gần nhất để bạn tham khảo.
              </p>
            </div>
            <Link href={adjustHref} className="btn-primary">
              <SlidersHorizontal className="size-4" /> Điều chỉnh tiêu chí
            </Link>
          </div>
        )}

        {top && (
          <article className={cx("card overflow-hidden", result.recommendations.length > 0 && "ring-2 ring-primary")}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-primary-tint px-6 py-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                <Crown className="size-3.5" /> {result.recommendations.length ? "Lựa chọn tối ưu nhất" : "Phương án gần nhất"}
              </span>
              <span className="flex items-center gap-3">
                <span className="text-right text-xs text-muted">
                  <span className="block font-semibold text-ink">Match score</span>
                  Mức độ phù hợp
                </span>
                <ScoreRing score={top.score} />
              </span>
            </div>
            <div className="grid gap-6 p-6 lg:grid-cols-[360px_1fr]">
              <Link href={`/san-pham/${top.product.slug}`}>
                <ProductImage src={top.product.image} alt={top.product.name} className="aspect-[4/3] w-full rounded-2xl bg-primary-tint" />
              </Link>
              <div>
                <p className="text-xs font-semibold tracking-wide text-subtle uppercase">{top.product.brand_name}</p>
                <h2 className="text-2xl font-bold">{top.product.name}</h2>
                {top.product.review_count > 0 && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm">
                    <Stars value={top.product.rating ?? 0} /> <strong>{top.product.rating?.toFixed(1)}</strong>
                    <span className="text-subtle">({top.product.review_count} đánh giá)</span>
                  </p>
                )}
                <div className="mt-3 rounded-xl bg-primary-tint p-4">
                  <Price price={top.product.price} compare={top.product.compare_price} size="lg" />
                  {top.withinBudget && top.budgetGap < 0 && (
                    <p className="mt-1 inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      Tiết kiệm {vnd(-top.budgetGap)} so với trần ngân sách
                    </p>
                  )}
                </div>
                <div className="mt-4">
                  <Reasons r={top} />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <AddToCartButton productId={top.product.id} disabled={top.product.stock === 0} label="Thêm vào giỏ hàng ngay" />
                  <Link href={`/san-pham/${top.product.slug}`} className="btn-outline">
                    <Eye className="size-4" /> Xem chi tiết sản phẩm
                  </Link>
                  <CompareToggle productId={top.product.id} active={compareIds.includes(top.product.id)} className="py-2.5!" />
                </div>
              </div>
            </div>
          </article>
        )}

        {alts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-bold">{alts.length} lựa chọn thay thế tiềm năng</h2>
            <p className="text-sm text-muted">Phù hợp nếu bạn cần thêm lựa chọn về thương hiệu hoặc ưu tiên khác một chút.</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {alts.map((r, i) => (
                <article key={r.product.id} className="card flex flex-col p-5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">Top {i + 2} đề xuất</span>
                    <span className="flex items-center gap-1 text-sm font-bold text-primary">
                      <CheckCircle2 className="size-4" /> {r.score}% phù hợp
                    </span>
                  </div>
                  <Link href={`/san-pham/${r.product.slug}`} className="mt-3 block">
                    <ProductImage src={r.product.image} alt={r.product.name} className="aspect-[16/9] w-full rounded-xl bg-primary-tint" />
                  </Link>
                  <p className="mt-3 text-xs font-semibold text-subtle uppercase">{r.product.brand_name}</p>
                  <h3 className="font-display text-lg font-bold">{r.product.name}</h3>
                  <p className="mt-1 font-display text-xl font-bold">{vnd(r.product.price)}</p>
                  <ul className="mt-3 flex-1 space-y-1 text-sm">
                    {r.reasons.slice(0, 2).map((x) => (
                      <li key={x} className="flex gap-1.5 text-emerald-800">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" /> {x}
                      </li>
                    ))}
                    {r.notes.slice(0, 1).map((x) => (
                      <li key={x} className="flex gap-1.5 rounded-lg bg-amber-50 p-2 text-amber-900">
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {x}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex gap-2">
                    <AddToCartButton productId={r.product.id} disabled={r.product.stock === 0} compact className="flex-1" label="Thêm giỏ" />
                    <Link href={`/san-pham/${r.product.slug}`} className="btn-outline btn-sm">
                      Chi tiết
                    </Link>
                    <CompareToggle productId={r.product.id} active={compareIds.includes(r.product.id)} withLabel={false} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {list.length > 1 && (
          <section className="card mt-10 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-xl font-bold">Đối chiếu trực quan nhanh</h2>
                <p className="text-sm text-muted">Bảng so sánh các thông số chính giữa {list.length} đề xuất.</p>
              </div>
              <Link href={`/so-sanh?ids=${list.map((r) => r.product.id).join(",")}`} className="btn-soft">
                Mở bảng so sánh chi tiết <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th>Tiêu chí</th>
                    {list.map((r, i) => (
                      <th key={r.product.id} className={cx(i === 0 && "text-primary!")}>
                        {r.product.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-muted">Mức khớp nhu cầu</td>
                    {list.map((r, i) => (
                      <td key={r.product.id} className={cx("font-bold", i === 0 && "bg-primary-tint text-primary")}>
                        {r.score}%
                      </td>
                    ))}
                  </tr>
                  {keys.map((k) => {
                    const def = details[0]?.specs.find((s) => s.key === k);
                    return (
                      <tr key={k}>
                        <td className="text-muted">{def?.label ?? k}</td>
                        {details.map((d, i) => {
                          const s = d?.specs.find((x) => x.key === k);
                          return (
                            <td key={i} className={cx(i === 0 && "bg-primary-tint font-semibold")}>
                              {formatSpec(s?.value, s?.unit)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  <tr>
                    <td className="text-muted">Giá niêm yết</td>
                    {list.map((r, i) => (
                      <td key={r.product.id} className={cx("font-semibold", i === 0 && "bg-primary-tint text-primary")}>
                        {vnd(r.product.price)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-4 rounded-2xl bg-primary-tint p-6">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-white">
            <Sparkles className="size-6" />
          </span>
          <div className="flex-1">
            <h3 className="font-bold">Chưa thấy thiết bị ưng ý 100%?</h3>
            <p className="text-sm text-muted">Thử điều chỉnh ngân sách hoặc ưu tiên, hoặc gọi chuyên viên YUKITECH qua hotline 1900 8899.</p>
          </div>
          <Link href={adjustHref} className="btn-outline">
            Điều chỉnh tiêu chí tìm kiếm
          </Link>
        </div>
      </div>
    </div>
  );
}

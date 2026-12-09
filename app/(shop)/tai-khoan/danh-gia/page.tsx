import Link from "next/link";
import { Sparkles, Star } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { REVIEW_STATUS, fmtDate } from "@/lib/format";
import { Stars, cx, ProductImage } from "@/components/ui";

export const metadata = { title: "Đánh giá & tư vấn đã lưu" };

export default async function MyReviews() {
  const user = await requireUser("/tai-khoan/danh-gia");
  const db = getDb();
  const reviews = db
    .prepare(
      `SELECT r.*, p.name AS product, p.slug, p.image FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.user_id = ? ORDER BY r.created_at DESC`,
    )
    .all(user.id) as { id: number; rating: number; title: string | null; content: string; status: string; admin_reply: string | null; created_at: string; product: string; slug: string; image: string }[];
  const saved = db
    .prepare(
      `SELECT a.*, p.name AS product, p.slug FROM advisor_results a LEFT JOIN products p ON p.id = a.top_product_id WHERE a.user_id = ? ORDER BY a.created_at DESC`,
    )
    .all(user.id) as { id: number; query: string; summary: string; created_at: string; product: string | null; slug: string | null }[];
  const toReview = db
    .prepare(
      `SELECT DISTINCT p.id, p.name, p.slug, p.image FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id
       WHERE o.user_id = ? AND o.status = 'delivered' AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.user_id = o.user_id AND r.product_id = p.id) LIMIT 6`,
    )
    .all(user.id) as { id: number; name: string; slug: string; image: string }[];
  return (
    <div className="space-y-8">
      {toReview.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Sản phẩm chờ bạn đánh giá</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {toReview.map((p) => (
              <div key={p.id} className="card flex items-center gap-3 p-3">
                <ProductImage src={p.image} alt={p.name} className="size-14 rounded-lg" />
                <span className="flex-1 text-sm font-medium">{p.name}</span>
                <Link href={`/san-pham/${p.slug}/danh-gia/viet`} className="btn-primary btn-sm">Đánh giá</Link>
              </div>
            ))}
          </div>
        </section>
      )}
      <section>
        <h1 className="mb-3 text-2xl font-bold">Đánh giá của tôi</h1>
        {reviews.length === 0 ? (
          <div className="card p-8 text-center text-sm text-muted">
            <Star className="mx-auto mb-2 size-8 text-primary" /> Bạn chưa viết đánh giá nào.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <ProductImage src={r.image} alt={r.product} className="size-12 rounded-lg" />
                  <div className="flex-1">
                    <Link href={`/san-pham/${r.slug}`} className="font-semibold hover:text-primary">{r.product}</Link>
                    <p className="flex items-center gap-2 text-xs text-subtle">
                      <Stars value={r.rating} size={12} /> {fmtDate(r.created_at)}
                    </p>
                  </div>
                  <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", REVIEW_STATUS[r.status].tone)}>{REVIEW_STATUS[r.status].label}</span>
                </div>
                {r.title && <p className="mt-2 font-medium">{r.title}</p>}
                <p className="mt-1 text-sm text-muted">{r.content}</p>
                {r.admin_reply && <p className="mt-2 rounded-lg bg-primary-tint p-2 text-xs"><strong className="text-primary">YUKITECH:</strong> {r.admin_reply}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">Kết quả tư vấn đã lưu</h2>
        {saved.length === 0 ? (
          <div className="card flex flex-wrap items-center gap-4 p-6 text-sm text-muted">
            <Sparkles className="size-6 text-primary" /> Bạn chưa lưu kết quả tư vấn nào.
            <Link href="/tu-van" className="btn-primary btn-sm ml-auto">Tư vấn ngay</Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {saved.map((s) => (
              <li key={s.id} className="card flex flex-wrap items-center gap-3 p-4">
                <Sparkles className="size-5 text-primary" />
                <div className="flex-1">
                  <p className="font-medium">{s.summary}</p>
                  <p className="text-xs text-subtle">
                    {fmtDate(s.created_at, true)}
                    {s.product ? ` · Đề xuất số 1: ${s.product}` : ""}
                  </p>
                </div>
                <Link href={`/tu-van/ket-qua?${s.query}`} className="btn-outline btn-sm">Xem lại kết quả</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

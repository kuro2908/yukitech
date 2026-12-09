import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ClipboardList, MessageSquareText, Star, Users, Wallet } from "lucide-react";
import { getDb } from "@/lib/db";
import { fmtDate, vnd } from "@/lib/format";
import { ProductImage, Stars, cx } from "@/components/ui";
import { StatusBadge } from "@/components/order-view";
import { RevenueChart } from "@/components/admin/revenue-chart";

export const metadata = { title: "Tổng quan" };

const VALID = "status != 'cancelled'";

export default async function Dashboard() {
  const db = getDb();
  const k = db
    .prepare(
      `SELECT
        (SELECT COALESCE(SUM(total),0) FROM orders WHERE ${VALID} AND created_at >= datetime('now','-30 days')) AS rev,
        (SELECT COALESCE(SUM(total),0) FROM orders WHERE ${VALID} AND created_at >= datetime('now','-60 days') AND created_at < datetime('now','-30 days')) AS rev_prev,
        (SELECT COUNT(*) FROM orders WHERE created_at >= datetime('now','-30 days')) AS orders,
        (SELECT COUNT(*) FROM orders WHERE created_at >= datetime('now','-60 days') AND created_at < datetime('now','-30 days')) AS orders_prev,
        (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending,
        (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
        (SELECT COUNT(*) FROM users WHERE role = 'customer' AND created_at >= datetime('now','-30 days')) AS new_customers,
        (SELECT ROUND(AVG(rating),2) FROM reviews WHERE status = 'approved') AS rating,
        (SELECT COUNT(*) FROM reviews WHERE status = 'pending') AS pending_reviews`,
    )
    .get() as Record<string, number>;

  const daily = db
    .prepare(
      `SELECT date(created_at, 'localtime') AS day, SUM(total) AS revenue, COUNT(*) AS orders FROM orders
       WHERE ${VALID} AND created_at >= datetime('now','-30 days') GROUP BY day`,
    )
    .all() as { day: string; revenue: number; orders: number }[];
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const row = byDay.get(key);
    return { day: key, label: `${d.getDate()}/${d.getMonth() + 1}`, revenue: row?.revenue ?? 0, orders: row?.orders ?? 0 };
  });

  const cats = db
    .prepare(
      `SELECT c.name, COALESCE(SUM(oi.price * oi.qty),0) AS revenue, COALESCE(SUM(oi.qty),0) AS qty
       FROM categories c LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id AND oi.order_id IN (SELECT id FROM orders WHERE ${VALID} AND created_at >= datetime('now','-30 days'))
       GROUP BY c.id ORDER BY revenue DESC`,
    )
    .all() as { name: string; revenue: number; qty: number }[];
  const catTotal = cats.reduce((s, c) => s + c.revenue, 0) || 1;

  const latest = db.prepare("SELECT id, code, full_name, total, status, payment_method, created_at FROM orders ORDER BY created_at DESC LIMIT 6").all() as {
    id: number;
    code: string;
    full_name: string;
    total: number;
    status: string;
    payment_method: string;
    created_at: string;
  }[];
  const lowStock = db.prepare("SELECT id, name, image, stock FROM products WHERE stock <= 5 ORDER BY stock LIMIT 5").all() as { id: number; name: string; image: string; stock: number }[];
  const top = db
    .prepare(
      `SELECT p.id, p.name, p.image, SUM(oi.qty) AS qty, SUM(oi.qty * oi.price) AS revenue FROM order_items oi JOIN products p ON p.id = oi.product_id
       JOIN orders o ON o.id = oi.order_id WHERE o.${VALID} AND o.created_at >= datetime('now','-30 days') GROUP BY p.id ORDER BY qty DESC LIMIT 5`,
    )
    .all() as { id: number; name: string; image: string; qty: number; revenue: number }[];
  const reviews = db
    .prepare("SELECT r.id, r.rating, r.content, r.created_at, u.full_name, p.name AS product FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id WHERE r.status = 'pending' ORDER BY r.created_at DESC LIMIT 4")
    .all() as { id: number; rating: number; content: string; created_at: string; full_name: string; product: string }[];

  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
  const kpis = [
    { label: "Doanh thu 30 ngày", value: vnd(k.rev), delta: delta(k.rev, k.rev_prev), icon: Wallet, href: "/admin/don-hang" },
    { label: "Đơn hàng 30 ngày", value: k.orders, delta: delta(k.orders, k.orders_prev), icon: ClipboardList, href: "/admin/don-hang", note: `${k.pending} đơn chờ xác nhận` },
    { label: "Khách hàng", value: k.customers, icon: Users, href: "/admin/nguoi-dung", note: `+${k.new_customers} trong 30 ngày` },
    { label: "Điểm đánh giá TB", value: `${k.rating ?? 0}/5`, icon: Star, href: "/admin/danh-gia", note: `${k.pending_reviews} đánh giá chờ duyệt` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Tổng quan cửa hàng</h1>
        <p className="text-sm text-muted">Số liệu 30 ngày gần nhất, so với 30 ngày trước đó.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((x) => (
          <Link key={x.label} href={x.href} className="card p-5 hover:border-primary">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">{x.label}</span>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <x.icon className="size-[18px]" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold">{x.value}</p>
            {x.delta != null ? (
              <p className={cx("mt-1 flex items-center gap-1 text-xs font-semibold", x.delta >= 0 ? "text-success" : "text-danger")}>
                {x.delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {x.delta >= 0 ? "+" : ""}
                {x.delta}% so với kỳ trước
              </p>
            ) : (
              <p className="mt-1 text-xs text-subtle">{x.note}</p>
            )}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="card p-5">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="font-display font-bold">Doanh thu theo ngày</h2>
              <p className="text-xs text-subtle">Không tính đơn đã hủy · rê chuột vào cột để xem chi tiết</p>
            </div>
            <p className="font-display text-lg font-bold text-primary">{vnd(k.rev)}</p>
          </div>
          <RevenueChart data={series} />
          <details className="mt-2 text-xs text-muted">
            <summary className="cursor-pointer">Xem dạng bảng</summary>
            <table className="table-base mt-2">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th className="text-right">Số đơn</th>
                  <th className="text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {series.filter((s) => s.orders).map((s) => (
                  <tr key={s.day}>
                    <td>{s.label}</td>
                    <td className="text-right">{s.orders}</td>
                    <td className="text-right">{vnd(s.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="card p-5">
          <h2 className="font-display font-bold">Doanh thu theo danh mục</h2>
          <p className="mb-4 text-xs text-subtle">Tỷ trọng trong 30 ngày</p>
          <ul className="space-y-4">
            {cats.map((c) => {
              const pct = Math.round((c.revenue / catTotal) * 100);
              return (
                <li key={c.name}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-muted">
                      {pct}% · {c.qty} sp
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-primary-tint">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-subtle">{vnd(c.revenue)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-display font-bold">Đơn hàng mới nhất</h2>
            <Link href="/admin/don-hang" className="link text-sm">Tất cả đơn</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Ngày đặt</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/don-hang/${o.id}`} className="font-semibold text-primary">{o.code}</Link>
                    </td>
                    <td>{o.full_name}</td>
                    <td className="text-subtle">{fmtDate(o.created_at, true)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="text-right font-semibold">{vnd(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-display font-bold">Bán chạy 30 ngày</h2>
          <ol className="mt-3 space-y-3">
            {top.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="w-4 text-sm font-bold text-subtle">{i + 1}</span>
                <ProductImage src={p.image} alt={p.name} className="size-10 rounded-lg" />
                <Link href={`/admin/san-pham/${p.id}`} className="line-clamp-1 flex-1 text-sm font-medium hover:text-primary">{p.name}</Link>
                <span className="text-xs text-muted">{p.qty} sp</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display font-bold">
            <AlertTriangle className="size-4 text-amber-600" /> Sắp hết hàng (≤ 5)
          </h2>
          {lowStock.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Tồn kho đều ổn định.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <ProductImage src={p.image} alt={p.name} className="size-10 rounded-lg" />
                  <span className="flex-1 text-sm">{p.name}</span>
                  <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", p.stock === 0 ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800")}>
                    {p.stock === 0 ? "Hết hàng" : `Còn ${p.stock}`}
                  </span>
                  <Link href={`/admin/san-pham/${p.id}`} className="link text-xs">Nhập thêm</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display font-bold">
              <MessageSquareText className="size-4 text-primary" /> Đánh giá chờ duyệt
            </h2>
            <Link href="/admin/danh-gia?status=pending" className="link text-sm">Kiểm duyệt</Link>
          </div>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Không có đánh giá nào đang chờ.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-2.5 text-sm">
                  <p className="flex items-center gap-2">
                    <strong>{r.full_name}</strong> <Stars value={r.rating} size={12} />
                    <span className="ml-auto text-xs text-subtle">{fmtDate(r.created_at)}</span>
                  </p>
                  <p className="text-xs text-primary">{r.product}</p>
                  <p className="line-clamp-2 text-muted">{r.content}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

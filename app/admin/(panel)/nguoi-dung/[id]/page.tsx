import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Mail, MapPin, Phone, Unlock } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { REVIEW_STATUS, fmtDate, vnd } from "@/lib/format";
import { toggleUserLockAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/admin-ui";
import { StatusBadge } from "@/components/order-view";
import { Stars, cx } from "@/components/ui";

export const metadata = { title: "Hồ sơ khách hàng" };

export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAdmin();
  const db = getDb();
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(Number(id)) as
    | { id: number; full_name: string; email: string; phone: string | null; address: string | null; role: string; status: string; created_at: string }
    | undefined;
  if (!u) notFound();
  const orders = db.prepare("SELECT id, code, status, total, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC").all(u.id) as {
    id: number;
    code: string;
    status: string;
    total: number;
    created_at: string;
  }[];
  const reviews = db
    .prepare("SELECT r.id, r.rating, r.content, r.status, r.created_at, p.name AS product FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.user_id = ? ORDER BY r.created_at DESC")
    .all(u.id) as { id: number; rating: number; content: string; status: string; created_at: string; product: string }[];
  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const delivered = orders.filter((o) => o.status === "delivered").length;

  return (
    <div className="space-y-5">
      <Link href="/admin/nguoi-dung" className="link text-sm">← Danh sách khách hàng</Link>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="card h-fit space-y-4 p-6">
          <div className="text-center">
            <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary text-3xl font-bold text-white">{u.full_name.split(" ").pop()?.[0]}</span>
            <h1 className="mt-3 text-xl font-bold">{u.full_name}</h1>
            <p className="text-sm text-subtle">{u.role === "admin" ? "Quản trị viên" : "Khách hàng"} · tham gia {fmtDate(u.created_at)}</p>
            <span className={cx("mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", u.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800")}>
              {u.status === "active" ? "Đang hoạt động" : "Đã khóa"}
            </span>
          </div>
          <div className="space-y-2 border-t border-line pt-4 text-sm">
            <p className="flex items-center gap-2"><Mail className="size-4 text-subtle" /> {u.email}</p>
            <p className="flex items-center gap-2"><Phone className="size-4 text-subtle" /> {u.phone ?? "Chưa cập nhật"}</p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-subtle" /> {u.address ?? "Chưa cập nhật"}</p>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div><p className="font-display text-lg font-bold">{orders.length}</p><p className="text-xs text-subtle">Đơn hàng</p></div>
            <div><p className="font-display text-lg font-bold">{delivered}</p><p className="text-xs text-subtle">Đã giao</p></div>
            <div><p className="font-display text-lg font-bold">{reviews.length}</p><p className="text-xs text-subtle">Đánh giá</p></div>
          </div>
          <p className="rounded-xl bg-primary-tint p-3 text-center text-sm">Tổng chi tiêu <strong className="block font-display text-lg text-primary">{vnd(spent)}</strong></p>
          {u.id !== me.id && (
            <ActionButton
              action={toggleUserLockAction.bind(null, u.id)}
              confirm={u.status === "active" ? "Khóa tài khoản này? Mọi phiên đăng nhập sẽ bị hủy." : "Kích hoạt lại tài khoản này?"}
              className={cx("btn w-full justify-center", u.status === "active" ? "border border-rose-200 text-danger hover:bg-rose-50" : "btn-primary")}
            >
              {u.status === "active" ? <Lock className="size-4" /> : <Unlock className="size-4" />}
              {u.status === "active" ? "Khóa tài khoản" : "Mở khóa tài khoản"}
            </ActionButton>
          )}
        </aside>
        <div className="space-y-5">
          <section className="card overflow-x-auto">
            <h2 className="px-5 pt-5 pb-2 font-display font-bold">Lịch sử đơn hàng</h2>
            {orders.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-muted">Chưa có đơn hàng.</p>
            ) : (
              <table className="table-base">
                <thead>
                  <tr><th>Mã đơn</th><th>Ngày đặt</th><th>Trạng thái</th><th className="text-right">Tổng tiền</th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/don-hang/${o.id}`} className="font-semibold text-primary">{o.code}</Link></td>
                      <td className="text-subtle">{fmtDate(o.created_at, true)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="text-right font-semibold">{vnd(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-2 font-display font-bold">Đánh giá đã viết</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted">Chưa có đánh giá.</p>
            ) : (
              <ul className="divide-y divide-line">
                {reviews.map((r) => (
                  <li key={r.id} className="py-3 text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <Stars value={r.rating} size={12} /> <span className="font-medium">{r.product}</span>
                      <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", REVIEW_STATUS[r.status].tone)}>{REVIEW_STATUS[r.status].label}</span>
                      <span className="ml-auto text-xs text-subtle">{fmtDate(r.created_at)}</span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-muted">{r.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

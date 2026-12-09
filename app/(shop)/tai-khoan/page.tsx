import Link from "next/link";
import { Package, Star, Wallet, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fmtDate, vnd } from "@/lib/format";
import { Notice } from "@/components/ui";
import { PasswordForm, ProfileForm } from "@/components/account-forms";
import { StatusBadge } from "@/components/order-view";

export const metadata = { title: "Tài khoản của tôi" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const db = getDb();
  const s = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM orders WHERE user_id = ?) AS orders,
              (SELECT COALESCE(SUM(total),0) FROM orders WHERE user_id = ? AND status != 'cancelled') AS spent,
              (SELECT COUNT(*) FROM reviews WHERE user_id = ?) AS reviews,
              (SELECT COUNT(*) FROM advisor_results WHERE user_id = ?) AS saved`,
    )
    .get(user.id, user.id, user.id, user.id) as { orders: number; spent: number; reviews: number; saved: number };
  const recent = db.prepare("SELECT code, status, total, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 3").all(user.id) as {
    code: string;
    status: string;
    total: number;
    created_at: string;
  }[];
  return (
    <div className="space-y-6">
      {welcome && <Notice tone="success">Chào mừng {user.full_name} đến với YUKITECH! Hãy cập nhật số điện thoại và địa chỉ để đặt hàng nhanh hơn.</Notice>}
      <h1 className="text-2xl font-bold">Tổng quan tài khoản</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { icon: Package, l: "Đơn hàng", v: s.orders, href: "/tai-khoan/don-hang" },
          { icon: Wallet, l: "Tổng chi tiêu", v: vnd(s.spent), href: "/tai-khoan/don-hang" },
          { icon: Star, l: "Đánh giá đã viết", v: s.reviews, href: "/tai-khoan/danh-gia" },
          { icon: Sparkles, l: "Tư vấn đã lưu", v: s.saved, href: "/tai-khoan/danh-gia" },
        ].map((x) => (
          <Link key={x.l} href={x.href} className="card p-4 hover:border-primary">
            <x.icon className="size-5 text-primary" />
            <p className="mt-2 font-display text-xl font-bold">{x.v}</p>
            <p className="text-xs text-muted">{x.l}</p>
          </Link>
        ))}
      </div>
      {recent.length > 0 && (
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display font-bold">Đơn hàng gần đây</h2>
            <Link href="/tai-khoan/don-hang" className="link text-sm">Xem tất cả</Link>
          </div>
          <ul className="divide-y divide-line text-sm">
            {recent.map((o) => (
              <li key={o.code} className="flex flex-wrap items-center gap-3 py-2.5">
                <Link href={`/tai-khoan/don-hang/${o.code}`} className="font-semibold text-primary">{o.code}</Link>
                <span className="text-subtle">{fmtDate(o.created_at)}</span>
                <StatusBadge status={o.status} />
                <span className="ml-auto font-semibold">{vnd(o.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Thông tin cá nhân</h2>
        <ProfileForm user={user} />
      </section>
      <section className="card p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Bảo mật – đổi mật khẩu</h2>
        <PasswordForm />
      </section>
    </div>
  );
}

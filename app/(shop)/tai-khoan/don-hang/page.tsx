import Link from "next/link";
import { Package } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ORDER_STATUS, fmtDate, vnd } from "@/lib/format";
import { EmptyState, cx } from "@/components/ui";
import { StatusBadge } from "@/components/order-view";

export const metadata = { title: "Đơn hàng của tôi" };

export default async function MyOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser("/tai-khoan/don-hang");
  const { status } = await searchParams;
  const db = getDb();
  const orders = db
    .prepare(
      `SELECT o.*, (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) AS item_count,
              (SELECT image FROM order_items WHERE order_id = o.id LIMIT 1) AS image,
              (SELECT name FROM order_items WHERE order_id = o.id LIMIT 1) AS first_name
       FROM orders o WHERE o.user_id = ? ${status ? "AND o.status = ?" : ""} ORDER BY o.created_at DESC`,
    )
    .all(...(status ? [user.id, status] : [user.id])) as { id: number; code: string; status: string; total: number; created_at: string; item_count: number; image: string; first_name: string; payment_method: string }[];
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Đơn hàng của tôi</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/tai-khoan/don-hang" className={cx("chip", !status && "border-primary bg-primary text-white")}>Tất cả</Link>
        {Object.entries(ORDER_STATUS).map(([k, s]) => (
          <Link key={k} href={`/tai-khoan/don-hang?status=${k}`} className={cx("chip", status === k && "border-primary bg-primary text-white")}>{s.label}</Link>
        ))}
      </div>
      {orders.length === 0 ? (
        <EmptyState icon={<Package className="size-8" />} title="Chưa có đơn hàng" desc="Các đơn hàng bạn đặt sẽ xuất hiện tại đây." action={<Link href="/san-pham" className="btn-primary">Mua sắm ngay</Link>} />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/tai-khoan/don-hang/${o.code}`} className="card flex flex-wrap items-center gap-4 p-4 hover:border-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.image ?? ""} alt="" className="size-16 rounded-xl bg-primary-tint object-cover" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-bold text-primary">{o.code}</span>
                  <StatusBadge status={o.status} />
                </p>
                <p className="truncate text-sm">{o.first_name}{o.item_count > 1 ? ` và ${o.item_count - 1} sản phẩm khác` : ""}</p>
                <p className="text-xs text-subtle">Đặt ngày {fmtDate(o.created_at, true)}</p>
              </div>
              <p className="font-display text-lg font-bold">{vnd(o.total)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

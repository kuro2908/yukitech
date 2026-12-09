import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { loadOrder, OrderDetail, StatusBadge } from "@/components/order-view";
import { CancelOrderButton } from "@/components/account-forms";

export const metadata = { title: "Chi tiết đơn hàng" };

export default async function MyOrderDetail({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await requireUser(`/tai-khoan/don-hang/${code}`);
  const data = loadOrder({ code });
  if (!data || data.order.user_id !== user.id) notFound();
  const { order } = data;
  return (
    <div>
      <Link href="/tai-khoan/don-hang" className="link text-sm">← Quay lại danh sách</Link>
      <div className="mt-2 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Đơn hàng {order.code}</h1>
        <StatusBadge status={order.status} />
        <span className="text-sm text-subtle">Đặt ngày {fmtDate(order.created_at, true)}</span>
        <span className="ml-auto flex gap-2">
          {["pending", "confirmed"].includes(order.status) && <CancelOrderButton orderId={order.id} />}
          {order.status === "delivered" && data.items[0]?.slug && (
            <Link href={`/san-pham/${data.items[0].slug}/danh-gia/viet`} className="btn-primary btn-sm">Viết đánh giá</Link>
          )}
        </span>
      </div>
      <OrderDetail {...data} />
    </div>
  );
}

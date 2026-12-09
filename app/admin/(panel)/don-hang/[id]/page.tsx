import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, User } from "lucide-react";
import { ORDER_FLOW, ORDER_STATUS, fmtDate } from "@/lib/format";
import { getDb } from "@/lib/db";
import { updateOrderStatusAction } from "@/app/actions/admin";
import { loadOrder, OrderDetail, StatusBadge } from "@/components/order-view";
import { AdminForm } from "@/components/admin/admin-ui";

export const metadata = { title: "Chi tiết đơn hàng" };

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = loadOrder({ id: Number(id) });
  if (!data) notFound();
  const { order } = data;
  const finished = order.status === "delivered" || order.status === "cancelled";
  const idx = ORDER_FLOW.indexOf(order.status as (typeof ORDER_FLOW)[number]);
  const nextStatuses = finished ? [order.status] : [...ORDER_FLOW.slice(idx), "cancelled"];
  const customer = order.user_id
    ? (getDb().prepare("SELECT id, full_name, email, (SELECT COUNT(*) FROM orders WHERE user_id = users.id) AS orders FROM users WHERE id = ?").get(order.user_id) as
        | { id: number; full_name: string; email: string; orders: number }
        | undefined)
    : undefined;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/don-hang" className="link text-sm">← Danh sách đơn hàng</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Đơn hàng {order.code}</h1>
          <StatusBadge status={order.status} />
          <span className="text-sm text-subtle">Đặt lúc {fmtDate(order.created_at, true)}</span>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <h2 className="mb-1 font-display font-bold">Cập nhật trạng thái</h2>
          <p className="mb-4 text-xs text-subtle">
            {finished
              ? "Đơn hàng đã kết thúc. Bạn vẫn có thể thêm ghi chú hoặc cập nhật trạng thái thanh toán."
              : "Trạng thái chỉ được chuyển tiến theo quy trình. Hủy đơn sẽ hoàn lại tồn kho; giao thành công sẽ tự đánh dấu đã thanh toán."}
          </p>
          <AdminForm
            key={`${order.status}-${order.payment_status}`}
            action={updateOrderStatusAction}
            cols={3}
            submitLabel="Cập nhật đơn hàng"
            fields={[
              { name: "id", type: "hidden", value: order.id },
              { name: "status", label: "Trạng thái đơn", type: "select", value: order.status, options: nextStatuses.map((s) => ({ value: s, label: ORDER_STATUS[s].label })) },
              {
                name: "payment_status",
                label: "Thanh toán",
                type: "select",
                value: order.payment_status,
                options: [
                  { value: "unpaid", label: "Chưa thanh toán" },
                  { value: "paid", label: "Đã thanh toán" },
                  { value: "refunded", label: "Đã hoàn tiền" },
                ],
              },
              { name: "note", label: "Ghi chú (lưu vào lịch sử)", placeholder: "VD: Đã bàn giao GHN, mã vận đơn…" },
            ]}
          />
        </section>
        <section className="card space-y-2 p-5 text-sm">
          <h2 className="mb-1 font-display font-bold">Tài khoản đặt hàng</h2>
          {customer ? (
            <>
              <p className="flex items-center gap-2"><User className="size-4 text-subtle" /> {customer.full_name}</p>
              <p className="flex items-center gap-2"><Mail className="size-4 text-subtle" /> {customer.email}</p>
              <Link href={`/admin/nguoi-dung/${customer.id}`} className="link block pt-2">
                Xem hồ sơ thành viên ({customer.orders} đơn) →
              </Link>
            </>
          ) : (
            <p className="text-muted">Khách vãng lai – đặt hàng không đăng nhập.</p>
          )}
        </section>
      </div>
      <OrderDetail {...data} linkProducts={false} />
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { CheckCircle2, Copy, Printer } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, vnd } from "@/lib/format";
import { BANK, vietQrDataUrl } from "@/lib/vietqr";
import { loadOrder, OrderDetail } from "@/components/order-view";

export const metadata = { title: "Đặt hàng thành công" };

export default async function OrderSuccess({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = loadOrder({ code });
  if (!data) notFound();
  const user = await getCurrentUser();
  const last = (await cookies()).get("yk_last_order")?.value;
  const allowed = last === code || (user && (user.id === data.order.user_id || user.role === "admin"));
  if (!allowed) notFound();
  const { order } = data;
  const qr = order.payment_method === "bank" && order.payment_status !== "paid" ? await vietQrDataUrl(order.total, order.code) : null;
  return (
    <div className="container-page max-w-5xl pt-8">
      <div className="card flex flex-col items-center p-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-success">
          <CheckCircle2 className="size-9" />
        </span>
        <h1 className="mt-4 text-3xl font-bold">Đặt hàng thành công!</h1>
        <p className="mt-2 text-muted">
          Cảm ơn {order.full_name}. Mã đơn hàng của bạn là <strong className="font-display text-lg text-primary">{order.code}</strong> · {fmtDate(order.created_at, true)}
        </p>
        <p className="mt-1 text-sm text-subtle">
          Chúng tôi sẽ gọi xác nhận qua số {order.phone} trong ít phút. Bạn có thể tra cứu đơn bằng mã đơn + số điện thoại.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/san-pham" className="btn-outline">
            Tiếp tục mua sắm
          </Link>
          {user ? (
            <Link href={`/tai-khoan/don-hang/${order.code}`} className="btn-primary">
              Theo dõi đơn hàng
            </Link>
          ) : (
            <Link href={`/tra-cuu-don-hang?code=${order.code}`} className="btn-primary">
              Tra cứu đơn hàng
            </Link>
          )}
        </div>
      </div>

      {qr && (
        <div className="card mt-6 grid items-center gap-6 p-6 md:grid-cols-[240px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`Mã VietQR thanh toán đơn ${order.code}`} className="mx-auto w-56 rounded-xl border border-line p-2" />
          <div>
            <h2 className="text-xl font-bold">Quét mã VietQR để thanh toán</h2>
            <p className="mt-1 text-sm text-muted">Mở app ngân hàng bất kỳ và quét mã. Số tiền và nội dung đã được điền sẵn.</p>
            <dl className="mt-4 grid grid-cols-[140px_1fr] gap-y-2 text-sm">
              <dt className="text-muted">Ngân hàng</dt>
              <dd className="font-semibold">{BANK.name}</dd>
              <dt className="text-muted">Số tài khoản</dt>
              <dd className="font-semibold">{BANK.account}</dd>
              <dt className="text-muted">Chủ tài khoản</dt>
              <dd className="font-semibold">{BANK.holder}</dd>
              <dt className="text-muted">Số tiền</dt>
              <dd className="font-display text-lg font-bold text-primary">{vnd(order.total)}</dd>
              <dt className="text-muted">Nội dung</dt>
              <dd className="flex items-center gap-1.5 font-semibold">
                {order.code} <Copy className="size-3.5 text-subtle" />
              </dd>
            </dl>
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Đơn hàng sẽ được xác nhận sau khi YUKITECH nhận được chuyển khoản (thường trong 5 phút giờ hành chính).
            </p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Hóa đơn & chi tiết đơn hàng</h2>
          <span className="flex items-center gap-1.5 text-xs text-subtle">
            <Printer className="size-3.5" /> Nhấn Ctrl/⌘ + P để in hóa đơn
          </span>
        </div>
        <OrderDetail {...data} />
      </div>
    </div>
  );
}

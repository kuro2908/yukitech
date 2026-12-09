import Form from "next/form";
import { PackageSearch } from "lucide-react";
import { Breadcrumbs, Notice } from "@/components/ui";
import { loadOrder, OrderDetail, StatusBadge } from "@/components/order-view";

export const metadata = { title: "Tra cứu đơn hàng" };

export default async function LookupPage({ searchParams }: { searchParams: Promise<{ code?: string; phone?: string }> }) {
  const { code = "", phone = "" } = await searchParams;
  const c = code.trim().toUpperCase();
  const ph = phone.replace(/\s/g, "");
  const data = c && ph ? loadOrder({ code: c }) : null;
  const match = data && data.order.phone.replace(/\s/g, "") === ph ? data : null;
  return (
    <div className="container-page max-w-5xl pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Tra cứu đơn hàng" }]} />
      <div className="card p-6 md:p-8">
        <div className="flex items-center gap-3">
          <PackageSearch className="size-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Tra cứu đơn hàng</h1>
            <p className="text-sm text-muted">Nhập mã đơn (VD: YK240000) và số điện thoại đặt hàng.</p>
          </div>
        </div>
        <Form action="/tra-cuu-don-hang" className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <input name="code" defaultValue={code} placeholder="Mã đơn hàng" className="input" aria-label="Mã đơn hàng" required />
          <input name="phone" defaultValue={phone} placeholder="Số điện thoại" className="input" aria-label="Số điện thoại" required />
          <button className="btn-primary">Tra cứu</button>
        </Form>
      </div>
      <div className="mt-6">
        {c && ph && !match && <Notice tone="error">Không tìm thấy đơn hàng khớp mã và số điện thoại. Vui lòng kiểm tra lại.</Notice>}
        {match && (
          <>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-xl font-bold">Đơn {match.order.code}</h2>
              <StatusBadge status={match.order.status} />
            </div>
            <OrderDetail {...match} />
          </>
        )}
      </div>
    </div>
  );
}

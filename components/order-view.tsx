import Link from "next/link";
import { Check, X } from "lucide-react";
import { getDb } from "@/lib/db";
import { ORDER_FLOW, ORDER_STATUS, PAYMENT_LABEL, SHIPPING_OPTIONS, fmtDate, vnd } from "@/lib/format";
import { ProductImage, cx } from "./ui";

export type Order = {
  id: number;
  code: string;
  user_id: number | null;
  full_name: string;
  phone: string;
  email: string | null;
  address: string;
  note: string | null;
  shipping_method: string;
  shipping_fee: number;
  payment_method: string;
  payment_status: string;
  status: string;
  subtotal: number;
  total: number;
  created_at: string;
  updated_at: string;
};
export type OrderItem = { id: number; product_id: number | null; name: string; image: string | null; price: number; qty: number; slug: string | null };
export type OrderHistory = { id: number; status: string; note: string | null; created_at: string };

export function loadOrder(where: { code?: string; id?: number }) {
  const db = getDb();
  const order = db.prepare(`SELECT * FROM orders WHERE ${where.code ? "code = ?" : "id = ?"}`).get(where.code ?? where.id ?? null) as Order | undefined;
  if (!order) return null;
  const items = db
    .prepare("SELECT oi.*, p.slug FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?")
    .all(order.id) as OrderItem[];
  const history = db.prepare("SELECT * FROM order_history WHERE order_id = ? ORDER BY created_at, id").all(order.id) as OrderHistory[];
  return { order, items, history };
}

export function StatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUS[status] ?? { label: status, tone: "bg-slate-100" };
  return <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", s.tone)}>{s.label}</span>;
}

export function OrderTimeline({ status, history }: { status: string; history: OrderHistory[] }) {
  const cancelled = status === "cancelled";
  const idx = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);
  const steps = cancelled ? ["pending", "cancelled"] : [...ORDER_FLOW];
  return (
    <ol className="grid gap-4" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => {
        const done = cancelled ? true : i <= idx;
        const h = [...history].reverse().find((x) => x.status === s);
        return (
          <li key={s} className="relative text-center">
            {i > 0 && <span className={cx("absolute top-4 right-1/2 -z-0 h-0.5 w-full", done ? (s === "cancelled" ? "bg-danger" : "bg-primary") : "bg-line")} />}
            <span
              className={cx(
                "relative z-10 mx-auto flex size-8 items-center justify-center rounded-full border-2 bg-white",
                done ? (s === "cancelled" ? "border-danger bg-danger text-white" : "border-primary bg-primary text-white") : "border-line text-subtle",
              )}
            >
              {s === "cancelled" ? <X className="size-4" /> : done ? <Check className="size-4" /> : i + 1}
            </span>
            <p className={cx("mt-2 text-xs font-semibold", done ? "text-ink" : "text-subtle")}>{ORDER_STATUS[s].label}</p>
            {h && <p className="text-[11px] text-subtle">{fmtDate(h.created_at, true)}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderDetail({ order, items, history, linkProducts = true }: { order: Order; items: OrderItem[]; history: OrderHistory[]; linkProducts?: boolean }) {
  return (
    <div className="space-y-5">
      <div className="card overflow-x-auto p-6">
        <div className="min-w-[520px]">
          <OrderTimeline status={order.status} history={history} />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="card divide-y divide-line">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-4 p-4">
              <ProductImage src={it.image} alt={it.name} className="size-16 rounded-xl bg-primary-tint" />
              <div className="flex-1">
                {linkProducts && it.slug ? (
                  <Link href={`/san-pham/${it.slug}`} className="font-medium hover:text-primary">
                    {it.name}
                  </Link>
                ) : (
                  <p className="font-medium">{it.name}</p>
                )}
                <p className="text-sm text-subtle">
                  {vnd(it.price)} × {it.qty}
                </p>
              </div>
              <p className="font-semibold">{vnd(it.price * it.qty)}</p>
            </div>
          ))}
          <dl className="space-y-1.5 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tạm tính</dt>
              <dd>{vnd(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Phí vận chuyển</dt>
              <dd>{order.shipping_fee ? vnd(order.shipping_fee) : "Miễn phí"}</dd>
            </div>
            <div className="flex justify-between text-base font-bold">
              <dt>Tổng cộng</dt>
              <dd className="text-primary">{vnd(order.total)}</dd>
            </div>
          </dl>
        </div>
        <div className="card space-y-4 p-5 text-sm">
          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Người nhận</p>
            <p className="mt-1 font-semibold">{order.full_name}</p>
            <p className="text-muted">{order.phone}</p>
            {order.email && <p className="text-muted">{order.email}</p>}
            <p className="mt-1 text-muted">{order.address}</p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Vận chuyển</p>
            <p className="mt-1">{SHIPPING_OPTIONS[order.shipping_method as keyof typeof SHIPPING_OPTIONS]?.label ?? order.shipping_method}</p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Thanh toán</p>
            <p className="mt-1">{PAYMENT_LABEL[order.payment_method]}</p>
            <p className={cx("mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold", order.payment_status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>
              {order.payment_status === "paid" ? "Đã thanh toán" : order.payment_status === "refunded" ? "Đã hoàn tiền" : "Chưa thanh toán"}
            </p>
          </div>
          {order.note && (
            <div>
              <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Ghi chú</p>
              <p className="mt-1 text-muted">{order.note}</p>
            </div>
          )}
          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Lịch sử xử lý</p>
            <ul className="mt-2 space-y-2">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-primary-soft pl-3">
                  <p className="font-medium">{ORDER_STATUS[h.status]?.label ?? h.status}</p>
                  <p className="text-xs text-subtle">
                    {fmtDate(h.created_at, true)}
                    {h.note ? ` · ${h.note}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

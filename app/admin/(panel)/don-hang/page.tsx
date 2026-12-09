import Link from "next/link";
import Form from "next/form";
import { Search } from "lucide-react";
import { getDb } from "@/lib/db";
import { ORDER_STATUS, fmtDate, vnd } from "@/lib/format";
import { StatusBadge } from "@/components/order-view";
import { EmptyState, Pagination, cx } from "@/components/ui";

export const metadata = { title: "Quản lý đơn hàng" };
const PER = 15;

type SP = { q?: string; status?: string; payment?: string; from?: string; to?: string; page?: string };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = getDb();
  const where: string[] = [];
  const args: string[] = [];
  if (sp.q) {
    where.push("(code LIKE ? OR full_name LIKE ? OR phone LIKE ? OR email LIKE ?)");
    args.push(...Array(4).fill(`%${sp.q.trim()}%`));
  }
  if (sp.payment === "cod" || sp.payment === "bank") {
    where.push("payment_method = ?");
    args.push(sp.payment);
  }
  if (sp.payment === "unpaid" || sp.payment === "paid") {
    where.push("payment_status = ?");
    args.push(sp.payment);
  }
  if (sp.from) {
    where.push("date(created_at, 'localtime') >= ?");
    args.push(sp.from);
  }
  if (sp.to) {
    where.push("date(created_at, 'localtime') <= ?");
    args.push(sp.to);
  }
  const baseWhere = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const counts = Object.fromEntries(
    (db.prepare(`SELECT status, COUNT(*) AS n FROM orders ${baseWhere} GROUP BY status`).all(...args) as { status: string; n: number }[]).map((r) => [r.status, r.n]),
  ) as Record<string, number>;
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const statusWhere = sp.status && ORDER_STATUS[sp.status] ? [...where, "status = ?"] : where;
  const statusArgs = sp.status && ORDER_STATUS[sp.status] ? [...args, sp.status] : args;
  const w = statusWhere.length ? `WHERE ${statusWhere.join(" AND ")}` : "";
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM orders ${w}`).get(...statusArgs) as { n: number }).n;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const rows = db
    .prepare(
      `SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS qty FROM orders o ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...statusArgs, PER, (page - 1) * PER) as {
    id: number;
    code: string;
    full_name: string;
    phone: string;
    total: number;
    status: string;
    payment_method: string;
    payment_status: string;
    created_at: string;
    qty: number;
  }[];
  const href = (extra: Partial<SP>) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: undefined, ...extra }).filter(([, v]) => v) as [string, string][]);
    return `/admin/don-hang?${u}`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Quản lý đơn hàng</h1>
        <p className="text-sm text-muted">{all} đơn hàng phù hợp bộ lọc</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={href({ status: undefined })} className={cx("chip", !sp.status && "border-primary bg-primary text-white")}>
          Tất cả <span className="opacity-70">{all}</span>
        </Link>
        {Object.entries(ORDER_STATUS).map(([k, s]) => (
          <Link key={k} href={href({ status: k })} className={cx("chip", sp.status === k && "border-primary bg-primary text-white")}>
            {s.label} <span className="opacity-70">{counts[k] ?? 0}</span>
          </Link>
        ))}
      </div>
      <Form action="/admin/don-hang" className="card flex flex-wrap items-end gap-3 p-4">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="q">Tìm kiếm</label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input id="q" name="q" defaultValue={sp.q} placeholder="Mã đơn, tên, SĐT, email…" className="input pl-9" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="payment">Thanh toán</label>
          <select id="payment" name="payment" defaultValue={sp.payment ?? ""} className="input">
            <option value="">Tất cả</option>
            <option value="cod">COD</option>
            <option value="bank">Chuyển khoản</option>
            <option value="unpaid">Chưa thanh toán</option>
            <option value="paid">Đã thanh toán</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="from">Từ ngày</label>
          <input id="from" name="from" type="date" defaultValue={sp.from} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="to">Đến ngày</label>
          <input id="to" name="to" type="date" defaultValue={sp.to} className="input" />
        </div>
        <button className="btn-primary">Lọc</button>
        <Link href="/admin/don-hang" className="btn-ghost">Xóa lọc</Link>
      </Form>
      {rows.length === 0 ? (
        <EmptyState title="Không có đơn hàng phù hợp" desc="Thử thay đổi trạng thái, khoảng ngày hoặc từ khóa tìm kiếm." action={<Link href="/admin/don-hang" className="btn-outline">Xóa bộ lọc</Link>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Ngày đặt</th>
                <th className="text-center">SL</th>
                <th>Thanh toán</th>
                <th>Trạng thái</th>
                <th className="text-right">Tổng tiền</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/don-hang/${o.id}`} className="font-semibold text-primary hover:underline">{o.code}</Link>
                  </td>
                  <td>
                    {o.full_name}
                    <p className="text-xs text-subtle">{o.phone}</p>
                  </td>
                  <td className="text-subtle">{fmtDate(o.created_at, true)}</td>
                  <td className="text-center">{o.qty}</td>
                  <td>
                    <span className="text-xs">{o.payment_method === "bank" ? "Chuyển khoản" : "COD"}</span>
                    <p className={cx("text-xs font-semibold", o.payment_status === "paid" ? "text-success" : o.payment_status === "refunded" ? "text-muted" : "text-amber-700")}>
                      {o.payment_status === "paid" ? "Đã thanh toán" : o.payment_status === "refunded" ? "Đã hoàn tiền" : "Chưa thanh toán"}
                    </p>
                  </td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="text-right font-semibold">{vnd(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={pages} makeHref={(p) => `${href({})}&page=${p}`} />
    </div>
  );
}

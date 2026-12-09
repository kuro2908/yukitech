import Link from "next/link";
import Form from "next/form";
import { Lock, Search, Unlock } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, vnd } from "@/lib/format";
import { setUserRoleAction, toggleUserLockAction } from "@/app/actions/admin";
import { ActionButton, SelectAction } from "@/components/admin/admin-ui";
import { EmptyState, Pagination, cx } from "@/components/ui";

export const metadata = { title: "Quản lý khách hàng" };
const PER = 15;

type SP = { q?: string; role?: string; status?: string; page?: string };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const me = await requireAdmin();
  const db = getDb();
  const where: string[] = [];
  const args: string[] = [];
  if (sp.q) {
    where.push("(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
    args.push(...Array(3).fill(`%${sp.q.trim()}%`));
  }
  if (sp.role === "admin" || sp.role === "customer") {
    where.push("u.role = ?");
    args.push(sp.role);
  }
  if (sp.status === "active" || sp.status === "locked") {
    where.push("u.status = ?");
    args.push(sp.status);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM users u ${w}`).get(...args) as { n: number }).n;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const rows = db
    .prepare(
      `SELECT u.*, COUNT(o.id) AS orders, COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END),0) AS spent, MAX(o.created_at) AS last_order
       FROM users u LEFT JOIN orders o ON o.user_id = u.id ${w} GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, PER, (page - 1) * PER) as {
    id: number;
    full_name: string;
    email: string;
    phone: string | null;
    role: string;
    status: string;
    created_at: string;
    orders: number;
    spent: number;
    last_order: string | null;
  }[];
  const stats = db.prepare("SELECT COUNT(*) AS all_, SUM(status='locked') AS locked, SUM(role='admin') AS admins FROM users").get() as { all_: number; locked: number; admins: number };
  const href = (p: number) => `/admin/nguoi-dung?${new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;
  const tier = (spent: number) => (spent >= 20_000_000 ? ["Kim cương", "bg-violet-100 text-violet-800"] : spent >= 8_000_000 ? ["Vàng", "bg-amber-100 text-amber-800"] : spent > 0 ? ["Bạc", "bg-slate-100 text-slate-700"] : ["Mới", "bg-primary-soft text-primary"]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Quản lý khách hàng</h1>
        <p className="text-sm text-muted">
          {stats.all_} tài khoản · {stats.admins} quản trị viên · {stats.locked} đang bị khóa
        </p>
      </div>
      <Form action="/admin/nguoi-dung" className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="q">Tìm kiếm</label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input id="q" name="q" defaultValue={sp.q} placeholder="Tên, email, số điện thoại…" className="input pl-9" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="role">Vai trò</label>
          <select id="role" name="role" defaultValue={sp.role ?? ""} className="input">
            <option value="">Tất cả</option>
            <option value="customer">Khách hàng</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Trạng thái</label>
          <select id="status" name="status" defaultValue={sp.status ?? ""} className="input">
            <option value="">Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>
        <button className="btn-primary">Lọc</button>
        <Link href="/admin/nguoi-dung" className="btn-ghost">Xóa lọc</Link>
      </Form>
      {rows.length === 0 ? (
        <EmptyState title="Không tìm thấy tài khoản" desc="Thử từ khóa khác hoặc bỏ bộ lọc." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[960px]">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Hạng</th>
                <th className="text-center">Đơn hàng</th>
                <th className="text-right">Chi tiêu</th>
                <th>Tham gia</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => {
                const [t, tone] = tier(u.spent);
                const self = u.id === me.id;
                return (
                  <tr key={u.id} className={cx(u.status === "locked" && "bg-rose-50/50")}>
                    <td>
                      <Link href={`/admin/nguoi-dung/${u.id}`} className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{u.full_name.split(" ").pop()?.[0]}</span>
                        <span>
                          <span className="font-semibold hover:text-primary">{u.full_name}</span>
                          <span className="block text-xs text-subtle">{u.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone)}>{t}</span>
                    </td>
                    <td className="text-center">{u.orders}</td>
                    <td className="text-right font-semibold">{vnd(u.spent)}</td>
                    <td className="text-subtle">{fmtDate(u.created_at)}</td>
                    <td>
                      <SelectAction
                        label="Vai trò"
                        value={u.role}
                        disabled={self}
                        onSelect={setUserRoleAction.bind(null, u.id) as (v: string) => Promise<{ ok: boolean; message: string }>}
                        options={[
                          { value: "customer", label: "Khách hàng" },
                          { value: "admin", label: "Quản trị viên" },
                        ]}
                      />
                    </td>
                    <td>
                      <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", u.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800")}>
                        {u.status === "active" ? "Hoạt động" : "Đã khóa"}
                      </span>
                    </td>
                    <td className="text-right">
                      {!self && (
                        <ActionButton
                          action={toggleUserLockAction.bind(null, u.id)}
                          confirm={u.status === "active" ? `Khóa tài khoản ${u.email}? Người dùng sẽ bị đăng xuất và không thể đăng nhập.` : `Kích hoạt lại tài khoản ${u.email}?`}
                          className={cx("btn-sm btn", u.status === "active" ? "border border-rose-200 text-danger hover:bg-rose-50" : "border border-emerald-200 text-success hover:bg-emerald-50")}
                        >
                          {u.status === "active" ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
                          {u.status === "active" ? "Khóa" : "Mở khóa"}
                        </ActionButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={pages} makeHref={href} />
    </div>
  );
}

import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { logoutAction } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/admin-ui";

export const metadata = { title: { default: "Quản trị", template: "%s | YUKITECH Admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const counts = getDb()
    .prepare("SELECT (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS orders, (SELECT COUNT(*) FROM reviews WHERE status = 'pending') AS reviews")
    .get() as { orders: number; reviews: number };
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 z-30 bg-navy text-white lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-6 py-5">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary font-display font-extrabold">Y</span>
            <span className="leading-none">
              <span className="block font-display text-lg font-bold">YUKITECH</span>
              <span className="text-[10px] tracking-[0.14em] text-slate-400 uppercase">Admin portal</span>
            </span>
          </Link>
        </div>
        <div className="pb-3 lg:pb-0">
          <AdminNav counts={counts} />
        </div>
        <div className="hidden px-6 py-6 lg:block">
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm text-slate-300 hover:bg-white/10">
            <ExternalLink className="size-4" /> Xem cửa hàng
          </Link>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-end gap-3 border-b border-line bg-white px-6 py-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{admin.full_name.split(" ").pop()?.[0]}</span>
          <div className="text-sm leading-tight">
            <p className="font-semibold">{admin.full_name}</p>
            <p className="text-xs text-subtle">Quản trị viên</p>
          </div>
          <form action={logoutAction}>
            <button className="btn-ghost btn-sm text-danger" title="Đăng xuất">
              <LogOut className="size-4" /> <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </form>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

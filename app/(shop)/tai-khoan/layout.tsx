import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { fmtDate } from "@/lib/format";
import { AccountNav } from "@/components/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="container-page grid gap-6 pt-8 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-4">
        <div className="card p-5">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-xl font-bold text-white">{user.full_name.split(" ").pop()?.[0]}</span>
          <p className="mt-3 font-display font-bold">{user.full_name}</p>
          <p className="text-xs text-subtle">{user.email}</p>
          <p className="mt-2 text-xs text-muted">Thành viên từ {fmtDate(user.created_at)}</p>
        </div>
        <div className="card p-2">
          <AccountNav />
          <form action={logoutAction} className="mt-1 border-t border-line pt-1">
            <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-rose-50">
              <LogOut className="size-4" /> Đăng xuất
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

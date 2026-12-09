import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Đăng nhập quản trị" };

export default async function AdminLogin() {
  const user = await getCurrentUser();
  if (user?.role === "admin") redirect("/admin");
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-primary/40 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold">Y</span>
          <span className="font-display text-2xl font-bold">YUKITECH Admin</span>
        </Link>
        <div className="relative">
          <h1 className="font-display text-4xl leading-tight font-bold text-white">Quản trị cửa hàng thiết bị ngoại vi.</h1>
          <p className="mt-4 max-w-md text-slate-300">Theo dõi doanh thu, xử lý đơn hàng, kiểm duyệt đánh giá và tinh chỉnh kịch bản tư vấn SmartChoice ở một nơi.</p>
        </div>
        <p className="relative text-sm text-slate-400">© {new Date().getFullYear()} YUKITECH</p>
      </div>
      <div className="flex items-center justify-center bg-surface p-6">
        <div className="card w-full max-w-md p-8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <ShieldCheck className="size-6" />
          </span>
          <h2 className="mt-4 text-2xl font-bold">Đăng nhập quản trị</h2>
          <p className="mt-1 mb-6 text-sm text-muted">Chỉ tài khoản có vai trò quản trị viên mới truy cập được.</p>
          {user && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Tài khoản {user.email} không có quyền quản trị.</p>}
          <LoginForm admin next="/admin" />
          <p className="mt-6 rounded-xl bg-primary-tint p-3 text-xs text-muted">
            Tài khoản demo: <strong>admin@yukitech.vn</strong> / <strong>Admin@123</strong>
          </p>
          <Link href="/" className="link mt-4 block text-center text-sm">← Về cửa hàng</Link>
        </div>
      </div>
    </div>
  );
}

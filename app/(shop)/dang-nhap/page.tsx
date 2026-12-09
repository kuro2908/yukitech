import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(next && next.startsWith("/") ? next : "/tai-khoan");
  return (
    <AuthShell title="Đăng nhập" desc="Chào mừng bạn quay lại YUKITECH.">
      <LoginForm next={next} />
      <p className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản?{" "}
        <Link href={`/dang-ky${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
          Đăng ký ngay
        </Link>
      </p>
      <div className="mt-6 rounded-xl bg-primary-tint p-4 text-xs text-muted">
        <p className="font-semibold text-ink">Tài khoản dùng thử</p>
        <p className="mt-1">Khách hàng: khach@yukitech.vn / Khach@123</p>
        <p>Quản trị viên: admin@yukitech.vn / Admin@123</p>
      </div>
    </AuthShell>
  );
}

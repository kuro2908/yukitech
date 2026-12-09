import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata = { title: "Đăng ký tài khoản" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/tai-khoan");
  return (
    <AuthShell title="Tạo tài khoản YUKITECH" desc="Chỉ cần email, mật khẩu và họ tên.">
      <RegisterForm next={next} />
      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link href={`/dang-nhap${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
          Đăng nhập
        </Link>
      </p>
    </AuthShell>
  );
}

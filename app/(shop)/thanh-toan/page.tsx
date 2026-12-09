import { redirect } from "next/navigation";
import Link from "next/link";
import { getCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { Breadcrumbs } from "@/components/ui";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata = { title: "Thanh toán" };

export default async function CheckoutPage() {
  const [cart, user] = await Promise.all([getCart(), getCurrentUser()]);
  if (!cart.lines.length) redirect("/gio-hang");
  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Giỏ hàng", href: "/gio-hang" }, { label: "Thanh toán" }]} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">Đặt hàng & thanh toán</h1>
        {!user && (
          <p className="text-sm text-muted">
            Đã có tài khoản?{" "}
            <Link href="/dang-nhap?next=/thanh-toan" className="link">
              Đăng nhập
            </Link>{" "}
            để điền nhanh thông tin và theo dõi đơn hàng.
          </p>
        )}
      </div>
      <CheckoutForm
        defaults={{ full_name: user?.full_name, phone: user?.phone ?? "", email: user?.email, address: user?.address?.split(",").slice(0, -1).join(",").trim() ?? "" }}
        lines={cart.lines.map((l) => ({ product_id: l.product_id, name: l.name, qty: l.qty, price: l.price, image: l.image }))}
        subtotal={cart.subtotal}
      />
    </div>
  );
}

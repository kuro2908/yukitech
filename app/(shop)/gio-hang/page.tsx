import Link from "next/link";
import { ArrowRight, ShieldCheck, ShoppingCart, Truck, AlertTriangle, Sparkles } from "lucide-react";
import { getCart } from "@/lib/cart";
import { featuredProducts } from "@/lib/catalog";
import { readCompareIds } from "@/lib/cart";
import { FREE_SHIP_THRESHOLD, vnd } from "@/lib/format";
import { Breadcrumbs, EmptyState, ProductImage, SectionHeading } from "@/components/ui";
import { CartLineControls } from "@/components/cart-line-controls";
import { ProductCard } from "@/components/product-card";

export const metadata = { title: "Giỏ hàng" };

export default async function CartPage() {
  const cart = await getCart();
  const compareIds = await readCompareIds();
  if (!cart.lines.length) {
    const suggestions = featuredProducts(4);
    return (
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Giỏ hàng" }]} />
        <EmptyState
          icon={<ShoppingCart className="size-8" />}
          title="Giỏ hàng của bạn đang trống"
          desc="Khám phá thiết bị được đánh giá cao, hoặc để SmartChoice gợi ý thiết bị phù hợp chỉ sau 4 câu hỏi."
          action={
            <>
              <Link href="/san-pham" className="btn-primary">
                Tiếp tục mua sắm
              </Link>
              <Link href="/tu-van" className="btn-outline">
                <Sparkles className="size-4" /> Nhờ SmartChoice tư vấn
              </Link>
            </>
          }
        />
        <section className="mt-12">
          <SectionHeading eyebrow="Gợi ý cho bạn" title="Thiết bị bán chạy nhất tuần này" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {suggestions.map((p) => (
              <ProductCard key={p.id} p={p} inCompare={compareIds.includes(p.id)} />
            ))}
          </div>
        </section>
      </div>
    );
  }
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - cart.subtotal);
  const problems = cart.lines.filter((l) => !l.is_visible || l.stock < l.qty);
  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Giỏ hàng" }]} />
      <h1 className="mb-6 text-3xl font-bold">
        Giỏ hàng <span className="text-lg font-medium text-subtle">({cart.count} sản phẩm)</span>
      </h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {problems.length > 0 && (
            <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="size-5 shrink-0" />
              Một số sản phẩm đã thay đổi tồn kho. Vui lòng cập nhật số lượng trước khi thanh toán.
            </div>
          )}
          <div className="card divide-y divide-line">
            {cart.lines.map((l) => (
              <div key={l.product_id} className="flex gap-4 p-4">
                <Link href={`/san-pham/${l.slug}`} className="shrink-0">
                  <ProductImage src={l.image} alt={l.name} className="size-24 rounded-xl bg-primary-tint" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-subtle">
                      {l.brand_name} · {l.category_name}
                    </p>
                    <Link href={`/san-pham/${l.slug}`} className="font-display font-semibold hover:text-primary">
                      {l.name}
                    </Link>
                    <p className="mt-1 text-sm">
                      <span className="font-semibold">{vnd(l.price)}</span>
                      {l.compare_price && l.compare_price > l.price && <span className="ml-2 text-xs text-subtle line-through">{vnd(l.compare_price)}</span>}
                    </p>
                    {!l.is_visible ? (
                      <p className="mt-1 text-xs font-semibold text-danger">Sản phẩm đã ngừng kinh doanh</p>
                    ) : l.stock < l.qty ? (
                      <p className="mt-1 text-xs font-semibold text-danger">Chỉ còn {l.stock} sản phẩm</p>
                    ) : null}
                  </div>
                  <CartLineControls productId={l.product_id} qty={l.qty} stock={l.stock} />
                  <p className="w-32 text-right font-display font-bold sm:w-28">{vnd(l.price * l.qty)}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href="/san-pham" className="link text-sm">
            ← Tiếp tục mua sắm
          </Link>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="font-display text-lg font-bold">Tóm tắt đơn hàng</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Tạm tính</dt>
                <dd className="font-semibold">{vnd(cart.subtotal)}</dd>
              </div>
              {cart.savings > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Bạn đã tiết kiệm</dt>
                  <dd className="font-semibold text-success">-{vnd(cart.savings)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Phí vận chuyển</dt>
                <dd>{remaining === 0 ? <span className="font-semibold text-success">Miễn phí</span> : "Tính ở bước thanh toán"}</dd>
              </div>
            </dl>
            <div className="mt-4 rounded-xl bg-primary-tint p-3 text-xs">
              <p className="flex items-center gap-1.5 font-medium">
                <Truck className="size-4 text-primary" />
                {remaining > 0 ? (
                  <>
                    Mua thêm <strong>{vnd(remaining)}</strong> để được miễn phí giao hàng tiêu chuẩn
                  </>
                ) : (
                  "Đơn hàng được miễn phí giao hàng tiêu chuẩn"
                )}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (cart.subtotal / FREE_SHIP_THRESHOLD) * 100)}%` }} />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="font-semibold">Tổng cộng</span>
              <span className="font-display text-2xl font-bold text-primary">{vnd(cart.subtotal)}</span>
            </div>
            <Link
              href="/thanh-toan"
              aria-disabled={problems.length > 0}
              className={`btn-primary mt-4 w-full py-3 ${problems.length ? "pointer-events-none opacity-50" : ""}`}
            >
              Tiến hành đặt hàng <ArrowRight className="size-4" />
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-subtle">
              <ShieldCheck className="size-3.5" /> Thanh toán an toàn · COD hoặc chuyển khoản VietQR
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

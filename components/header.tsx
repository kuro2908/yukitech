import Link from "next/link";
import { Suspense } from "react";
import {
  BadgeCheck,
  ChevronDown,
  GitCompareArrows,
  LayoutGrid,
  Menu,
  Phone,
  ShoppingBag,
  Sparkles,
  Truck,
  UserRound,
  LogOut,
  ShieldCheck,
  Package,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCart, readCompareIds } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";
import { vnd } from "@/lib/format";
import { logoutAction } from "@/app/actions/auth";
import { SearchBox } from "./search-box";
import { NavLinks } from "./nav-links";
import { CategoryIcon } from "./ui";

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="YUKITECH – Trang chủ">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-white">Y</span>
      <span className="leading-none">
        <span className={`block font-display text-2xl font-bold tracking-tight ${light ? "text-white" : "text-primary"}`}>YUKITECH</span>
        <span className={`mt-1 block text-[10px] tracking-[0.12em] uppercase ${light ? "text-white/70" : "text-muted"}`}>Smart Gear. Clear Choice.</span>
      </span>
    </Link>
  );
}

export async function Header() {
  const [user, cart, compareIds, categories] = await Promise.all([getCurrentUser(), getCart(), readCompareIds(), Promise.resolve(getCategories())]);
  const links = [
    { href: "/", label: "Trang chủ" },
    { href: "/san-pham", label: "Tất cả sản phẩm" },
    ...categories.map((c) => ({ href: `/danh-muc/${c.slug}`, label: c.name })),
    { href: "/so-sanh", label: "Công cụ so sánh" },
    { href: "/tu-van", label: "SmartChoice AI" },
  ];
  return (
    <header className="sticky top-0 z-40 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-md">
      <div className="hidden bg-primary-tint md:block">
        <div className="container-page flex h-9 items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1">
              <Phone className="size-3.5" /> Hotline: <strong className="font-semibold text-ink">1900 8899</strong>
            </span>
            <span className="flex items-center gap-1">
              <Truck className="size-3.5" /> Giao hàng nhanh 2H
            </span>
            <span className="flex items-center gap-1">
              <BadgeCheck className="size-3.5" /> Bảo hành chính hãng 24 tháng
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/tu-van" className="flex items-center gap-1 font-medium text-primary">
              <Sparkles className="size-3.5" /> YUKITECH SmartChoice
            </Link>
            <span className="text-outline">|</span>
            <Link href="/tra-cuu-don-hang" className="hover:text-primary">
              Tra cứu đơn hàng
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page flex h-[76px] items-center gap-4 md:gap-6">
        <details className="relative lg:hidden">
          <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-primary-tint" aria-label="Mở menu">
            <Menu className="size-6" />
          </summary>
          <div className="absolute top-12 left-0 z-50 w-64 rounded-2xl border border-line bg-white p-2 shadow-pop">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-primary-tint">
                {l.label}
              </Link>
            ))}
            <Link href="/tra-cuu-don-hang" className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-primary-tint">
              Tra cứu đơn hàng
            </Link>
          </div>
        </details>
        <Logo />
        <div className="hidden max-w-[640px] flex-1 md:block">
          <Suspense>
            <SearchBox />
          </Suspense>
        </div>
        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <Link href="/so-sanh" className="relative hidden rounded-lg p-2 text-muted hover:bg-primary-tint hover:text-primary sm:block" aria-label="So sánh sản phẩm">
            <GitCompareArrows className="size-6" />
            {compareIds.length > 0 && (
              <span className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                {compareIds.length}
              </span>
            )}
          </Link>
          <Link href="/tu-van" className="btn-soft hidden xl:inline-flex">
            <Sparkles className="size-4" /> Tư vấn SmartChoice
          </Link>
          {user ? (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg p-2 hover:bg-primary-tint">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                  {user.full_name.split(" ").pop()?.[0]}
                </span>
                <span className="hidden leading-tight lg:block">
                  <span className="block text-xs text-muted">Xin chào</span>
                  <span className="block max-w-[120px] truncate font-display text-sm font-semibold">{user.full_name.split(" ").slice(-2).join(" ")}</span>
                </span>
                <ChevronDown className="hidden size-4 text-muted lg:block" />
              </summary>
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-pop">
                {user.role === "admin" && (
                  <Link href="/admin" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-tint">
                    <ShieldCheck className="size-4" /> Trang quản trị
                  </Link>
                )}
                <Link href="/tai-khoan" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-primary-tint">
                  <UserRound className="size-4" /> Tài khoản của tôi
                </Link>
                <Link href="/tai-khoan/don-hang" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-primary-tint">
                  <Package className="size-4" /> Đơn hàng
                </Link>
                <form action={logoutAction}>
                  <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-rose-50">
                    <LogOut className="size-4" /> Đăng xuất
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <Link href="/dang-nhap" className="flex items-center gap-2 rounded-lg p-2 hover:bg-primary-tint">
              <UserRound className="size-6 text-muted" />
              <span className="hidden leading-tight lg:block">
                <span className="block text-xs text-muted">Tài khoản</span>
                <span className="block font-display text-sm font-semibold">Đăng nhập</span>
              </span>
            </Link>
          )}
          <Link href="/gio-hang" className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-white hover:bg-primary-hover">
            <span className="relative">
              <ShoppingBag className="size-5" />
              {cart.count > 0 && (
                <span className="absolute -top-2 -right-2.5 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold">{cart.count}</span>
              )}
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-[11px] opacity-80">Giỏ hàng</span>
              <span className="block font-display text-sm font-semibold">{vnd(cart.subtotal)}</span>
            </span>
          </Link>
        </div>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <Suspense>
          <SearchBox />
        </Suspense>
      </div>

      <div className="hidden border-t border-line bg-white lg:block">
        <div className="container-page flex items-center gap-2">
          <details className="group relative">
            <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-2 font-display text-sm font-semibold text-primary">
              <LayoutGrid className="size-5" /> Danh mục thiết bị <ChevronDown className="size-4 transition group-open:rotate-180" />
            </summary>
            <div className="absolute top-12 left-0 z-50 w-72 rounded-2xl border border-line bg-white p-2 shadow-pop">
              {categories.map((c) => (
                <Link key={c.id} href={`/danh-muc/${c.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-primary-tint">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <CategoryIcon icon={c.icon} className="size-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{c.name}</span>
                    <span className="block text-xs text-subtle">{c.product_count} sản phẩm</span>
                  </span>
                </Link>
              ))}
            </div>
          </details>
          <NavLinks links={links} />
        </div>
      </div>
    </header>
  );
}

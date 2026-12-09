"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Star } from "lucide-react";
import { cx } from "./ui";

const LINKS = [
  { href: "/tai-khoan", label: "Tổng quan & hồ sơ", icon: LayoutDashboard },
  { href: "/tai-khoan/don-hang", label: "Đơn hàng của tôi", icon: Package },
  { href: "/tai-khoan/danh-gia", label: "Đánh giá & tư vấn đã lưu", icon: Star },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.map((l) => {
        const active = l.href === "/tai-khoan" ? path === l.href : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={cx("flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap", active ? "bg-primary text-white" : "text-muted hover:bg-primary-tint")}>
            <l.icon className="size-4" /> {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

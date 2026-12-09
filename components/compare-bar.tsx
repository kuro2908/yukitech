"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { clearCompareAction, toggleCompareAction } from "@/app/actions/shop";
import { useToast } from "./toast";

type Item = { id: number; name: string; image: string | null; category_name: string };

/** Thanh so sánh nổi – luôn hiển thị khi có sản phẩm được chọn (F12). */
export function CompareBar({ items, max }: { items: Item[]; max: number }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!items.length || path.startsWith("/so-sanh")) return null;
  const slots = Array.from({ length: max }, (_, i) => items[i]);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3">
      <div className="mx-auto max-w-5xl rounded-2xl border border-line bg-white/95 shadow-pop backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <button onClick={() => setCollapsed((c) => !c)} className="flex items-center gap-2 font-display text-sm font-semibold">
            <GitCompareArrows className="size-4 text-primary" />
            So sánh {items[0].category_name.toLowerCase()} · {items.length}/{max} sản phẩm
            {collapsed ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
          <div className="flex items-center gap-2">
            <button disabled={pending} onClick={() => start(() => clearCompareAction())} className="btn-ghost btn-sm">
              Xóa tất cả
            </button>
            <Link
              href="/so-sanh"
              aria-disabled={items.length < 2}
              className={`btn-primary btn-sm ${items.length < 2 ? "pointer-events-none opacity-50" : ""}`}
            >
              So sánh ngay
            </Link>
          </div>
        </div>
        {!collapsed && (
          <div className="grid grid-cols-2 gap-2 border-t border-line p-3 sm:grid-cols-4">
            {slots.map((it, i) =>
              it ? (
                <div key={it.id} className="relative flex items-center gap-2 rounded-xl border border-line p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.image ?? ""} alt="" className="size-10 rounded-lg bg-primary-tint object-cover" />
                  <span className="line-clamp-2 pr-5 text-xs font-medium">{it.name}</span>
                  <button
                    aria-label={`Bỏ ${it.name}`}
                    className="absolute top-1 right-1 rounded-full p-0.5 text-subtle hover:bg-rose-50 hover:text-danger"
                    onClick={() => start(async () => toast(await toggleCompareAction(it.id)))}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  key={`empty-${i}`}
                  href={`/san-pham`}
                  className="flex items-center justify-center gap-1 rounded-xl border border-dashed border-outline p-2 text-xs text-subtle hover:border-primary hover:text-primary"
                >
                  <Plus className="size-3.5" /> Thêm sản phẩm
                </Link>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}

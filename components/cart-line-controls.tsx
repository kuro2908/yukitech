"use client";

import { useTransition } from "react";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { updateCartQtyAction } from "@/app/actions/shop";
import { useToast } from "./toast";

export function CartLineControls({ productId, qty, stock }: { productId: number; qty: number; stock: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = (n: number) =>
    start(async () => {
      const r = await updateCartQtyAction(productId, n);
      if (!r.ok || n === 0) toast(r);
    });
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center rounded-full border border-outline bg-white">
        <button className="p-2 text-muted hover:text-primary disabled:opacity-40" disabled={pending || qty <= 1} onClick={() => set(qty - 1)} aria-label="Giảm">
          <Minus className="size-3.5" />
        </button>
        <span className="w-8 text-center text-sm font-semibold">{pending ? <Loader2 className="mx-auto size-3.5 animate-spin" /> : qty}</span>
        <button className="p-2 text-muted hover:text-primary disabled:opacity-40" disabled={pending || qty >= stock} onClick={() => set(qty + 1)} aria-label="Tăng">
          <Plus className="size-3.5" />
        </button>
      </div>
      <button className="flex items-center gap-1 text-xs text-subtle hover:text-danger" disabled={pending} onClick={() => set(0)}>
        <Trash2 className="size-3.5" /> Xóa
      </button>
    </div>
  );
}

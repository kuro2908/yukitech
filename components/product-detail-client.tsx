"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AddToCartButton, BuyNowButton, CompareToggle } from "./shop-buttons";
import { cx } from "./ui";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="card relative aspect-[4/3] overflow-hidden bg-primary-tint">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[active]} alt={alt} className="size-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.map((src, i) => (
            <button
              key={src + i}
              onClick={() => setActive(i)}
              className={cx("aspect-square overflow-hidden rounded-xl border-2 bg-primary-tint", i === active ? "border-primary" : "border-transparent")}
              aria-label={`Xem ảnh ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PurchaseBox({ productId, stock, inCompare }: { productId: number; stock: number; inCompare: boolean }) {
  const [qty, setQty] = useState(1);
  const out = stock <= 0;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-full border border-outline bg-white">
        <button className="p-2.5 text-muted hover:text-primary disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Giảm số lượng">
          <Minus className="size-4" />
        </button>
        <span className="w-8 text-center font-semibold" aria-live="polite">
          {qty}
        </span>
        <button
          className="p-2.5 text-muted hover:text-primary disabled:opacity-40"
          onClick={() => setQty((q) => Math.min(stock, q + 1))}
          disabled={qty >= stock}
          aria-label="Tăng số lượng"
        >
          <Plus className="size-4" />
        </button>
      </div>
      <AddToCartButton productId={productId} qty={qty} disabled={out} className="flex-1 py-3" />
      <BuyNowButton productId={productId} qty={qty} disabled={out} className="flex-1 py-3" />
      <CompareToggle productId={productId} active={inCompare} className="py-3!" />
    </div>
  );
}

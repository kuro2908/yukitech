import Link from "next/link";
import type { ProductCard as P } from "@/lib/catalog";
import { Price, ProductImage, Stars } from "./ui";
import { AddToCartButton, CompareToggle } from "./shop-buttons";

export function ProductCard({ p, inCompare }: { p: P; inCompare: boolean }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-pop">
      <Link href={`/san-pham/${p.slug}`} className="relative block aspect-square overflow-hidden bg-primary-tint">
        <ProductImage src={p.image} alt={p.name} className="size-full transition duration-300 group-hover:scale-105" />
        {p.badge && <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">{p.badge}</span>}
        {p.stock === 0 && <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1.5 text-center text-xs font-semibold text-white">Tạm hết hàng</span>}
        {p.stock > 0 && p.stock <= 5 && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Còn {p.stock}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold tracking-wide text-subtle uppercase">
          {p.brand_name} · {p.category_name}
        </p>
        <Link href={`/san-pham/${p.slug}`} className="mt-1 line-clamp-2 min-h-[2.5rem] font-display text-[15px] leading-5 font-semibold hover:text-primary">
          {p.name}
        </Link>
        <div className="mt-2 flex flex-wrap gap-1">
          {p.chips.map((c) => (
            <span key={c} className="rounded-md bg-primary-tint px-1.5 py-0.5 text-[11px] text-muted">
              {c}
            </span>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-subtle">
          {p.review_count > 0 ? (
            <>
              <Stars value={p.rating ?? 0} size={12} />
              <span className="font-semibold text-ink">{p.rating?.toFixed(1)}</span>
              <span>({p.review_count})</span>
            </>
          ) : (
            <span>Chưa có đánh giá</span>
          )}
          <span className="ml-auto">Đã bán {p.sold_count}</span>
        </div>
        <div className="mt-3">
          <Price price={p.price} compare={p.compare_price} size="sm" />
        </div>
        <div className="mt-auto flex gap-2 pt-4">
          <AddToCartButton productId={p.id} disabled={p.stock === 0} compact className="flex-1" label="Thêm giỏ" />
          <CompareToggle productId={p.id} active={inCompare} withLabel={false} className="px-3!" />
        </div>
      </div>
    </article>
  );
}

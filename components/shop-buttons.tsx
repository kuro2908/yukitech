"use client";

import { useTransition } from "react";
import { GitCompareArrows, Loader2, ShoppingCart, Check, ThumbsUp } from "lucide-react";
import { addToCartAction, buyNowAction, toggleCompareAction, voteHelpfulAction } from "@/app/actions/shop";
import { useToast } from "./toast";
import { cx } from "./ui";

export function AddToCartButton({
  productId,
  qty = 1,
  disabled,
  className,
  label = "Thêm vào giỏ",
  compact,
}: {
  productId: number;
  qty?: number;
  disabled?: boolean;
  className?: string;
  label?: string;
  compact?: boolean;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={disabled || pending}
      className={cx("btn-primary", compact && "btn-sm", className)}
      onClick={() => start(async () => toast(await addToCartAction(productId, qty)))}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <ShoppingCart className="size-4" />}
      {disabled ? "Hết hàng" : label}
    </button>
  );
}

export function BuyNowButton({ productId, qty = 1, disabled, className }: { productId: number; qty?: number; disabled?: boolean; className?: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={disabled || pending}
      className={cx("btn bg-accent text-white hover:bg-orange-600", className)}
      onClick={() =>
        start(async () => {
          const res = await buyNowAction(productId, qty);
          if (res) toast(res);
        })
      }
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      Mua ngay
    </button>
  );
}

export function CompareToggle({ productId, active, className, withLabel = true }: { productId: number; active: boolean; className?: string; withLabel?: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={active}
      title={active ? "Bỏ khỏi so sánh" : "Thêm vào so sánh"}
      className={cx(
        "btn btn-sm border",
        active ? "border-primary bg-primary-soft text-primary" : "border-outline bg-white text-muted hover:border-primary hover:text-primary",
        className,
      )}
      onClick={() => start(async () => toast(await toggleCompareAction(productId)))}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : active ? <Check className="size-3.5" /> : <GitCompareArrows className="size-3.5" />}
      {withLabel && (active ? "Đang so sánh" : "So sánh")}
    </button>
  );
}

export function HelpfulButton({ reviewId, count }: { reviewId: number; count: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-primary hover:text-primary"
      onClick={() => start(async () => toast(await voteHelpfulAction(reviewId)))}
    >
      <ThumbsUp className="size-3.5" /> Hữu ích ({count})
    </button>
  );
}

import Link from "next/link";
import { Star, Headphones, Keyboard, Monitor, Mouse, Package, type LucideIcon } from "lucide-react";
import { discountPercent, vnd } from "@/lib/format";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  mouse: Mouse,
  keyboard: Keyboard,
  headphones: Headphones,
  monitor: Monitor,
  box: Package,
};

export function CategoryIcon({ icon, className }: { icon: string | null; className?: string }) {
  const I = CATEGORY_ICONS[icon ?? "box"] ?? Package;
  return <I className={className} aria-hidden />;
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-0.5", className)} aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          width={size}
          height={size}
          className={i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function Price({ price, compare, size = "md" }: { price: number; compare?: number | null; size?: "sm" | "md" | "lg" | "xl" }) {
  const off = discountPercent(price, compare);
  const sizes = { sm: "text-base", md: "text-lg", lg: "text-2xl", xl: "text-4xl" };
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={cx("font-display font-bold text-ink", sizes[size])}>{vnd(price)}</span>
      {off > 0 && (
        <>
          <span className="text-sm text-subtle line-through">{vnd(compare)}</span>
          <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-xs font-bold text-danger">-{off}%</span>
        </>
      )}
    </div>
  );
}

export function Badge({ children, tone = "bg-primary-soft text-primary", className }: { children: React.ReactNode; tone?: string; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tone, className)}>{children}</span>;
}

export function SectionHeading({
  eyebrow,
  title,
  desc,
  action,
  center,
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  action?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={cx("mb-6 flex gap-4", center ? "flex-col items-center text-center" : "flex-wrap items-end justify-between")}>
      <div className={cx(center && "max-w-2xl")}>
        {eyebrow && <span className="eyebrow mb-2">{eyebrow}</span>}
        <h2 className="text-2xl font-bold text-ink md:text-[28px]">{title}</h2>
        {desc && <p className="mt-1.5 text-sm text-muted">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>›</span>}
          {it.href ? (
            <Link href={it.href} className="hover:text-primary">
              {it.label}
            </Link>
          ) : (
            <span className="font-medium text-ink">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function EmptyState({ icon, title, desc, action }: { icon?: React.ReactNode; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {icon && <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary-tint text-primary">{icon}</div>}
      <h3 className="text-lg font-bold">{title}</h3>
      {desc && <p className="mt-1.5 max-w-md text-sm text-muted">{desc}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs font-medium text-danger">{msg}</p>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "warning" | "error"; children: React.ReactNode }) {
  const tones = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
  };
  return <div className={cx("rounded-xl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src || "/images/products/mouse-white.svg"} alt={alt} className={cx("object-cover", className)} loading="lazy" />;
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Phân trang">
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <Link
          key={p}
          href={makeHref(p)}
          className={cx(
            "flex size-10 items-center justify-center rounded-full text-sm font-semibold",
            p === page ? "bg-primary text-white" : "bg-white text-muted hover:bg-primary-tint",
          )}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </Link>
      ))}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import {
  BarChart3,
  ClipboardList,
  Loader2,
  MessageSquareText,
  Package,
  SlidersHorizontal,
  Sparkles,
  Tags,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import type { ActionResult } from "@/app/actions/shop";
import { useToast } from "../toast";
import { FieldError, Notice, cx } from "../ui";

/* ------------------------------ Sidebar ------------------------------ */

const NAV: { href: string; label: string; icon: LucideIcon; badge?: "orders" | "reviews" }[] = [
  { href: "/admin", label: "Tổng quan", icon: BarChart3 },
  { href: "/admin/san-pham", label: "Sản phẩm", icon: Package },
  { href: "/admin/danh-muc", label: "Danh mục & hãng", icon: Tags },
  { href: "/admin/thong-so", label: "Cấu hình thông số", icon: SlidersHorizontal },
  { href: "/admin/don-hang", label: "Đơn hàng", icon: ClipboardList, badge: "orders" },
  { href: "/admin/nguoi-dung", label: "Khách hàng", icon: Users },
  { href: "/admin/danh-gia", label: "Kiểm duyệt đánh giá", icon: MessageSquareText, badge: "reviews" },
  { href: "/admin/tu-van", label: "Nội dung tư vấn", icon: Sparkles },
];

export function AdminNav({ counts }: { counts: { orders: number; reviews: number } }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 lg:flex-col lg:overflow-visible">
      {NAV.map((n) => {
        const active = n.href === "/admin" ? path === n.href : path.startsWith(n.href);
        const badge = n.badge ? counts[n.badge] : 0;
        return (
          <Link
            key={n.href}
            href={n.href}
            className={cx(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition",
              active ? "bg-primary text-white shadow-lg shadow-primary/30" : "text-slate-300 hover:bg-white/10 hover:text-white",
            )}
          >
            <n.icon className="size-[18px]" />
            <span className="flex-1">{n.label}</span>
            {badge > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------ Nút gọi action đơn giản ------------------------------ */

export function ActionButton({
  action,
  confirm: confirmText,
  className,
  children,
  title,
}: {
  action: () => Promise<ActionResult>;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={pending}
      className={cx("inline-flex items-center gap-1.5 disabled:opacity-50", className)}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => toast(await action()));
      }}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

/* ------------------------------ Modal (dialog gốc) ------------------------------ */

export function Modal({
  trigger,
  triggerClassName,
  title,
  children,
  wide,
}: {
  trigger: React.ReactNode;
  triggerClassName?: string;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        className={cx("m-auto w-[calc(100%-2rem)] rounded-2xl p-0 shadow-pop backdrop:bg-ink/50 backdrop:backdrop-blur-sm", wide ? "max-w-3xl" : "max-w-xl")}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button type="button" onClick={() => ref.current?.close()} className="rounded-lg p-1 text-subtle hover:bg-primary-tint" aria-label="Đóng">
            <X className="size-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-6">{children}</div>
      </dialog>
    </>
  );
}

/* ------------------------------ Form sinh từ cấu hình ------------------------------ */

export type Field = {
  name: string;
  label?: string;
  type?: "text" | "textarea" | "number" | "select" | "checkbox" | "hidden" | "email";
  value?: string | number | boolean | null;
  options?: { value: string | number; label: string }[];
  placeholder?: string;
  required?: boolean;
  span?: 1 | 2 | 3;
  help?: string;
  rows?: number;
};

export function AdminForm({
  action,
  fields,
  submitLabel = "Lưu",
  reset,
  cols = 2,
  inline,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  fields: Field[];
  submitLabel?: string;
  reset?: boolean;
  cols?: 1 | 2 | 3;
  inline?: boolean;
}) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();
  const toast = useToast();
  const e = state.errors ?? {};

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const fd = new FormData(form);
        start(async () => {
          const res = await action(state, fd);
          setState(res);
          if (!res.ok) return;
          if (res.message) toast({ ok: true, message: res.message });
          if (reset) form.reset();
          form.closest("dialog")?.close();
        });
      }}
      className={inline ? "flex flex-wrap items-end gap-3" : "space-y-4"}
    >
      {!state.ok && state.message && !inline && <Notice tone="error">{state.message}</Notice>}
      <div className={inline ? "contents" : cx("grid gap-4", cols === 2 && "md:grid-cols-2", cols === 3 && "md:grid-cols-3")}>
        {fields.map((f) => {
          if (f.type === "hidden") return <input key={f.name} type="hidden" name={f.name} value={String(f.value ?? "")} />;
          const id = `${uid}-${f.name}`;
          const err = e[f.name];
          const span = f.span && f.span > 1 ? (f.span === 2 ? "md:col-span-2" : "md:col-span-3") : "";
          if (f.type === "checkbox")
            return (
              <label key={f.name} className={cx("flex items-center gap-2 text-sm font-medium", span, inline ? "pb-2.5" : "")}>
                <input type="checkbox" name={f.name} defaultChecked={!!f.value} className="size-4 accent-primary" /> {f.label}
              </label>
            );
          return (
            <div key={f.name} className={cx(span, inline && "min-w-40 flex-1")}>
              {f.label && (
                <label className="label" htmlFor={id}>
                  {f.label} {f.required && <span className="text-danger">*</span>}
                </label>
              )}
              {f.type === "textarea" ? (
                <textarea id={id} name={f.name} rows={f.rows ?? 3} defaultValue={String(f.value ?? "")} placeholder={f.placeholder} className={cx("input", err && "input-error")} />
              ) : f.type === "select" ? (
                <select id={id} name={f.name} defaultValue={String(f.value ?? "")} className={cx("input", err && "input-error")}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  name={f.name}
                  type={f.type === "number" ? "number" : f.type === "email" ? "email" : "text"}
                  defaultValue={f.value == null ? "" : String(f.value)}
                  placeholder={f.placeholder}
                  className={cx("input", err && "input-error")}
                />
              )}
              {f.help && !err && <p className="mt-1 text-xs text-subtle">{f.help}</p>}
              <FieldError msg={err} />
            </div>
          );
        })}
      </div>
      {inline && !state.ok && state.message && <p className="w-full text-sm text-danger">{state.message}</p>}
      <div className={inline ? "" : "flex justify-end"}>
        <button disabled={pending} className="btn-primary">
          {pending && <Loader2 className="size-4 animate-spin" />} {submitLabel}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------ Tồn kho & vai trò ------------------------------ */

export function StockEditor({ stock, save }: { stock: number; save: (n: number) => Promise<ActionResult> }) {
  const [val, setVal] = useState(String(stock));
  const [pending, start] = useTransition();
  const toast = useToast();
  const dirty = val !== String(stock);
  return (
    <span className="inline-flex items-center gap-1">
      <input
        value={val}
        onChange={(e) => setVal(e.target.value.replace(/\D/g, ""))}
        inputMode="numeric"
        aria-label="Tồn kho"
        className={cx("w-16 rounded-lg border px-2 py-1 text-center text-sm", stock <= 5 ? "border-amber-300 bg-amber-50 font-semibold text-amber-800" : "border-line")}
      />
      {dirty && (
        <button
          disabled={pending}
          onClick={() => start(async () => toast(await save(Number(val))))}
          className="rounded-lg bg-primary px-2 py-1 text-xs font-semibold text-white"
        >
          {pending ? "…" : "Lưu"}
        </button>
      )}
    </span>
  );
}

export function SelectAction({
  value,
  options,
  onSelect,
  disabled,
  label,
}: {
  value: string;
  options: { value: string; label: string }[];
  onSelect: (v: string) => Promise<ActionResult>;
  disabled?: boolean;
  label: string;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <select
      aria-label={label}
      disabled={disabled || pending}
      defaultValue={value}
      onChange={(e) => {
        const v = e.target.value;
        start(async () => toast(await onSelect(v)));
      }}
      className="rounded-lg border border-line bg-white px-2 py-1 text-sm disabled:opacity-60"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

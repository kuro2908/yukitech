"use client";

import { useActionState, useState } from "react";
import { Banknote, Loader2, QrCode, ShieldCheck, Truck, Zap } from "lucide-react";
import { placeOrderAction } from "@/app/actions/shop";
import type { FormState } from "@/app/actions/auth";
import { FREE_SHIP_THRESHOLD, SHIPPING_OPTIONS, vnd } from "@/lib/format";
import { FieldError, Notice, cx } from "./ui";

export const PROVINCES = [
  "Hà Nội", "TP. Hồ Chí Minh", "Hải Phòng", "Đà Nẵng", "Cần Thơ", "Huế", "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên", "Đồng Nai",
  "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa", "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình", "Phú Thọ", "Quảng Ngãi",
  "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh", "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
];

type Defaults = { full_name?: string; phone?: string; email?: string; address?: string };
type Line = { product_id: number; name: string; qty: number; price: number; image: string | null };

export function CheckoutForm({ defaults, lines, subtotal }: { defaults: Defaults; lines: Line[]; subtotal: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(placeOrderAction, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const [shipping, setShipping] = useState<keyof typeof SHIPPING_OPTIONS>((v.shipping as keyof typeof SHIPPING_OPTIONS) || "standard");
  const [payment, setPayment] = useState(v.payment || "cod");
  const fee = shipping === "standard" && subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_OPTIONS[shipping].fee;
  const val = (k: keyof Defaults) => v[k] ?? defaults[k] ?? "";

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_380px]" noValidate>
      <div className="space-y-6">
        {state.message && <Notice tone="error">{state.message}</Notice>}
        {e.cart && <Notice tone="warning">{e.cart}</Notice>}

        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm text-white">1</span> Thông tin giao hàng
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor="full_name">
                Họ tên người nhận <span className="text-danger">*</span>
              </label>
              <input id="full_name" name="full_name" defaultValue={val("full_name")} className={cx("input", e.full_name && "input-error")} autoComplete="name" />
              <FieldError msg={e.full_name} />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Số điện thoại <span className="text-danger">*</span>
              </label>
              <input id="phone" name="phone" inputMode="tel" defaultValue={val("phone")} placeholder="0912 345 678" className={cx("input", e.phone && "input-error")} autoComplete="tel" />
              <FieldError msg={e.phone} />
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="email">
                Email nhận hóa đơn
              </label>
              <input id="email" name="email" type="email" defaultValue={val("email")} className={cx("input", e.email && "input-error")} autoComplete="email" />
              <FieldError msg={e.email} />
            </div>
            <div>
              <label className="label" htmlFor="province">
                Tỉnh / Thành phố <span className="text-danger">*</span>
              </label>
              <select id="province" name="province" defaultValue={v.province ?? ""} className={cx("input", e.province && "input-error")}>
                <option value="">— Chọn tỉnh/thành —</option>
                {PROVINCES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <FieldError msg={e.province} />
            </div>
            <div>
              <label className="label" htmlFor="address">
                Địa chỉ chi tiết <span className="text-danger">*</span>
              </label>
              <input id="address" name="address" defaultValue={val("address")} placeholder="Số nhà, đường, phường/xã" className={cx("input", e.address && "input-error")} autoComplete="street-address" />
              <FieldError msg={e.address} />
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="note">
                Ghi chú cho đơn hàng
              </label>
              <textarea id="note" name="note" rows={2} defaultValue={v.note ?? ""} placeholder="VD: Giao giờ hành chính, gọi trước khi giao" className="input" />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm text-white">2</span> Phương thức vận chuyển
          </h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {(Object.keys(SHIPPING_OPTIONS) as (keyof typeof SHIPPING_OPTIONS)[]).map((k) => {
              const o = SHIPPING_OPTIONS[k];
              const f = k === "standard" && subtotal >= FREE_SHIP_THRESHOLD ? 0 : o.fee;
              return (
                <label key={k} className={cx("flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4", shipping === k ? "border-primary bg-primary-tint" : "border-line")}>
                  <input type="radio" name="shipping" value={k} checked={shipping === k} onChange={() => setShipping(k)} className="accent-primary" />
                  {k === "express" ? <Zap className="size-5 text-accent" /> : <Truck className="size-5 text-primary" />}
                  <span className="flex-1 text-sm font-medium">{o.label}</span>
                  <span className="text-sm font-semibold">{f === 0 ? "Miễn phí" : vnd(f)}</span>
                </label>
              );
            })}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm text-white">3</span> Phương thức thanh toán
          </h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {[
              { k: "cod", icon: Banknote, t: "Thanh toán khi nhận hàng (COD)", d: "Kiểm tra hàng trước khi thanh toán." },
              { k: "bank", icon: QrCode, t: "Chuyển khoản / VietQR", d: "Quét mã QR sau khi đặt hàng, xác nhận trong 5 phút." },
            ].map((o) => (
              <label key={o.k} className={cx("flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4", payment === o.k ? "border-primary bg-primary-tint" : "border-line")}>
                <input type="radio" name="payment" value={o.k} checked={payment === o.k} onChange={() => setPayment(o.k)} className="mt-1 accent-primary" />
                <o.icon className="mt-0.5 size-5 text-primary" />
                <span>
                  <span className="block text-sm font-semibold">{o.t}</span>
                  <span className="block text-xs text-muted">{o.d}</span>
                </span>
              </label>
            ))}
          </div>
          <FieldError msg={e.payment} />
        </section>
      </div>

      <aside>
        <div className="card sticky top-[176px] p-5">
          <h2 className="font-display text-lg font-bold">Đơn hàng ({lines.reduce((s, l) => s + l.qty, 0)} sản phẩm)</h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {lines.map((l) => (
              <li key={l.product_id} className="flex gap-3">
                <span className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.image ?? ""} alt="" className="size-14 rounded-lg bg-primary-tint object-cover" />
                  <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">{l.qty}</span>
                </span>
                <span className="line-clamp-2 flex-1 text-sm">{l.name}</span>
                <span className="text-sm font-semibold">{vnd(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tạm tính</dt>
              <dd>{vnd(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Phí vận chuyển</dt>
              <dd>{fee === 0 ? <span className="text-success">Miễn phí</span> : vnd(fee)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold">Tổng thanh toán</dt>
              <dd className="font-display text-2xl font-bold text-primary">{vnd(subtotal + fee)}</dd>
            </div>
          </dl>
          <button disabled={pending} className="btn-primary mt-5 w-full py-3">
            {pending && <Loader2 className="size-4 animate-spin" />} Đặt hàng
          </button>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-subtle">
            <ShieldCheck className="size-3.5 shrink-0" /> Bằng việc đặt hàng, bạn đồng ý với điều khoản mua bán và chính sách bảo mật của YUKITECH.
          </p>
        </div>
      </aside>
    </form>
  );
}

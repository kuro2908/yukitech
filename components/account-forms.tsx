"use client";

import { useActionState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { changePasswordAction, updateProfileAction, type FormState } from "@/app/actions/auth";
import { cancelMyOrderAction } from "@/app/actions/shop";
import { FieldError, Notice, cx } from "./ui";
import { useToast } from "./toast";

export function ProfileForm({ user }: { user: { full_name: string; phone: string | null; address: string | null; email: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, {});
  const e = state.errors ?? {};
  const v = state.values;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="full_name">
            Họ và tên <span className="text-danger">*</span>
          </label>
          <input id="full_name" name="full_name" defaultValue={v?.full_name ?? user.full_name} className={cx("input", e.full_name && "input-error")} />
          <FieldError msg={e.full_name} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email đăng nhập
          </label>
          <input id="email" value={user.email} disabled className="input bg-primary-tint text-muted" />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            Số điện thoại
          </label>
          <input id="phone" name="phone" defaultValue={v?.phone ?? user.phone ?? ""} placeholder="0912345678" className={cx("input", e.phone && "input-error")} />
          <FieldError msg={e.phone} />
        </div>
        <div>
          <label className="label" htmlFor="address">
            Địa chỉ nhận hàng mặc định
          </label>
          <input id="address" name="address" defaultValue={v?.address ?? user.address ?? ""} placeholder="Số nhà, đường, phường/xã, tỉnh/thành" className={cx("input", e.address && "input-error")} />
          <FieldError msg={e.address} />
        </div>
      </div>
      <button disabled={pending} className="btn-primary">
        {pending && <Loader2 className="size-4 animate-spin" />} Lưu thay đổi
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["current", "Mật khẩu hiện tại", "current-password"],
          ["password", "Mật khẩu mới", "new-password"],
          ["confirm", "Nhập lại mật khẩu mới", "new-password"],
        ].map(([n, l, ac]) => (
          <div key={n}>
            <label className="label" htmlFor={`pw-${n}`}>
              {l}
            </label>
            <input id={`pw-${n}`} name={n} type="password" autoComplete={ac} className={cx("input", e[n] && "input-error")} />
            <FieldError msg={e[n]} />
          </div>
        ))}
      </div>
      <button disabled={pending} className="btn-outline">
        {pending && <Loader2 className="size-4 animate-spin" />} Đổi mật khẩu
      </button>
    </form>
  );
}

export function CancelOrderButton({ orderId }: { orderId: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      disabled={pending}
      className="btn btn-sm border border-rose-200 text-danger hover:bg-rose-50"
      onClick={() => {
        if (confirm("Bạn chắc chắn muốn hủy đơn hàng này?")) start(async () => toast(await cancelMyOrderAction(orderId)));
      }}
    >
      {pending && <Loader2 className="size-3.5 animate-spin" />} Hủy đơn hàng
    </button>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction, registerAction, type FormState } from "@/app/actions/auth";
import { FieldError, Notice, cx } from "./ui";

function PasswordInput({ name, id, error, autoComplete, placeholder }: { name: string; id: string; error?: string; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} className={cx("input pr-11", error && "input-error")} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-3 -translate-y-1/2 text-subtle hover:text-primary" aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ next, admin }: { next?: string; admin?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {admin && <input type="hidden" name="admin" value="1" />}
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} placeholder="ban@email.com" className="input" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">
            Mật khẩu
          </label>
          {!admin && <span className="mb-1.5 text-xs text-subtle">Quên mật khẩu? Gọi 1900 8899</span>}
        </div>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
      </div>
      <button disabled={pending} className="btn-primary w-full py-3">
        {pending && <Loader2 className="size-4 animate-spin" />} {admin ? "Đăng nhập quản trị" : "Đăng nhập"}
      </button>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="full_name">
          Họ và tên <span className="text-danger">*</span>
        </label>
        <input id="full_name" name="full_name" autoComplete="name" defaultValue={state.values?.full_name} className={cx("input", e.full_name && "input-error")} />
        <FieldError msg={e.full_name} />
      </div>
      <div>
        <label className="label" htmlFor="r-email">
          Email <span className="text-danger">*</span>
        </label>
        <input id="r-email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} className={cx("input", e.email && "input-error")} />
        <FieldError msg={e.email} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="r-password">
            Mật khẩu <span className="text-danger">*</span>
          </label>
          <PasswordInput id="r-password" name="password" autoComplete="new-password" error={e.password} placeholder="≥ 8 ký tự, có chữ và số" />
          <FieldError msg={e.password} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">
            Nhập lại mật khẩu <span className="text-danger">*</span>
          </label>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" error={e.confirm} />
          <FieldError msg={e.confirm} />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="agree" className="mt-1 accent-primary" />
        <span>
          Tôi đồng ý với <Link href="/ho-tro#dieu-khoan" className="link">điều khoản sử dụng</Link> và chính sách bảo mật của YUKITECH.
        </span>
      </label>
      <FieldError msg={e.agree} />
      <button disabled={pending} className="btn-primary w-full py-3">
        {pending && <Loader2 className="size-4 animate-spin" />} Tạo tài khoản
      </button>
    </form>
  );
}

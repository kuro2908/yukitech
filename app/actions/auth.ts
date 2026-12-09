"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession, requireUser } from "@/lib/auth";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(0|\+84)\d{9,10}$/;

function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const s = typeof next === "string" ? next : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const full_name = String(fd.get("full_name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const errors: Record<string, string> = {};
  if (full_name.length < 2) errors.full_name = "Vui lòng nhập họ tên (tối thiểu 2 ký tự).";
  if (!EMAIL_RE.test(email)) errors.email = "Email chưa đúng định dạng.";
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = "Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số.";
  if (password !== confirm) errors.confirm = "Mật khẩu xác nhận không khớp.";
  if (!fd.get("agree")) errors.agree = "Bạn cần đồng ý với điều khoản sử dụng.";
  const db = getDb();
  if (!errors.email && db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) errors.email = "Email này đã được đăng ký.";
  if (Object.keys(errors).length) return { errors, values: { full_name, email } };

  const id = Number(
    db.prepare("INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)").run(email, hashPassword(password), full_name).lastInsertRowid,
  );
  await createSession(id);
  redirect(safeNext(fd.get("next"), "/tai-khoan?welcome=1"));
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const adminOnly = fd.get("admin") === "1";
  if (!email || !password) return { message: "Vui lòng nhập email và mật khẩu.", values: { email } };
  const user = getDb().prepare("SELECT id, password_hash, role, status FROM users WHERE email = ?").get(email) as
    | { id: number; password_hash: string; role: string; status: string }
    | undefined;
  if (!user || !verifyPassword(password, user.password_hash)) return { message: "Email hoặc mật khẩu không đúng.", values: { email } };
  if (user.status === "locked") return { message: "Tài khoản đã bị khóa. Vui lòng liên hệ hotline 1900 8899.", values: { email } };
  if (adminOnly && user.role !== "admin") return { message: "Tài khoản không có quyền quản trị.", values: { email } };
  await createSession(user.id);
  redirect(safeNext(fd.get("next"), user.role === "admin" && adminOnly ? "/admin" : "/"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function updateProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const full_name = String(fd.get("full_name") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim().replace(/\s/g, "");
  const address = String(fd.get("address") ?? "").trim();
  const errors: Record<string, string> = {};
  if (full_name.length < 2) errors.full_name = "Họ tên tối thiểu 2 ký tự.";
  if (phone && !PHONE_RE.test(phone)) errors.phone = "Số điện thoại chưa đúng định dạng (VD: 0912345678).";
  if (address && address.length < 8) errors.address = "Địa chỉ quá ngắn, vui lòng ghi rõ số nhà, phường/xã, tỉnh/thành.";
  if (Object.keys(errors).length) return { errors, values: { full_name, phone, address } };
  getDb().prepare("UPDATE users SET full_name = ?, phone = ?, address = ? WHERE id = ?").run(full_name, phone || null, address || null, user.id);
  revalidatePath("/tai-khoan");
  return { ok: true, message: "Đã lưu thông tin cá nhân." };
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(fd.get("current") ?? "");
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const row = getDb().prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as { password_hash: string };
  const errors: Record<string, string> = {};
  if (!verifyPassword(current, row.password_hash)) errors.current = "Mật khẩu hiện tại không đúng.";
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = "Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số.";
  if (password !== confirm) errors.confirm = "Mật khẩu xác nhận không khớp.";
  if (Object.keys(errors).length) return { errors };
  getDb().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), user.id);
  return { ok: true, message: "Đã đổi mật khẩu." };
}

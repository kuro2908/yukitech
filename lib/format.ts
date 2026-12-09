export function vnd(n: number | null | undefined): string {
  if (n == null) return "";
  return new Intl.NumberFormat("vi-VN").format(Math.round(n)) + "₫";
}

export function shortVnd(n: number): string {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace(".0", "") + " tỷ";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(".0", "") + "tr";
  if (n >= 1000) return Math.round(n / 1000) + "k";
  return String(n);
}

/** SQLite lưu datetime theo UTC dạng "YYYY-MM-DD HH:MM:SS". */
export function parseDbDate(s: string): Date {
  return new Date(s.replace(" ", "T") + "Z");
}

export function fmtDate(s: string, withTime = false): string {
  const d = parseDbDate(s);
  return d.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function discountPercent(price: number, compare?: number | null) {
  if (!compare || compare <= price) return 0;
  return Math.round(((compare - price) / compare) * 100);
}

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Chờ xác nhận", tone: "bg-amber-100 text-amber-800" },
  confirmed: { label: "Đã xác nhận", tone: "bg-sky-100 text-sky-800" },
  packing: { label: "Đang đóng gói", tone: "bg-indigo-100 text-indigo-800" },
  shipping: { label: "Đang vận chuyển", tone: "bg-blue-100 text-blue-800" },
  delivered: { label: "Đã giao", tone: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Đã hủy", tone: "bg-rose-100 text-rose-800" },
};

export const ORDER_FLOW = ["pending", "confirmed", "packing", "shipping", "delivered"] as const;

export const PAYMENT_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng (COD)",
  bank: "Chuyển khoản ngân hàng / VietQR",
};

export const SHIPPING_OPTIONS = {
  standard: { label: "Giao tiêu chuẩn (2–3 ngày)", fee: 30000 },
  express: { label: "Giao nhanh 2H (nội thành HN, HCM)", fee: 50000 },
} as const;

export const FREE_SHIP_THRESHOLD = 2_000_000;

export function shippingFee(method: string, subtotal: number) {
  const opt = SHIPPING_OPTIONS[method as keyof typeof SHIPPING_OPTIONS] ?? SHIPPING_OPTIONS.standard;
  if (method === "standard" && subtotal >= FREE_SHIP_THRESHOLD) return 0;
  return opt.fee;
}

export const REVIEW_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Chờ duyệt", tone: "bg-amber-100 text-amber-800" },
  approved: { label: "Đã duyệt", tone: "bg-emerald-100 text-emerald-800" },
  hidden: { label: "Đã ẩn", tone: "bg-slate-200 text-slate-700" },
};

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function lines(s: string | null | undefined): string[] {
  return (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
}

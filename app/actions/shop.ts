"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getDb, tx } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { COMPARE_MAX, ensureCartId, getCartLines, readCartId, readCompareIds, writeCompareIds } from "@/lib/cart";
import { shippingFee, SHIPPING_OPTIONS } from "@/lib/format";
import { imageFiles, saveImage, validateImage } from "@/lib/uploads";
import type { FormState } from "./auth";

export type ActionResult = { ok: boolean; message: string };

/* ----------------------------- Giỏ hàng (F22) ----------------------------- */

export async function addToCartAction(productId: number, qty = 1): Promise<ActionResult> {
  const db = getDb();
  const p = db.prepare("SELECT name, stock, is_visible FROM products WHERE id = ?").get(productId) as
    | { name: string; stock: number; is_visible: number }
    | undefined;
  if (!p || !p.is_visible) return { ok: false, message: "Sản phẩm không còn kinh doanh." };
  if (p.stock <= 0) return { ok: false, message: "Sản phẩm tạm hết hàng." };
  const cartId = await ensureCartId();
  const cur = db.prepare("SELECT qty FROM cart_items WHERE cart_id = ? AND product_id = ?").get(cartId, productId) as { qty: number } | undefined;
  const next = Math.min(p.stock, (cur?.qty ?? 0) + Math.max(1, Math.floor(qty)));
  db.prepare(
    "INSERT INTO cart_items (cart_id, product_id, qty) VALUES (?, ?, ?) ON CONFLICT(cart_id, product_id) DO UPDATE SET qty = excluded.qty",
  ).run(cartId, productId, next);
  revalidatePath("/", "layout");
  if (cur && cur.qty >= p.stock) return { ok: false, message: `Chỉ còn ${p.stock} sản phẩm trong kho.` };
  return { ok: true, message: `Đã thêm “${p.name}” vào giỏ hàng.` };
}

export async function buyNowAction(productId: number, qty = 1) {
  const res = await addToCartAction(productId, qty);
  if (res.ok || res.message.startsWith("Chỉ còn")) redirect("/gio-hang");
  return res;
}

export async function updateCartQtyAction(productId: number, qty: number): Promise<ActionResult> {
  const cartId = await readCartId();
  if (!cartId) return { ok: false, message: "Giỏ hàng trống." };
  const db = getDb();
  if (qty <= 0) {
    db.prepare("DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?").run(cartId, productId);
    revalidatePath("/", "layout");
    return { ok: true, message: "Đã xóa sản phẩm khỏi giỏ." };
  }
  const p = db.prepare("SELECT stock FROM products WHERE id = ?").get(productId) as { stock: number } | undefined;
  const capped = Math.min(qty, p?.stock ?? 0);
  if (capped <= 0) return { ok: false, message: "Sản phẩm đã hết hàng." };
  db.prepare("UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?").run(capped, cartId, productId);
  revalidatePath("/", "layout");
  return capped < qty ? { ok: false, message: `Chỉ còn ${capped} sản phẩm trong kho.` } : { ok: true, message: "Đã cập nhật số lượng." };
}

export async function clearCartAction() {
  const cartId = await readCartId();
  if (cartId) getDb().prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
  revalidatePath("/", "layout");
}

/* ----------------------------- So sánh (F12) ------------------------------ */

export async function toggleCompareAction(productId: number): Promise<ActionResult & { ids: number[] }> {
  const ids = await readCompareIds();
  if (ids.includes(productId)) {
    const next = ids.filter((x) => x !== productId);
    await writeCompareIds(next);
    revalidatePath("/", "layout");
    return { ok: true, message: "Đã bỏ khỏi danh sách so sánh.", ids: next };
  }
  const db = getDb();
  const p = db.prepare("SELECT category_id, name FROM products WHERE id = ?").get(productId) as { category_id: number; name: string } | undefined;
  if (!p) return { ok: false, message: "Không tìm thấy sản phẩm.", ids };
  if (ids.length) {
    const first = db.prepare("SELECT p.category_id, c.name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?").get(ids[0]) as
      | { category_id: number; name: string }
      | undefined;
    if (first && first.category_id !== p.category_id)
      return { ok: false, message: `Chỉ so sánh được các sản phẩm cùng loại. Danh sách hiện tại là ${first.name.toLowerCase()} — hãy xóa bớt trước khi thêm loại khác.`, ids };
  }
  if (ids.length >= COMPARE_MAX) return { ok: false, message: `Chỉ so sánh tối đa ${COMPARE_MAX} sản phẩm. Hãy bỏ bớt một sản phẩm để thêm mới.`, ids };
  const next = [...ids, productId];
  await writeCompareIds(next);
  revalidatePath("/", "layout");
  return { ok: true, message: next.length === 1 ? "Đã thêm vào so sánh. Chọn thêm 1–3 sản phẩm cùng loại." : `Đã thêm vào so sánh (${next.length}/${COMPARE_MAX}).`, ids: next };
}

export async function replaceCompareAction(oldId: number, newId: number): Promise<ActionResult> {
  const ids = await readCompareIds();
  if (ids.includes(newId)) return { ok: false, message: "Sản phẩm đã có trong bảng so sánh." };
  const db = getDb();
  const cats = db.prepare(`SELECT id, category_id FROM products WHERE id IN (?, ?)`).all(oldId, newId) as { id: number; category_id: number }[];
  if (cats.length !== 2 || cats[0].category_id !== cats[1].category_id) return { ok: false, message: "Chỉ thay thế bằng sản phẩm cùng loại." };
  await writeCompareIds(ids.map((x) => (x === oldId ? newId : x)));
  revalidatePath("/", "layout");
  return { ok: true, message: "Đã thay thế sản phẩm." };
}

/** Đồng bộ danh sách so sánh từ liên kết chia sẻ (?ids=1,2,3). */
export async function setCompareAction(ids: number[]): Promise<ActionResult> {
  const unique = [...new Set(ids.filter((x) => Number.isInteger(x) && x > 0))].slice(0, COMPARE_MAX);
  if (!unique.length) return { ok: false, message: "Danh sách so sánh trống." };
  const rows = getDb()
    .prepare(`SELECT id, category_id FROM products WHERE is_visible = 1 AND id IN (${unique.map(() => "?").join(",")})`)
    .all(...unique) as { id: number; category_id: number }[];
  const cat = rows.find((r) => r.id === unique[0])?.category_id;
  const valid = unique.filter((id) => rows.find((r) => r.id === id && r.category_id === cat));
  await writeCompareIds(valid);
  revalidatePath("/", "layout");
  return { ok: valid.length === unique.length, message: valid.length === unique.length ? "Đã tải bảng so sánh." : "Một số sản phẩm khác loại đã bị bỏ qua." };
}

export async function clearCompareAction() {
  await writeCompareIds([]);
  revalidatePath("/", "layout");
}

/* ---------------------------- Đặt hàng (F23) ------------------------------ */

const PHONE_RE = /^(0|\+84)\d{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function orderCode() {
  return "YK" + Date.now().toString().slice(-6) + randomBytes(1).toString("hex").toUpperCase();
}

export async function placeOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const cartId = await readCartId();
  const lines = getCartLines(cartId);
  const v = {
    full_name: String(fd.get("full_name") ?? "").trim(),
    phone: String(fd.get("phone") ?? "").trim().replace(/\s/g, ""),
    email: String(fd.get("email") ?? "").trim().toLowerCase(),
    province: String(fd.get("province") ?? "").trim(),
    address: String(fd.get("address") ?? "").trim(),
    note: String(fd.get("note") ?? "").trim(),
    shipping: String(fd.get("shipping") ?? "standard"),
    payment: String(fd.get("payment") ?? ""),
  };
  const errors: Record<string, string> = {};
  if (v.full_name.length < 2) errors.full_name = "Vui lòng nhập họ tên người nhận.";
  if (!PHONE_RE.test(v.phone)) errors.phone = "Số điện thoại chưa đúng định dạng (VD: 0912345678).";
  if (v.email && !EMAIL_RE.test(v.email)) errors.email = "Email chưa đúng định dạng.";
  if (!v.province) errors.province = "Vui lòng chọn tỉnh/thành phố.";
  if (v.address.length < 8) errors.address = "Vui lòng ghi rõ số nhà, đường, phường/xã.";
  if (!(v.shipping in SHIPPING_OPTIONS)) errors.shipping = "Phương thức giao hàng không hợp lệ.";
  if (v.payment !== "cod" && v.payment !== "bank") errors.payment = "Vui lòng chọn phương thức thanh toán.";
  if (!lines.length) return { message: "Giỏ hàng đang trống.", values: v };
  for (const l of lines) {
    if (!l.is_visible) errors.cart = `“${l.name}” đã ngừng kinh doanh, vui lòng xóa khỏi giỏ.`;
    else if (l.stock < l.qty) errors.cart = `“${l.name}” chỉ còn ${l.stock} sản phẩm, vui lòng cập nhật số lượng.`;
  }
  if (Object.keys(errors).length) return { errors, values: v, message: "Vui lòng kiểm tra lại các trường được đánh dấu." };

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const fee = shippingFee(v.shipping, subtotal);
  const code = orderCode();
  const address = `${v.address}, ${v.province}`;
  try {
    tx((db) => {
      const oid = Number(
        db
          .prepare(
            `INSERT INTO orders (code, user_id, full_name, phone, email, address, note, shipping_method, shipping_fee, payment_method, subtotal, total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(code, user?.id ?? null, v.full_name, v.phone, v.email || null, address, v.note || null, v.shipping, fee, v.payment, subtotal, subtotal + fee)
          .lastInsertRowid,
      );
      const insItem = db.prepare("INSERT INTO order_items (order_id, product_id, name, image, price, qty) VALUES (?, ?, ?, ?, ?, ?)");
      const dec = db.prepare("UPDATE products SET stock = stock - ?, sold_count = sold_count + ? WHERE id = ? AND stock >= ?");
      for (const l of lines) {
        insItem.run(oid, l.product_id, l.name, l.image, l.price, l.qty);
        if (dec.run(l.qty, l.qty, l.product_id, l.qty).changes === 0) throw new Error(`“${l.name}” vừa hết hàng.`);
      }
      db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, 'pending', ?)").run(
        oid,
        v.payment === "bank" ? "Chờ khách chuyển khoản" : "Đơn hàng mới, thanh toán khi nhận hàng",
      );
      db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
      if (user && (!user.phone || !user.address))
        db.prepare("UPDATE users SET phone = COALESCE(phone, ?), address = COALESCE(address, ?) WHERE id = ?").run(v.phone, address, user.id);
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Không thể đặt hàng, vui lòng thử lại.", values: v };
  }
  // Cho phép khách vãng lai xem lại đơn vừa đặt.
  (await cookies()).set("yk_last_order", code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  revalidatePath("/", "layout");
  redirect(`/dat-hang/thanh-cong/${code}`);
}

export async function cancelMyOrderAction(orderId: number): Promise<ActionResult> {
  const user = await requireUser();
  return tx((db) => {
    const o = db.prepare("SELECT id, status FROM orders WHERE id = ? AND user_id = ?").get(orderId, user.id) as { id: number; status: string } | undefined;
    if (!o) return { ok: false, message: "Không tìm thấy đơn hàng." };
    if (!["pending", "confirmed"].includes(o.status)) return { ok: false, message: "Đơn đã được đóng gói, không thể hủy. Vui lòng liên hệ hotline." };
    db.prepare("UPDATE orders SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(o.id);
    db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, 'cancelled', 'Khách hàng hủy đơn')").run(o.id);
    const items = db.prepare("SELECT product_id, qty FROM order_items WHERE order_id = ?").all(o.id) as { product_id: number; qty: number }[];
    for (const it of items) db.prepare("UPDATE products SET stock = stock + ?, sold_count = MAX(0, sold_count - ?) WHERE id = ?").run(it.qty, it.qty, it.product_id);
    revalidatePath("/tai-khoan", "layout");
    return { ok: true, message: "Đã hủy đơn hàng." };
  });
}

/* ----------------------------- Đánh giá (F20) ----------------------------- */

export async function submitReviewAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Vui lòng đăng nhập để gửi đánh giá." };
  const productId = Number(fd.get("product_id"));
  const v = {
    rating: String(fd.get("rating") ?? ""),
    title: String(fd.get("title") ?? "").trim(),
    content: String(fd.get("content") ?? "").trim(),
    pros: String(fd.get("pros") ?? "").trim(),
    cons: String(fd.get("cons") ?? "").trim(),
    usage_time: String(fd.get("usage_time") ?? "").trim(),
  };
  const rating = Number(v.rating);
  const files = imageFiles(fd, "images");
  const errors: Record<string, string> = {};
  if (!(rating >= 1 && rating <= 5)) errors.rating = "Vui lòng chấm điểm từ 1 đến 5 sao.";
  if (v.content.length < 20) errors.content = "Nhận xét tối thiểu 20 ký tự để hữu ích cho người mua khác.";
  if (v.content.length > 2000) errors.content = "Nhận xét tối đa 2000 ký tự.";
  if (files.length > 4) errors.images = "Tối đa 4 ảnh.";
  for (const f of files) {
    const err = validateImage(f);
    if (err) errors.images = err;
  }
  const db = getDb();
  const product = db.prepare("SELECT id, slug FROM products WHERE id = ?").get(productId) as { id: number; slug: string } | undefined;
  if (!product) return { message: "Sản phẩm không tồn tại." };
  const pending = db.prepare("SELECT 1 FROM reviews WHERE product_id = ? AND user_id = ? AND status = 'pending'").get(productId, user.id);
  if (pending) return { message: "Bạn đã có một đánh giá đang chờ duyệt cho sản phẩm này.", values: v };
  if (Object.keys(errors).length) return { errors, values: v, message: "Vui lòng kiểm tra lại thông tin đánh giá." };

  const urls: string[] = [];
  for (const f of files) urls.push(await saveImage(f));
  tx((d) => {
    const rid = Number(
      d
        .prepare("INSERT INTO reviews (product_id, user_id, rating, title, content, pros, cons, usage_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(productId, user.id, rating, v.title || null, v.content, v.pros || null, v.cons || null, v.usage_time || null).lastInsertRowid,
    );
    for (const u of urls) d.prepare("INSERT INTO review_images (review_id, url) VALUES (?, ?)").run(rid, u);
  });
  revalidatePath(`/san-pham/${product.slug}`);
  redirect(`/san-pham/${product.slug}/danh-gia/thanh-cong`);
}

export async function voteHelpfulAction(reviewId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  const jar = await cookies();
  let voter = user ? `u${user.id}` : jar.get("yk_voter")?.value;
  if (!voter) {
    voter = "g" + randomBytes(8).toString("hex");
    jar.set("yk_voter", voter, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  const db = getDb();
  const res = db.prepare("INSERT OR IGNORE INTO review_votes (review_id, voter) VALUES (?, ?)").run(reviewId, voter);
  if (res.changes === 0) return { ok: false, message: "Bạn đã đánh dấu hữu ích cho đánh giá này." };
  db.prepare("UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?").run(reviewId);
  revalidatePath("/san-pham", "layout");
  return { ok: true, message: "Cảm ơn phản hồi của bạn!" };
}

/* ----------------------------- Tư vấn (F16) ------------------------------- */

export async function saveAdvisorResultAction(query: string, summary: string, topProductId: number | null): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Đăng nhập để lưu kết quả tư vấn." };
  getDb().prepare("INSERT INTO advisor_results (user_id, query, summary, top_product_id) VALUES (?, ?, ?, ?)").run(user.id, query, summary, topProductId);
  revalidatePath("/tai-khoan", "layout");
  return { ok: true, message: "Đã lưu kết quả vào tài khoản của bạn." };
}

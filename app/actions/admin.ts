"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ORDER_FLOW, slugify } from "@/lib/format";
import { imageFiles, saveImage, validateImage } from "@/lib/uploads";
import type { FormState } from "./auth";
import type { ActionResult } from "./shop";

function refresh() {
  revalidatePath("/", "layout");
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const int = (fd: FormData, k: string) => {
  const raw = str(fd, k).replace(/[.,\s]/g, "");
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

/* ------------------------------ Sản phẩm (F07, F08) ------------------------------ */

export async function saveProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  const id = Number(fd.get("id")) || null;
  const v = {
    name: str(fd, "name"),
    slug: slugify(str(fd, "slug") || str(fd, "name")),
    category_id: Number(fd.get("category_id")),
    brand_id: Number(fd.get("brand_id")),
    model: str(fd, "model"),
    short_desc: str(fd, "short_desc"),
    description: str(fd, "description"),
    price: int(fd, "price"),
    compare_price: int(fd, "compare_price"),
    stock: int(fd, "stock"),
    badge: str(fd, "badge"),
    pros: str(fd, "pros"),
    cons: str(fd, "cons"),
    tags: str(fd, "tags"),
    warranty_months: int(fd, "warranty_months") ?? 24,
    is_visible: fd.get("is_visible") ? 1 : 0,
    is_featured: fd.get("is_featured") ? 1 : 0,
    image_url: str(fd, "image_url"),
  };
  const errors: Record<string, string> = {};
  if (v.name.length < 3) errors.name = "Tên sản phẩm tối thiểu 3 ký tự.";
  if (!v.slug) errors.slug = "Slug không hợp lệ.";
  else if (db.prepare("SELECT 1 FROM products WHERE slug = ? AND id != ?").get(v.slug, id ?? 0)) errors.slug = "Slug đã tồn tại.";
  if (!db.prepare("SELECT 1 FROM categories WHERE id = ?").get(v.category_id)) errors.category_id = "Vui lòng chọn danh mục.";
  if (!db.prepare("SELECT 1 FROM brands WHERE id = ?").get(v.brand_id)) errors.brand_id = "Vui lòng chọn thương hiệu.";
  if (v.price == null || Number.isNaN(v.price) || v.price <= 0) errors.price = "Giá bán phải lớn hơn 0.";
  if (v.compare_price != null && (Number.isNaN(v.compare_price) || (v.price && v.compare_price <= v.price)))
    errors.compare_price = "Giá gốc phải lớn hơn giá bán (hoặc để trống).";
  if (v.stock == null || Number.isNaN(v.stock) || v.stock < 0) errors.stock = "Tồn kho phải là số ≥ 0.";

  // Thông số kỹ thuật động theo danh mục (F08)
  const defs = db.prepare("SELECT id, label, data_type FROM spec_definitions WHERE category_id = ?").all(v.category_id) as {
    id: number;
    label: string;
    data_type: string;
  }[];
  const specValues: { id: number; value: string }[] = [];
  for (const d of defs) {
    const val = str(fd, `spec_${d.id}`);
    if (!val) continue;
    if (d.data_type === "number" && !Number.isFinite(Number(val.replace(",", ".")))) errors[`spec_${d.id}`] = `“${d.label}” phải là số.`;
    specValues.push({ id: d.id, value: d.data_type === "number" ? String(Number(val.replace(",", "."))) : val });
  }

  const files = imageFiles(fd, "images");
  for (const f of files) {
    const e = validateImage(f);
    if (e) errors.images = e;
  }
  const values = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x ?? "")]));
  if (Object.keys(errors).length) return { errors, values, message: "Vui lòng kiểm tra các trường bắt buộc (*)." };

  const uploaded: string[] = [];
  for (const f of files) uploaded.push(await saveImage(f));
  const existing = id ? (db.prepare("SELECT image, gallery FROM products WHERE id = ?").get(id) as { image: string | null; gallery: string } | undefined) : undefined;
  const keepGallery = fd.getAll("keep_gallery").map(String);
  const gallery = [...keepGallery, ...uploaded];
  const image = v.image_url || existing?.image || gallery[0] || null;
  const mainImage = fd.get("set_main_from_upload") && uploaded[0] ? uploaded[0] : image;

  let productId = id;
  tx((d) => {
    const params = [
      v.name, v.slug, v.category_id, v.brand_id, v.model || null, v.short_desc || null, v.description || null, v.price, v.compare_price,
      v.stock, mainImage, JSON.stringify(gallery.filter((g) => g !== mainImage)), v.pros, v.cons, v.badge || null, v.warranty_months, v.is_visible, v.is_featured,
    ];
    if (id) {
      d.prepare(
        `UPDATE products SET name=?, slug=?, category_id=?, brand_id=?, model=?, short_desc=?, description=?, price=?, compare_price=?, stock=?, image=?, gallery=?,
         pros=?, cons=?, badge=?, warranty_months=?, is_visible=?, is_featured=?, updated_at=datetime('now') WHERE id=?`,
      ).run(...params, id);
    } else {
      productId = Number(
        d
          .prepare(
            `INSERT INTO products (name, slug, category_id, brand_id, model, short_desc, description, price, compare_price, stock, image, gallery, pros, cons, badge, warranty_months, is_visible, is_featured)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(...params).lastInsertRowid,
      );
    }
    d.prepare("DELETE FROM product_specs WHERE product_id = ?").run(productId);
    const ins = d.prepare("INSERT INTO product_specs (product_id, spec_id, value) VALUES (?, ?, ?)");
    for (const s of specValues) ins.run(productId, s.id, s.value);
    d.prepare("DELETE FROM product_tags WHERE product_id = ?").run(productId);
    const insTag = d.prepare("INSERT OR IGNORE INTO product_tags (product_id, tag) VALUES (?, ?)");
    for (const t of v.tags.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)) insTag.run(productId, t);
  });
  refresh();
  redirect(`/admin/san-pham?saved=${productId}`);
}

export async function toggleProductVisibilityAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("UPDATE products SET is_visible = 1 - is_visible, updated_at = datetime('now') WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã cập nhật trạng thái hiển thị." };
}

export async function deleteProductAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  const db = getDb();
  const used = db.prepare("SELECT COUNT(*) AS n FROM order_items WHERE product_id = ?").get(id) as { n: number };
  if (used.n > 0) {
    db.prepare("UPDATE products SET is_visible = 0 WHERE id = ?").run(id);
    db.prepare("DELETE FROM cart_items WHERE product_id = ?").run(id);
    refresh();
    return { ok: true, message: `Sản phẩm đã có ${used.n} đơn hàng nên được chuyển sang trạng thái ẩn thay vì xóa.` };
  }
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã xóa sản phẩm." };
}

export async function updateStockAction(id: number, stock: number): Promise<ActionResult> {
  await requireAdmin();
  if (!Number.isInteger(stock) || stock < 0) return { ok: false, message: "Tồn kho không hợp lệ." };
  getDb().prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(stock, id);
  refresh();
  return { ok: true, message: "Đã cập nhật tồn kho." };
}

/* ------------------------------ Danh mục & hãng (F06) ------------------------------ */

export async function saveCategoryAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  const id = Number(fd.get("id")) || null;
  const name = str(fd, "name");
  const slug = slugify(str(fd, "slug") || name);
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Tên danh mục tối thiểu 2 ký tự.";
  if (!slug) errors.slug = "Slug không hợp lệ.";
  else if (db.prepare("SELECT 1 FROM categories WHERE slug = ? AND id != ?").get(slug, id ?? 0)) errors.slug = "Slug đã tồn tại.";
  if (Object.keys(errors).length) return { errors, message: "Không lưu được danh mục." };
  const args = [name, slug, str(fd, "description") || null, str(fd, "icon") || "box", fd.get("is_visible") ? 1 : 0, int(fd, "sort") ?? 0];
  if (id) db.prepare("UPDATE categories SET name=?, slug=?, description=?, icon=?, is_visible=?, sort=? WHERE id=?").run(...args, id);
  else db.prepare("INSERT INTO categories (name, slug, description, icon, is_visible, sort) VALUES (?, ?, ?, ?, ?, ?)").run(...args);
  refresh();
  return { ok: true, message: id ? "Đã cập nhật danh mục." : "Đã thêm danh mục mới." };
}

export async function toggleCategoryAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("UPDATE categories SET is_visible = 1 - is_visible WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã cập nhật trạng thái danh mục." };
}

export async function saveBrandAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  const id = Number(fd.get("id")) || null;
  const name = str(fd, "name");
  const slug = slugify(str(fd, "slug") || name);
  if (name.length < 2) return { errors: { name: "Tên thương hiệu tối thiểu 2 ký tự." } };
  if (db.prepare("SELECT 1 FROM brands WHERE slug = ? AND id != ?").get(slug, id ?? 0)) return { errors: { name: "Thương hiệu đã tồn tại." } };
  const args = [name, slug, str(fd, "country") || null, fd.get("is_visible") ? 1 : 0];
  if (id) db.prepare("UPDATE brands SET name=?, slug=?, country=?, is_visible=? WHERE id=?").run(...args, id);
  else db.prepare("INSERT INTO brands (name, slug, country, is_visible) VALUES (?, ?, ?, ?)").run(...args);
  refresh();
  return { ok: true, message: id ? "Đã cập nhật thương hiệu." : "Đã thêm thương hiệu." };
}

export async function toggleBrandAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("UPDATE brands SET is_visible = 1 - is_visible WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã cập nhật trạng thái thương hiệu." };
}

/* ------------------------------ Cấu hình thông số (F08) ------------------------------ */

export async function saveSpecDefAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  const id = Number(fd.get("id")) || null;
  const category_id = Number(fd.get("category_id"));
  const label = str(fd, "label");
  const key = slugify(str(fd, "key") || label).replace(/-/g, "_");
  const errors: Record<string, string> = {};
  if (label.length < 2) errors.label = "Tên thông số tối thiểu 2 ký tự.";
  if (!key) errors.key = "Mã thông số không hợp lệ.";
  else if (db.prepare("SELECT 1 FROM spec_definitions WHERE category_id = ? AND key = ? AND id != ?").get(category_id, key, id ?? 0))
    errors.key = "Mã thông số đã tồn tại trong danh mục.";
  if (Object.keys(errors).length) return { errors, message: "Không lưu được thông số." };
  const dataType = str(fd, "data_type") === "number" ? "number" : "text";
  const rule = ["higher", "lower"].includes(str(fd, "compare_rule")) ? str(fd, "compare_rule") : "none";
  const args = [category_id, str(fd, "group_name") || "Thông số chung", key, label, str(fd, "unit") || null, str(fd, "tooltip") || null, dataType, fd.get("filterable") ? 1 : 0, rule, int(fd, "sort") ?? 0];
  if (id)
    db.prepare("UPDATE spec_definitions SET category_id=?, group_name=?, key=?, label=?, unit=?, tooltip=?, data_type=?, filterable=?, compare_rule=?, sort=? WHERE id=?").run(...args, id);
  else
    db.prepare("INSERT INTO spec_definitions (category_id, group_name, key, label, unit, tooltip, data_type, filterable, compare_rule, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(...args);
  refresh();
  return { ok: true, message: id ? "Đã cập nhật thông số." : "Đã thêm thông số mới." };
}

export async function deleteSpecDefAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("DELETE FROM spec_definitions WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã xóa thông số (kèm giá trị ở các sản phẩm)." };
}

/* ------------------------------ Đơn hàng (F24) ------------------------------ */

export async function updateOrderStatusAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const status = str(fd, "status");
  const note = str(fd, "note");
  const payment_status = str(fd, "payment_status");
  return tx((db) => {
    const o = db.prepare("SELECT status, payment_status FROM orders WHERE id = ?").get(id) as { status: string; payment_status: string } | undefined;
    if (!o) return { message: "Không tìm thấy đơn hàng." };
    const valid = [...ORDER_FLOW, "cancelled"] as string[];
    if (!valid.includes(status)) return { message: "Trạng thái không hợp lệ." };
    if (o.status === "cancelled" || o.status === "delivered") {
      if (status !== o.status) return { message: "Đơn đã kết thúc, không thể đổi trạng thái." };
    } else if (status !== "cancelled" && ORDER_FLOW.indexOf(status as never) < ORDER_FLOW.indexOf(o.status as never)) {
      return { message: "Không thể chuyển đơn về trạng thái trước đó." };
    }
    if (status !== o.status) {
      db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
      db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, ?, ?)").run(id, status, note || null);
      if (status === "cancelled") {
        const items = db.prepare("SELECT product_id, qty FROM order_items WHERE order_id = ?").all(id) as { product_id: number; qty: number }[];
        for (const it of items) db.prepare("UPDATE products SET stock = stock + ?, sold_count = MAX(0, sold_count - ?) WHERE id = ?").run(it.qty, it.qty, it.product_id);
      }
      if (status === "delivered") db.prepare("UPDATE orders SET payment_status = 'paid' WHERE id = ?").run(id);
    } else if (note) {
      db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, ?, ?)").run(id, status, note);
    }
    if (["unpaid", "paid", "refunded"].includes(payment_status) && payment_status !== o.payment_status && status !== "delivered")
      db.prepare("UPDATE orders SET payment_status = ? WHERE id = ?").run(payment_status, id);
    refresh();
    return { ok: true, message: "Đã cập nhật đơn hàng." };
  });
}

/* ------------------------------ Người dùng (F04) ------------------------------ */

export async function toggleUserLockAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (admin.id === id) return { ok: false, message: "Không thể tự khóa tài khoản của mình." };
  const db = getDb();
  const u = db.prepare("SELECT status FROM users WHERE id = ?").get(id) as { status: string } | undefined;
  if (!u) return { ok: false, message: "Không tìm thấy người dùng." };
  const next = u.status === "active" ? "locked" : "active";
  db.prepare("UPDATE users SET status = ? WHERE id = ?").run(next, id);
  if (next === "locked") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  refresh();
  return { ok: true, message: next === "locked" ? "Đã khóa tài khoản và đăng xuất mọi phiên." : "Đã kích hoạt lại tài khoản." };
}

export async function setUserRoleAction(id: number, role: "customer" | "admin"): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (admin.id === id) return { ok: false, message: "Không thể tự đổi quyền của mình." };
  getDb().prepare("UPDATE users SET role = ? WHERE id = ?").run(role === "admin" ? "admin" : "customer", id);
  refresh();
  return { ok: true, message: "Đã cập nhật vai trò." };
}

/* ------------------------------ Kiểm duyệt đánh giá (F21) ------------------------------ */

export async function moderateReviewAction(id: number, status: "approved" | "hidden" | "pending"): Promise<ActionResult> {
  await requireAdmin();
  if (!["approved", "hidden", "pending"].includes(status)) return { ok: false, message: "Trạng thái không hợp lệ." };
  getDb().prepare("UPDATE reviews SET status = ? WHERE id = ?").run(status, id);
  refresh();
  return { ok: true, message: status === "approved" ? "Đã duyệt, đánh giá được hiển thị và tính vào điểm trung bình." : status === "hidden" ? "Đã ẩn đánh giá." : "Đã chuyển về chờ duyệt." };
}

export async function replyReviewAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const reply = str(fd, "reply");
  getDb().prepare("UPDATE reviews SET admin_reply = ? WHERE id = ?").run(reply || null, id);
  refresh();
  return { ok: true, message: reply ? "Đã gửi phản hồi." : "Đã xóa phản hồi." };
}

/* ------------------------------ Kịch bản tư vấn (F17) ------------------------------ */

function parseCriteria(raw: string): Record<string, number> | null {
  const out: Record<string, number> = {};
  for (const part of raw.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)) {
    const [tag, w] = part.split(":").map((x) => x.trim());
    const n = Number(w ?? 1);
    if (!tag || !Number.isFinite(n)) return null;
    out[tag] = n;
  }
  return out;
}

export async function saveQuestionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const step = Number(fd.get("step"));
  const title = str(fd, "title");
  const category_id = Number(fd.get("category_id")) || null;
  const errors: Record<string, string> = {};
  if (!(step >= 1 && step <= 4)) errors.step = "Bước phải từ 1 đến 4.";
  if (title.length < 5) errors.title = "Câu hỏi tối thiểu 5 ký tự.";
  if (Object.keys(errors).length) return { errors, message: "Không lưu được câu hỏi." };
  const args = [step, title, str(fd, "help") || null, category_id, fd.get("multi") ? 1 : 0, fd.get("is_active") ? 1 : 0, int(fd, "sort") ?? 0];
  const db = getDb();
  if (id) db.prepare("UPDATE advisor_questions SET step=?, title=?, help=?, category_id=?, multi=?, is_active=?, sort=? WHERE id=?").run(...args, id);
  else db.prepare("INSERT INTO advisor_questions (step, title, help, category_id, multi, is_active, sort) VALUES (?, ?, ?, ?, ?, ?, ?)").run(...args);
  refresh();
  return { ok: true, message: id ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi." };
}

export async function deleteQuestionAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("DELETE FROM advisor_questions WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã xóa câu hỏi và các lựa chọn." };
}

export async function saveOptionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const question_id = Number(fd.get("question_id"));
  const label = str(fd, "label");
  const criteria = parseCriteria(str(fd, "criteria"));
  const min = int(fd, "min_price");
  const max = int(fd, "max_price");
  const errors: Record<string, string> = {};
  if (label.length < 2) errors.label = "Nhãn lựa chọn tối thiểu 2 ký tự.";
  if (!criteria) errors.criteria = "Định dạng tiêu chí: tag:trọng_số, ví dụ gaming:3, wireless:2";
  if ((min != null && Number.isNaN(min)) || (max != null && Number.isNaN(max)) || (min != null && max != null && min > max))
    errors.max_price = "Khoảng giá không hợp lệ.";
  if (Object.keys(errors).length) return { errors, message: "Không lưu được lựa chọn." };
  const args = [question_id, label, str(fd, "description") || null, str(fd, "value") || null, min, max, JSON.stringify(criteria), int(fd, "sort") ?? 0];
  const db = getDb();
  if (id) db.prepare("UPDATE advisor_options SET question_id=?, label=?, description=?, value=?, min_price=?, max_price=?, criteria=?, sort=? WHERE id=?").run(...args, id);
  else db.prepare("INSERT INTO advisor_options (question_id, label, description, value, min_price, max_price, criteria, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(...args);
  refresh();
  return { ok: true, message: id ? "Đã cập nhật lựa chọn." : "Đã thêm lựa chọn." };
}

export async function deleteOptionAction(id: number): Promise<ActionResult> {
  await requireAdmin();
  getDb().prepare("DELETE FROM advisor_options WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "Đã xóa lựa chọn." };
}

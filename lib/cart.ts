import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getDb } from "./db";

export const CART_COOKIE = "yk_cart";
export const COMPARE_COOKIE = "yk_compare";
export const COMPARE_MAX = 4;

export type CartLine = {
  product_id: number;
  qty: number;
  slug: string;
  name: string;
  price: number;
  compare_price: number | null;
  image: string | null;
  stock: number;
  is_visible: number;
  category_name: string;
  brand_name: string;
};

export async function readCartId(): Promise<string | null> {
  return (await cookies()).get(CART_COOKIE)?.value ?? null;
}

/** Chỉ gọi trong Server Action / Route Handler (được phép ghi cookie). */
export async function ensureCartId(): Promise<string> {
  const jar = await cookies();
  let id = jar.get(CART_COOKIE)?.value;
  if (!id) {
    id = randomBytes(16).toString("hex");
    jar.set(CART_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
  }
  return id;
}

export function getCartLines(cartId: string | null): CartLine[] {
  if (!cartId) return [];
  return getDb()
    .prepare(
      `SELECT ci.product_id, ci.qty, p.slug, p.name, p.price, p.compare_price, p.image, p.stock, p.is_visible,
              c.name AS category_name, b.name AS brand_name
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id JOIN brands b ON b.id = p.brand_id
       WHERE ci.cart_id = ? ORDER BY ci.added_at`,
    )
    .all(cartId) as CartLine[];
}

export async function getCart() {
  const lines = getCartLines(await readCartId());
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const savings = lines.reduce((s, l) => s + Math.max(0, (l.compare_price ?? l.price) - l.price) * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  return { lines, subtotal, savings, count };
}

export async function readCompareIds(): Promise<number[]> {
  const raw = (await cookies()).get(COMPARE_COOKIE)?.value ?? "";
  return raw
    .split(",")
    .map((x) => Number(x))
    .filter((x) => Number.isInteger(x) && x > 0)
    .slice(0, COMPARE_MAX);
}

export async function writeCompareIds(ids: number[]) {
  (await cookies()).set(COMPARE_COOKIE, ids.join(","), { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

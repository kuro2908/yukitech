import "server-only";
import { writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { UPLOAD_DIR, getDb } from "./db";

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function validateImage(file: File): string | null {
  if (!TYPES[file.type]) return `Tệp "${file.name}" không phải ảnh PNG/JPG/WEBP/GIF.`;
  if (file.size > MAX_UPLOAD_BYTES) return `Ảnh "${file.name}" vượt quá 5MB.`;
  return null;
}

/** Lưu ảnh vào data/uploads và trả về đường dẫn công khai /uploads/<tên>. */
export async function saveImage(file: File): Promise<string> {
  getDb(); // đảm bảo thư mục đã được tạo
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${TYPES[file.type]}`;
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

export function imageFiles(formData: FormData, field: string): File[] {
  return formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}

// Xóa cơ sở dữ liệu SQLite (và ảnh người dùng tải lên) để lần chạy tiếp theo tự tạo lại dữ liệu mẫu.
// Dùng: npm run db:reset            → xóa DB
//       npm run db:reset -- --all   → xóa DB và thư mục data/uploads
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const dbPath = resolve(process.env.DATABASE_PATH || "data/yukitech.db");
let removed = 0;
for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
  if (existsSync(f)) {
    rmSync(f);
    removed++;
  }
}
if (process.argv.includes("--all")) {
  const up = resolve("data/uploads");
  if (existsSync(up)) rmSync(up, { recursive: true, force: true });
  console.log("Đã xóa thư mục ảnh tải lên data/uploads");
}
console.log(removed ? `Đã xóa ${dbPath}. Dữ liệu mẫu sẽ được tạo lại khi khởi động web.` : "Không có cơ sở dữ liệu nào để xóa.");
console.log("Lưu ý: hãy dừng server (npm run dev / npm start) trước khi reset, rồi khởi động lại.");

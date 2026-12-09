import type { DatabaseSync as DatabaseSyncType, SQLInputValue, StatementSync } from "node:sqlite";

/**
 * Lớp bọc mỏng quanh `node:sqlite` (SQLite tích hợp sẵn trong Node.js ≥ 22.13),
 * giữ API giống better-sqlite3 nhưng không cần biên dịch module native khi `npm install`.
 */

// Node 22–24 in cảnh báo "SQLite is an experimental feature" mỗi lần nạp module; module đã ổn định, chỉ ẩn đúng dòng này.
const emitWarning = process.emitWarning;
process.emitWarning = ((warning: string | Error, ...rest: unknown[]) => {
  const msg = typeof warning === "string" ? warning : warning?.message;
  if (msg?.includes("SQLite is an experimental feature")) return;
  return (emitWarning as (...a: unknown[]) => void).call(process, warning, ...rest);
}) as typeof process.emitWarning;
// Nạp sau khi đã gắn bộ lọc (import tĩnh sẽ bị đưa lên đầu file).
const { DatabaseSync } = process.getBuiltinModule("node:sqlite");

export type Param = SQLInputValue;
export type RunResult = { changes: number; lastInsertRowid: number };

// node:sqlite trả về object "null prototype" – React không cho truyền loại này sang Client Component,
// nên sao chép thành object thường.
const plain = <T,>(row: T): T => (row && typeof row === "object" ? ({ ...row } as T) : row);

export class Statement {
  constructor(private readonly stmt: StatementSync) {}

  get(...params: Param[]): unknown {
    return plain(this.stmt.get(...params));
  }

  all(...params: Param[]): unknown[] {
    return this.stmt.all(...params).map(plain);
  }

  run(...params: Param[]): RunResult {
    const r = this.stmt.run(...params);
    return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
  }
}

export class Db {
  private readonly db: DatabaseSyncType;
  private depth = 0;

  constructor(file: string) {
    this.db = new DatabaseSync(file);
  }

  exec(sql: string) {
    this.db.exec(sql);
  }

  prepare(sql: string) {
    return new Statement(this.db.prepare(sql));
  }

  /** Giống better-sqlite3: trả về hàm chạy `fn` trong transaction; lồng nhau thì dùng SAVEPOINT. */
  transaction<A extends unknown[], T>(fn: (...args: A) => T): (...args: A) => T {
    return (...args: A) => {
      const sp = `sp_${this.depth}`;
      this.db.exec(this.depth === 0 ? "BEGIN IMMEDIATE" : `SAVEPOINT ${sp}`);
      this.depth++;
      try {
        const result = fn(...args);
        this.depth--;
        this.db.exec(this.depth === 0 ? "COMMIT" : `RELEASE ${sp}`);
        return result;
      } catch (e) {
        this.depth--;
        this.db.exec(this.depth === 0 ? "ROLLBACK" : `ROLLBACK TO ${sp}; RELEASE ${sp}`);
        throw e;
      }
    };
  }
}

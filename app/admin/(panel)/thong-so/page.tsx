import Link from "next/link";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { getCategories } from "@/lib/catalog";
import { deleteSpecDefAction, saveSpecDefAction } from "@/app/actions/admin";
import { ActionButton, AdminForm, Modal, type Field } from "@/components/admin/admin-ui";
import { CategoryIcon, cx } from "@/components/ui";

export const metadata = { title: "Cấu hình thông số kỹ thuật" };

type Def = {
  id: number;
  category_id: number;
  group_name: string;
  key: string;
  label: string;
  unit: string | null;
  tooltip: string | null;
  data_type: string;
  filterable: number;
  compare_rule: string;
  sort: number;
  filled: number;
};

const RULES = [
  { value: "none", label: "Không so sánh hơn/kém" },
  { value: "higher", label: "Cao hơn là tốt hơn" },
  { value: "lower", label: "Thấp hơn là tốt hơn" },
];

const fields = (categoryId: number, groups: string[], d?: Def): Field[] => [
  { name: "id", type: "hidden", value: d?.id ?? "" },
  { name: "category_id", type: "hidden", value: categoryId },
  { name: "label", label: "Tên thông số", value: d?.label, required: true, placeholder: "VD: Độ phân giải cảm biến" },
  { name: "key", label: "Mã (key)", value: d?.key, help: "Dùng cho bộ lọc URL, để trống để tự tạo" },
  { name: "group_name", label: "Nhóm", value: d?.group_name ?? groups[0] ?? "Thông số chung", help: groups.length ? `Nhóm hiện có: ${groups.join(", ")}` : undefined },
  { name: "unit", label: "Đơn vị", value: d?.unit, placeholder: "DPI, g, Hz, ms…" },
  {
    name: "data_type",
    label: "Kiểu dữ liệu",
    type: "select",
    value: d?.data_type ?? "text",
    options: [
      { value: "text", label: "Văn bản" },
      { value: "number", label: "Số" },
    ],
  },
  { name: "compare_rule", label: "Quy tắc so sánh", type: "select", value: d?.compare_rule ?? "none", options: RULES },
  { name: "tooltip", label: "Giải thích thuật ngữ (tooltip)", type: "textarea", value: d?.tooltip, span: 2, placeholder: "Giải thích ngắn gọn cho người dùng phổ thông" },
  { name: "sort", label: "Thứ tự", type: "number", value: d?.sort ?? 0 },
  { name: "filterable", label: "Dùng làm bộ lọc trên trang danh mục", type: "checkbox", value: d ? !!d.filterable : true },
];

export default async function SpecsPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const cats = getCategories(true);
  const current = cats.find((c) => c.slug === cat) ?? cats[0];
  const db = getDb();
  const total = (db.prepare("SELECT COUNT(*) AS n FROM products WHERE category_id = ?").get(current.id) as { n: number }).n;
  const defs = db
    .prepare(
      `SELECT sd.*, (SELECT COUNT(*) FROM product_specs ps WHERE ps.spec_id = sd.id AND ps.value != '') AS filled
       FROM spec_definitions sd WHERE sd.category_id = ? ORDER BY sd.sort, sd.id`,
    )
    .all(current.id) as Def[];
  const groups = [...new Set(defs.map((d) => d.group_name))];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Cấu hình thông số kỹ thuật</h1>
          <p className="text-sm text-muted">Mỗi nhóm thiết bị có bộ thông số riêng; dùng cho trang chi tiết, bộ lọc, bảng so sánh và tooltip giải thích.</p>
        </div>
        <Modal title={`Thêm thông số – ${current.name}`} wide triggerClassName="btn-primary" trigger={<><Plus className="size-4" /> Thêm thông số</>}>
          <AdminForm action={saveSpecDefAction} fields={fields(current.id, groups)} submitLabel="Thêm thông số" reset />
        </Modal>
      </div>
      <div className="flex flex-wrap gap-2">
        {cats.map((c) => (
          <Link
            key={c.id}
            href={`/admin/thong-so?cat=${c.slug}`}
            className={cx("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium", c.id === current.id ? "border-primary bg-primary text-white" : "border-line bg-white text-muted hover:border-primary")}
          >
            <CategoryIcon icon={c.icon} className="size-4" /> {c.name}
          </Link>
        ))}
      </div>
      {groups.length === 0 && <div className="card p-8 text-center text-sm text-muted">Danh mục này chưa có thông số. Bấm “Thêm thông số” để bắt đầu.</div>}
      {groups.map((g) => (
        <section key={g} className="card overflow-x-auto">
          <h2 className="border-b border-line px-5 py-3 font-display font-bold text-primary">{g}</h2>
          <table className="table-base min-w-[860px]">
            <thead>
              <tr>
                <th>Thông số</th>
                <th>Kiểu / đơn vị</th>
                <th>So sánh</th>
                <th className="text-center">Bộ lọc</th>
                <th>Độ phủ dữ liệu</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {defs
                .filter((d) => d.group_name === g)
                .map((d) => {
                  const pct = total ? Math.round((d.filled / total) * 100) : 0;
                  return (
                    <tr key={d.id}>
                      <td>
                        <p className="flex items-center gap-1.5 font-semibold">
                          {d.label}
                          {d.tooltip && (
                            <span title={d.tooltip} className="text-subtle">
                              <Info className="size-3.5" />
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-xs text-subtle">{d.key}</p>
                      </td>
                      <td>
                        {d.data_type === "number" ? "Số" : "Văn bản"}
                        {d.unit && <span className="text-subtle"> · {d.unit}</span>}
                      </td>
                      <td className="text-xs">{RULES.find((r) => r.value === d.compare_rule)?.label}</td>
                      <td className="text-center">{d.filterable ? "✓" : "—"}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-primary-tint">
                            <div className={cx("h-full rounded-full", pct < 60 ? "bg-amber-500" : "bg-primary")} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-muted">
                            {d.filled}/{total}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Modal title={`Sửa thông số: ${d.label}`} wide triggerClassName="rounded-lg p-2 text-muted hover:bg-primary-tint hover:text-primary" trigger={<Pencil className="size-4" aria-label="Sửa" />}>
                            <AdminForm action={saveSpecDefAction} fields={fields(current.id, groups, d)} />
                          </Modal>
                          <ActionButton
                            action={deleteSpecDefAction.bind(null, d.id)}
                            confirm={`Xóa thông số “${d.label}”? Giá trị đã nhập ở ${d.filled} sản phẩm cũng sẽ bị xóa.`}
                            title="Xóa"
                            className="rounded-lg p-2 text-muted hover:bg-rose-50 hover:text-danger"
                          >
                            <Trash2 className="size-4" />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

import Link from "next/link";
import { AlertTriangle, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { getCategories } from "@/lib/catalog";
import { getAdvisorQuestions, MIN_MATCH, STEP_NAMES, type AdvisorOption, type AdvisorQuestion } from "@/lib/advisor";
import { TAG_LABELS, tagLabel } from "@/lib/tags";
import { shortVnd } from "@/lib/format";
import { deleteOptionAction, deleteQuestionAction, saveOptionAction, saveQuestionAction } from "@/app/actions/admin";
import { ActionButton, AdminForm, Modal, type Field } from "@/components/admin/admin-ui";
import { cx } from "@/components/ui";

export const metadata = { title: "Nội dung tư vấn SmartChoice" };

export default async function AdvisorAdmin({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const { step: stepParam } = await searchParams;
  const step = Math.min(4, Math.max(1, Number(stepParam) || 1));
  const cats = getCategories(true);
  const all = getAdvisorQuestions(true);
  const questions = all.filter((q) => q.step === step);
  const db = getDb();
  const saved = (db.prepare("SELECT COUNT(*) AS n FROM advisor_results").get() as { n: number }).n;
  const tagCounts = Object.fromEntries((db.prepare("SELECT tag, COUNT(*) AS n FROM product_tags GROUP BY tag").all() as { tag: string; n: number }[]).map((t) => [t.tag, t.n]));
  const catOptions = [{ value: "", label: "Dùng chung mọi thiết bị" }, ...cats.map((c) => ({ value: c.id, label: c.name }))];

  // Cảnh báo cấu hình: danh mục thiếu câu hỏi ở bước 3/4, tiêu chí không khớp sản phẩm nào
  const warnings: string[] = [];
  for (const c of cats.filter((c) => c.is_visible)) {
    for (const s of [3, 4]) {
      if (!all.some((q) => q.step === s && q.is_active && (q.category_id === c.id || q.category_id == null)))
        warnings.push(`${c.name} chưa có câu hỏi đang bật ở bước ${s} (${STEP_NAMES[s - 1]}).`);
    }
  }
  const unknownTags = new Set<string>();
  for (const q of all) for (const o of q.options) for (const t of Object.keys(o.criteria)) if (!tagCounts[t]) unknownTags.add(t);
  if (unknownTags.size) warnings.push(`Tiêu chí chưa gắn cho sản phẩm nào: ${[...unknownTags].join(", ")} – lựa chọn dùng các tiêu chí này sẽ không cộng điểm.`);

  const qFields = (q?: AdvisorQuestion): Field[] => [
    { name: "id", type: "hidden", value: q?.id ?? "" },
    { name: "title", label: "Câu hỏi", value: q?.title, required: true, span: 2 },
    { name: "help", label: "Gợi ý hiển thị dưới câu hỏi", value: q?.help, span: 2 },
    { name: "step", label: "Bước", type: "select", value: q?.step ?? step, options: STEP_NAMES.map((n, i) => ({ value: i + 1, label: `Bước ${i + 1} – ${n}` })) },
    { name: "category_id", label: "Áp dụng cho thiết bị", type: "select", value: q?.category_id ?? "", options: catOptions },
    { name: "sort", label: "Thứ tự", type: "number", value: q?.sort ?? 0 },
    { name: "multi", label: "Cho phép chọn nhiều (tối đa 3)", type: "checkbox", value: q ? !!q.multi : step === 4 },
    { name: "is_active", label: "Đang sử dụng", type: "checkbox", value: q ? !!q.is_active : true },
  ];
  const oFields = (q: AdvisorQuestion, o?: AdvisorOption): Field[] => [
    { name: "id", type: "hidden", value: o?.id ?? "" },
    { name: "question_id", type: "hidden", value: q.id },
    { name: "label", label: "Nhãn lựa chọn", value: o?.label, required: true },
    { name: "value", label: "Giá trị", value: o?.value, help: q.step === 1 ? "Bước 1: nhập slug danh mục (vd: chuot)" : "Tùy chọn, dùng nội bộ" },
    { name: "description", label: "Mô tả ngắn", value: o?.description, span: 2 },
    ...(q.step === 3
      ? ([
          { name: "min_price", label: "Giá từ (₫)", type: "number", value: o?.min_price },
          { name: "max_price", label: "Giá đến (₫)", type: "number", value: o?.max_price },
        ] as Field[])
      : []),
    {
      name: "criteria",
      label: "Tiêu chí & trọng số",
      type: "textarea",
      rows: 2,
      span: 2,
      value: o ? Object.entries(o.criteria).map(([k, v]) => `${k}:${v}`).join(", ") : "",
      placeholder: "gaming:3, lightweight:2",
      help: `Trọng số 1–5. Tiêu chí có sẵn: ${Object.keys(TAG_LABELS).join(", ")}`,
    },
    { name: "sort", label: "Thứ tự", type: "number", value: o?.sort ?? 0 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Nội dung tư vấn SmartChoice</h1>
          <p className="text-sm text-muted">
            Điểm phù hợp = 65% khớp tiêu chí (mục đích + ưu tiên) + 35% khớp ngân sách. Chỉ đề xuất sản phẩm đạt ≥ {MIN_MATCH}%. Đã có {saved} kết quả được người dùng lưu.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/tu-van/bat-dau" target="_blank" className="btn-outline">
            <ExternalLink className="size-4" /> Chạy thử
          </Link>
          <Modal title="Thêm câu hỏi" wide triggerClassName="btn-primary" trigger={<><Plus className="size-4" /> Thêm câu hỏi</>}>
            <AdminForm action={saveQuestionAction} fields={qFields()} submitLabel="Thêm câu hỏi" reset />
          </Modal>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="mb-1 flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" /> Cần kiểm tra cấu hình</p>
          <ul className="list-disc pl-6">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}

      <ol className="grid gap-2 sm:grid-cols-4">
        {STEP_NAMES.map((n, i) => {
          const count = all.filter((q) => q.step === i + 1).length;
          return (
            <li key={n}>
              <Link
                href={`/admin/tu-van?step=${i + 1}`}
                className={cx("flex items-center gap-3 rounded-2xl border p-3", step === i + 1 ? "border-primary bg-primary text-white" : "border-line bg-white hover:border-primary")}
              >
                <span className={cx("flex size-8 items-center justify-center rounded-full text-sm font-bold", step === i + 1 ? "bg-white text-primary" : "bg-primary-soft text-primary")}>{i + 1}</span>
                <span className="leading-tight">
                  <span className="block font-semibold">{n}</span>
                  <span className={cx("text-xs", step === i + 1 ? "text-white/75" : "text-subtle")}>{count} câu hỏi</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      {questions.length === 0 && <div className="card p-8 text-center text-sm text-muted">Bước này chưa có câu hỏi.</div>}
      {questions.map((q) => (
        <section key={q.id} className={cx("card overflow-hidden", !q.is_active && "opacity-60")}>
          <div className="flex flex-wrap items-start gap-3 border-b border-line p-5">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary">{q.category_name ?? "Mọi thiết bị"}</span>
                {q.multi ? <span className="rounded-full bg-violet-100 px-2 py-0.5 font-semibold text-violet-800">Chọn nhiều</span> : null}
                {!q.is_active && <span className="rounded-full bg-slate-200 px-2 py-0.5 font-semibold text-slate-700">Đang tắt</span>}
              </p>
              <h2 className="mt-1.5 font-display text-lg font-bold">{q.title}</h2>
              {q.help && <p className="text-sm text-muted">{q.help}</p>}
            </div>
            <div className="flex gap-1">
              <Modal title="Sửa câu hỏi" wide triggerClassName="btn-outline btn-sm" trigger={<><Pencil className="size-3.5" /> Sửa</>}>
                <AdminForm action={saveQuestionAction} fields={qFields(q)} />
              </Modal>
              <ActionButton action={deleteQuestionAction.bind(null, q.id)} confirm={`Xóa câu hỏi “${q.title}” cùng ${q.options.length} lựa chọn?`} className="btn-ghost btn-sm text-danger" title="Xóa câu hỏi">
                <Trash2 className="size-3.5" />
              </ActionButton>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base min-w-[760px]">
              <thead>
                <tr>
                  <th>Lựa chọn</th>
                  {q.step === 3 && <th>Khoảng giá</th>}
                  <th>Tiêu chí (trọng số)</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {q.options.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <p className="font-semibold">{o.label}</p>
                      {o.description && <p className="text-xs text-subtle">{o.description}</p>}
                      {o.value && <p className="font-mono text-[11px] text-subtle">value: {o.value}</p>}
                    </td>
                    {q.step === 3 && (
                      <td className="text-sm whitespace-nowrap">
                        {o.min_price != null ? shortVnd(o.min_price) : "0"} – {o.max_price != null ? shortVnd(o.max_price) : "∞"}
                      </td>
                    )}
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(o.criteria).length === 0 && <span className="text-xs text-subtle">—</span>}
                        {Object.entries(o.criteria).map(([t, wt]) => (
                          <span key={t} title={`${tagLabel(t)} · ${tagCounts[t] ?? 0} sản phẩm`} className={cx("rounded-md px-2 py-0.5 text-xs font-medium", tagCounts[t] ? "bg-primary-tint text-primary" : "bg-amber-100 text-amber-800")}>
                            {t} <strong>×{wt}</strong>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Modal title={`Sửa lựa chọn: ${o.label}`} wide triggerClassName="rounded-lg p-2 text-muted hover:bg-primary-tint hover:text-primary" trigger={<Pencil className="size-4" aria-label="Sửa" />}>
                          <AdminForm action={saveOptionAction} fields={oFields(q, o)} />
                        </Modal>
                        <ActionButton action={deleteOptionAction.bind(null, o.id)} confirm={`Xóa lựa chọn “${o.label}”?`} title="Xóa" className="rounded-lg p-2 text-muted hover:bg-rose-50 hover:text-danger">
                          <Trash2 className="size-4" />
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line p-3">
            <Modal title={`Thêm lựa chọn cho “${q.title}”`} wide triggerClassName="btn-ghost btn-sm text-primary" trigger={<><Plus className="size-3.5" /> Thêm lựa chọn</>}>
              <AdminForm action={saveOptionAction} fields={oFields(q)} submitLabel="Thêm lựa chọn" reset />
            </Modal>
          </div>
        </section>
      ))}
    </div>
  );
}

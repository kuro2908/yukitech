"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Pencil, Sparkles, Headphones, Keyboard, Monitor, Mouse, Package } from "lucide-react";
import type { AdvisorQuestion } from "@/lib/advisor";
import { cx } from "./ui";

const STEP_NAMES = ["Thiết bị", "Mục đích", "Ngân sách", "Ưu tiên", "Tổng hợp"];
const DEVICE_ICONS: Record<string, typeof Mouse> = { chuot: Mouse, "ban-phim": Keyboard, "tai-nghe": Headphones, "man-hinh": Monitor };

type Init = { device?: number; purpose?: number; budget?: number; priorities: number[] };

export function AdvisorWizard({ questions, initial }: { questions: AdvisorQuestion[]; initial: Init }) {
  const router = useRouter();
  const [step, setStep] = useState(initial.device ? (initial.budget ? 5 : 2) : 1);
  const [ans, setAns] = useState<Init>(initial);
  const [error, setError] = useState("");

  const deviceQ = questions.find((q) => q.step === 1);
  const device = deviceQ?.options.find((o) => o.id === ans.device);
  const forStep = (s: number) => questions.filter((q) => q.step === s && (!q.category_slug || q.category_slug === device?.value));
  const purposeQs = useMemo(() => forStep(2), [device]); // eslint-disable-line react-hooks/exhaustive-deps
  const budgetQs = useMemo(() => forStep(3), [device]); // eslint-disable-line react-hooks/exhaustive-deps
  const priorityQs = useMemo(() => forStep(4), [device]); // eslint-disable-line react-hooks/exhaustive-deps
  const allOpts = questions.flatMap((q) => q.options);
  const label = (id?: number) => allOpts.find((o) => o.id === id)?.label;

  const next = () => {
    setError("");
    if (step === 1 && !ans.device) return setError("Vui lòng chọn loại thiết bị.");
    if (step === 2 && purposeQs.length && !ans.purpose) return setError("Vui lòng chọn mục đích sử dụng.");
    if (step === 3 && budgetQs.length && !ans.budget) return setError("Vui lòng chọn khoảng ngân sách.");
    setStep((s) => Math.min(5, s + 1));
  };

  const submit = () => {
    const u = new URLSearchParams();
    if (ans.device) u.set("device", String(ans.device));
    if (ans.purpose) u.set("purpose", String(ans.purpose));
    if (ans.budget) u.set("budget", String(ans.budget));
    if (ans.priorities.length) u.set("priorities", ans.priorities.join(","));
    router.push(`/tu-van/ket-qua?${u}`);
  };

  const OptionCard = ({ id, title, desc, selected, onClick, icon }: { id: number; title: string; desc?: string | null; selected: boolean; onClick: () => void; icon?: React.ReactNode }) => (
    <button
      key={id}
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cx(
        "relative flex items-start gap-3 rounded-2xl border-2 bg-white p-4 text-left transition",
        selected ? "border-primary bg-primary-tint shadow-card" : "border-line hover:border-primary/40",
      )}
    >
      {icon && <span className={cx("flex size-11 shrink-0 items-center justify-center rounded-xl", selected ? "bg-primary text-white" : "bg-primary-tint text-primary")}>{icon}</span>}
      <span className="flex-1">
        <span className="block font-display font-semibold">{title}</span>
        {desc && <span className="mt-0.5 block text-sm text-muted">{desc}</span>}
      </span>
      <span className={cx("flex size-5 shrink-0 items-center justify-center rounded-full border-2", selected ? "border-primary bg-primary text-white" : "border-outline")}>
        {selected && <Check className="size-3" />}
      </span>
    </button>
  );

  return (
    <div className="card p-6 md:p-8">
      {/* Thanh tiến trình */}
      <ol className="mb-8 grid grid-cols-5 gap-2">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className="text-center">
            <span className={cx("block h-1.5 rounded-full", i + 1 <= step ? "bg-primary" : "bg-primary-soft")} />
            <span className={cx("mt-2 block text-xs font-semibold", i + 1 === step ? "text-primary" : "text-subtle")}>
              {i + 1}. {n}
            </span>
          </li>
        ))}
      </ol>

      {step === 1 && deviceQ && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">Bước 1/4</p>
          <h2 className="mt-1 text-2xl font-bold">{deviceQ.title}</h2>
          {deviceQ.help && <p className="mt-1 text-sm text-muted">{deviceQ.help}</p>}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {deviceQ.options.map((o) => {
              const I = DEVICE_ICONS[o.value ?? ""] ?? Package;
              return (
                <OptionCard
                  key={o.id}
                  id={o.id}
                  title={o.label}
                  desc={o.description}
                  icon={<I className="size-6" />}
                  selected={ans.device === o.id}
                  onClick={() => setAns({ device: o.id, purpose: ans.purpose, budget: undefined, priorities: [] })}
                />
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">Bước 2/4 · {device?.label}</p>
          {purposeQs.map((q) => (
            <div key={q.id}>
              <h2 className="mt-1 text-2xl font-bold">{q.title}</h2>
              {q.help && <p className="mt-1 text-sm text-muted">{q.help}</p>}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {q.options.map((o) => (
                  <OptionCard key={o.id} id={o.id} title={o.label} desc={o.description} selected={ans.purpose === o.id} onClick={() => setAns({ ...ans, purpose: o.id })} />
                ))}
              </div>
            </div>
          ))}
          {!purposeQs.length && <p className="text-muted">Chưa có câu hỏi cho bước này, bạn có thể tiếp tục.</p>}
        </section>
      )}

      {step === 3 && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">Bước 3/4 · {device?.label}</p>
          {budgetQs.map((q) => (
            <div key={q.id}>
              <h2 className="mt-1 text-2xl font-bold">{q.title}</h2>
              {q.help && <p className="mt-1 text-sm text-muted">{q.help}</p>}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {q.options.map((o) => (
                  <OptionCard key={o.id} id={o.id} title={o.label} desc={o.description} selected={ans.budget === o.id} onClick={() => setAns({ ...ans, budget: o.id })} />
                ))}
              </div>
            </div>
          ))}
          {!budgetQs.length && <p className="text-muted">Chưa cấu hình ngân sách cho thiết bị này, bạn có thể tiếp tục.</p>}
        </section>
      )}

      {step === 4 && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">Bước 4/4 · {device?.label}</p>
          {priorityQs.map((q) => (
            <div key={q.id}>
              <h2 className="mt-1 text-2xl font-bold">{q.title}</h2>
              <p className="mt-1 text-sm text-muted">
                {q.help} Đã chọn {ans.priorities.length}/3.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {q.options.map((o) => {
                  const sel = ans.priorities.includes(o.id);
                  return (
                    <OptionCard
                      key={o.id}
                      id={o.id}
                      title={o.label}
                      desc={o.description}
                      selected={sel}
                      onClick={() => {
                        if (sel) setAns({ ...ans, priorities: ans.priorities.filter((x) => x !== o.id) });
                        else if (ans.priorities.length < 3) setAns({ ...ans, priorities: [...ans.priorities, o.id] });
                        else setError("Chỉ chọn tối đa 3 ưu tiên. Bỏ bớt một lựa chọn để thay đổi.");
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {step === 5 && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">Tổng hợp nhu cầu</p>
          <h2 className="mt-1 text-2xl font-bold">Kiểm tra lại trước khi SmartChoice phân tích</h2>
          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line">
            {[
              [1, "Loại thiết bị", label(ans.device)],
              [2, "Mục đích sử dụng", label(ans.purpose)],
              [3, "Ngân sách", label(ans.budget)],
              [4, "Ưu tiên", ans.priorities.map(label).join(" · ") || "Không có ưu tiên đặc biệt"],
            ].map(([s, k, v]) => (
              <div key={k as string} className="flex items-center gap-4 px-5 py-4">
                <dt className="w-40 text-sm text-muted">{k}</dt>
                <dd className="flex-1 font-semibold">{v ?? "—"}</dd>
                <button type="button" onClick={() => setStep(s as number)} className="btn-ghost btn-sm">
                  <Pencil className="size-3.5" /> Sửa
                </button>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted">
            SmartChoice sẽ so khớp trọng số tiêu chí với toàn bộ {device?.label.toLowerCase()} đang kinh doanh, rồi trả về Top 3 kèm % phù hợp, lý do đề xuất và lưu ý.
          </p>
        </section>
      )}

      {error && <p className="mt-4 text-sm font-medium text-danger">{error}</p>}

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
        <button type="button" onClick={() => (setError(""), setStep((s) => Math.max(1, s - 1)))} disabled={step === 1} className="btn-outline">
          <ArrowLeft className="size-4" /> Quay lại
        </button>
        {step < 5 ? (
          <button type="button" onClick={next} className="btn-primary">
            Tiếp tục <ArrowRight className="size-4" />
          </button>
        ) : (
          <button type="button" onClick={submit} className="btn-primary">
            <Sparkles className="size-4" /> Xem kết quả tư vấn
          </button>
        )}
      </div>
    </div>
  );
}

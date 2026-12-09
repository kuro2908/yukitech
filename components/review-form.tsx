"use client";

import { useActionState, useState } from "react";
import { ImagePlus, Loader2, Star, X, Eye } from "lucide-react";
import { submitReviewAction } from "@/app/actions/shop";
import type { FormState } from "@/app/actions/auth";
import { FieldError, Notice, cx } from "./ui";

const LABELS = ["", "Rất tệ", "Chưa tốt", "Bình thường", "Tốt", "Tuyệt vời"];

export function ReviewForm({ productId, productName }: { productId: number; productName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitReviewAction, {});
  const [rating, setRating] = useState(Number(state.values?.rating) || 0);
  const [hover, setHover] = useState(0);
  const [content, setContent] = useState(state.values?.content ?? "");
  const [previews, setPreviews] = useState<{ url: string; file: File }[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [title, setTitle] = useState(state.values?.title ?? "");
  const [pros, setPros] = useState(state.values?.pros ?? "");
  const [cons, setCons] = useState(state.values?.cons ?? "");
  const e = state.errors ?? {};

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next = [...previews, ...Array.from(files).map((f) => ({ url: URL.createObjectURL(f), file: f }))].slice(0, 4);
    setPreviews(next);
  };

  return (
    <form
      action={(fd) => {
        fd.delete("images");
        previews.forEach((p) => fd.append("images", p.file));
        return action(fd);
      }}
      className="space-y-6"
    >
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <div>
        <p className="label">
          Chấm điểm sản phẩm <span className="text-danger">*</span>
        </p>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              type="button"
              key={i}
              onMouseEnter={() => setHover(i)}
              onClick={() => setRating(i)}
              aria-label={`${i} sao`}
              aria-pressed={rating === i}
              className="p-0.5"
            >
              <Star className={cx("size-9 transition", i <= (hover || rating) ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
            </button>
          ))}
          <span className="ml-3 text-sm font-semibold text-muted">{LABELS[hover || rating]}</span>
        </div>
        <FieldError msg={e.rating} />
      </div>

      <div>
        <label className="label" htmlFor="title">
          Tiêu đề ngắn
        </label>
        <input id="title" name="title" value={title} onChange={(x) => setTitle(x.target.value)} maxLength={120} placeholder="VD: Nhẹ và bám tay cực tốt" className="input" />
      </div>

      <div>
        <label className="label" htmlFor="content">
          Nhận xét chi tiết <span className="text-danger">*</span>
        </label>
        <textarea
          id="content"
          name="content"
          rows={5}
          value={content}
          onChange={(x) => setContent(x.target.value)}
          placeholder="Chia sẻ trải nghiệm thực tế: cảm giác sử dụng, độ bền, so với thiết bị cũ..."
          className={cx("input", e.content && "input-error")}
        />
        <div className="mt-1 flex justify-between text-xs">
          <FieldError msg={e.content} />
          <span className={cx("ml-auto", content.length < 20 ? "text-subtle" : "text-success")}>{content.length}/2000 (tối thiểu 20)</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="pros">
            Ưu điểm <span className="text-xs font-normal text-subtle">(mỗi dòng một ý)</span>
          </label>
          <textarea id="pros" name="pros" rows={3} value={pros} onChange={(x) => setPros(x.target.value)} className="input" placeholder={"Nhẹ\nPin lâu"} />
        </div>
        <div>
          <label className="label" htmlFor="cons">
            Nhược điểm <span className="text-xs font-normal text-subtle">(mỗi dòng một ý)</span>
          </label>
          <textarea id="cons" name="cons" rows={3} value={cons} onChange={(x) => setCons(x.target.value)} className="input" placeholder="Giá hơi cao" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="usage_time">
          Thời gian đã sử dụng
        </label>
        <select id="usage_time" name="usage_time" defaultValue={state.values?.usage_time ?? ""} className="input">
          <option value="">— Chọn —</option>
          {["Dưới 1 tuần", "1–4 tuần", "1–3 tháng", "3–6 tháng", "Trên 6 tháng"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>

      <div>
        <p className="label">Ảnh thực tế (tối đa 4 ảnh, mỗi ảnh ≤ 5MB)</p>
        <div className="flex flex-wrap gap-3">
          {previews.map((p, i) => (
            <div key={p.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="size-24 rounded-xl object-cover" />
              <button
                type="button"
                onClick={() => setPreviews(previews.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 rounded-full bg-ink p-1 text-white"
                aria-label="Xóa ảnh"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
          {previews.length < 4 && (
            <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-outline text-xs text-subtle hover:border-primary hover:text-primary">
              <ImagePlus className="size-6" /> Thêm ảnh
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only" onChange={(x) => onFiles(x.target.files)} />
            </label>
          )}
        </div>
        <FieldError msg={e.images} />
      </div>

      {showPreview && (
        <div className="rounded-2xl border border-primary/30 bg-primary-tint p-5">
          <p className="mb-2 text-xs font-bold tracking-wide text-primary uppercase">Xem trước đánh giá – {productName}</p>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className={cx("size-4", i <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
            ))}
          </div>
          {title && <p className="mt-2 font-display font-semibold">{title}</p>}
          <p className="mt-1 text-sm whitespace-pre-line text-muted">{content || "(Chưa có nội dung)"}</p>
          {(pros || cons) && (
            <p className="mt-2 text-xs text-muted">
              {pros && <span className="text-emerald-800">＋ {pros.split("\n").filter(Boolean).join(" · ")}</span>}
              {cons && <span className="ml-3 text-rose-800">－ {cons.split("\n").filter(Boolean).join(" · ")}</span>}
            </p>
          )}
          <p className="mt-3 text-xs text-subtle">Đánh giá sẽ ở trạng thái “Chờ duyệt” và chỉ được tính vào điểm trung bình sau khi quản trị viên duyệt.</p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-outline" onClick={() => setShowPreview((s) => !s)}>
          <Eye className="size-4" /> {showPreview ? "Ẩn xem trước" : "Xem trước"}
        </button>
        <button disabled={pending} className="btn-primary">
          {pending && <Loader2 className="size-4 animate-spin" />} Gửi đánh giá
        </button>
      </div>
    </form>
  );
}

import { BadgeCheck, MessageSquareReply } from "lucide-react";
import type { Review } from "@/lib/catalog";
import { fmtDate, lines } from "@/lib/format";
import { Stars } from "./ui";
import { HelpfulButton } from "./shop-buttons";

export function ReviewItem({ r }: { r: Review }) {
  const initials = r.author
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("");
  return (
    <article className="border-t border-line py-5 first:border-t-0">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{initials}</span>
        <div className="flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {r.author}
            {r.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-success">
                <BadgeCheck className="size-3" /> Đã mua tại YUKITECH
              </span>
            )}
          </p>
          <p className="text-xs text-subtle">
            {fmtDate(r.created_at)}
            {r.usage_time ? ` · Đã dùng ${r.usage_time}` : ""}
          </p>
        </div>
        <Stars value={r.rating} />
      </div>
      {r.title && <h4 className="mt-3 font-display font-semibold">{r.title}</h4>}
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.content}</p>
      {(r.pros || r.cons) && (
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {lines(r.pros).length > 0 && (
            <ul className="space-y-1">
              {lines(r.pros).map((p) => (
                <li key={p} className="flex gap-1.5 text-emerald-800">
                  <span>＋</span>
                  {p}
                </li>
              ))}
            </ul>
          )}
          {lines(r.cons).length > 0 && (
            <ul className="space-y-1">
              {lines(r.cons).map((p) => (
                <li key={p} className="flex gap-1.5 text-rose-800">
                  <span>－</span>
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {r.images.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {r.images.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="Ảnh thực tế từ khách hàng" className="size-20 rounded-xl object-cover" />
            </a>
          ))}
        </div>
      )}
      {r.admin_reply && (
        <div className="mt-3 rounded-xl bg-primary-tint p-3 text-sm">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-primary">
            <MessageSquareReply className="size-3.5" /> Phản hồi từ YUKITECH
          </p>
          <p className="text-muted">{r.admin_reply}</p>
        </div>
      )}
      <div className="mt-3">
        <HelpfulButton reviewId={r.id} count={r.helpful_count} />
      </div>
    </article>
  );
}

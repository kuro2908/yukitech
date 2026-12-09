import Link from "next/link";
import Form from "next/form";
import { Check, EyeOff, ImageIcon, MessageSquareReply, RotateCcw, Search, ThumbsUp } from "lucide-react";
import { getDb } from "@/lib/db";
import { REVIEW_STATUS, fmtDate, lines } from "@/lib/format";
import { moderateReviewAction, replyReviewAction } from "@/app/actions/admin";
import { ActionButton, AdminForm, Modal } from "@/components/admin/admin-ui";
import { EmptyState, Pagination, Stars, cx } from "@/components/ui";

export const metadata = { title: "Kiểm duyệt đánh giá" };
const PER = 10;

type SP = { status?: string; star?: string; q?: string; img?: string; page?: string };

export default async function AdminReviews({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const status = sp.status && REVIEW_STATUS[sp.status] ? sp.status : sp.status === "all" ? "" : sp.status === undefined ? "pending" : "";
  const db = getDb();
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (sp.q) {
    where.push("(p.name LIKE ? OR u.full_name LIKE ? OR r.title LIKE ? OR r.content LIKE ?)");
    args.push(...Array(4).fill(`%${sp.q.trim()}%`));
  }
  if (Number(sp.star) >= 1 && Number(sp.star) <= 5) {
    where.push("r.rating = ?");
    args.push(Number(sp.star));
  }
  if (sp.img === "1") where.push("EXISTS (SELECT 1 FROM review_images ri WHERE ri.review_id = r.id)");
  const join = "FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id";
  const baseW = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const counts = Object.fromEntries((db.prepare(`SELECT r.status, COUNT(*) AS n ${join} ${baseW} GROUP BY r.status`).all(...args) as { status: string; n: number }[]).map((x) => [x.status, x.n]));
  const all = Object.values(counts).reduce((a: number, b) => a + (b as number), 0);
  const w2 = status ? [...where, "r.status = ?"] : where;
  const a2 = status ? [...args, status] : args;
  const W = w2.length ? `WHERE ${w2.join(" AND ")}` : "";
  const total = (db.prepare(`SELECT COUNT(*) AS n ${join} ${W}`).get(...a2) as { n: number }).n;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const rows = db
    .prepare(
      `SELECT r.*, u.full_name, u.email, p.name AS product, p.slug,
        EXISTS (SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.user_id = r.user_id AND oi.product_id = r.product_id AND o.status = 'delivered') AS verified
       ${join} ${W} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...a2, PER, (page - 1) * PER) as {
    id: number;
    rating: number;
    title: string | null;
    content: string;
    pros: string | null;
    cons: string | null;
    usage_time: string | null;
    status: string;
    admin_reply: string | null;
    helpful_count: number;
    created_at: string;
    full_name: string;
    email: string;
    product: string;
    slug: string;
    verified: number;
  }[];
  const imgs = rows.length
    ? (db.prepare(`SELECT review_id, url FROM review_images WHERE review_id IN (${rows.map(() => "?").join(",")})`).all(...rows.map((r) => r.id)) as { review_id: number; url: string }[])
    : [];
  const tabs: [string, string, number][] = [
    ["pending", "Chờ duyệt", counts.pending ?? 0],
    ["approved", "Đã duyệt", counts.approved ?? 0],
    ["hidden", "Đã ẩn", counts.hidden ?? 0],
    ["all", "Tất cả", all],
  ];
  const href = (extra: Partial<SP>) => `/admin/danh-gia?${new URLSearchParams(Object.entries({ ...sp, page: undefined, ...extra }).filter(([, v]) => v) as [string, string][])}`;
  const current = status || "all";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Kiểm duyệt đánh giá</h1>
        <p className="text-sm text-muted">Chỉ đánh giá “Đã duyệt” mới hiển thị và được tính vào điểm trung bình của sản phẩm.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([k, l, n]) => (
          <Link key={k} href={href({ status: k })} className={cx("chip", current === k && "border-primary bg-primary text-white")}>
            {l} <span className="opacity-70">{n}</span>
          </Link>
        ))}
      </div>
      <Form action="/admin/danh-gia" className="card flex flex-wrap items-end gap-3 p-4">
        <input type="hidden" name="status" value={current} />
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="q">Tìm kiếm</label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input id="q" name="q" defaultValue={sp.q} placeholder="Sản phẩm, người viết, nội dung…" className="input pl-9" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="star">Số sao</label>
          <select id="star" name="star" defaultValue={sp.star ?? ""} className="input">
            <option value="">Tất cả</option>
            {[5, 4, 3, 2, 1].map((s) => (
              <option key={s} value={s}>{s} sao</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm font-medium">
          <input type="checkbox" name="img" value="1" defaultChecked={sp.img === "1"} className="size-4 accent-primary" /> Có hình ảnh
        </label>
        <button className="btn-primary">Lọc</button>
      </Form>
      {rows.length === 0 ? (
        <EmptyState title={status === "pending" ? "Không còn đánh giá chờ duyệt 🎉" : "Không có đánh giá phù hợp"} desc="Thử đổi bộ lọc để xem các đánh giá khác." />
      ) : (
        <div className="space-y-4">
          {rows.map((r) => {
            const pics = imgs.filter((i) => i.review_id === r.id);
            return (
              <article key={r.id} className={cx("card p-5", r.status === "pending" && "border-amber-300")}>
                <div className="flex flex-wrap items-start gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">{r.full_name.split(" ").pop()?.[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <strong>{r.full_name}</strong>
                      <span className="text-xs text-subtle">{r.email}</span>
                      {r.verified ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Đã mua hàng</span> : null}
                    </p>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                      <Stars value={r.rating} size={13} /> {fmtDate(r.created_at, true)} ·
                      <Link href={`/san-pham/${r.slug}#danh-gia`} target="_blank" className="font-medium text-primary hover:underline">{r.product}</Link>
                      {r.usage_time && <>· Đã dùng {r.usage_time}</>}
                    </p>
                  </div>
                  <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", REVIEW_STATUS[r.status].tone)}>{REVIEW_STATUS[r.status].label}</span>
                </div>
                {r.title && <h3 className="mt-3 font-semibold">{r.title}</h3>}
                <p className="mt-1 text-sm text-muted">{r.content}</p>
                {(r.pros || r.cons) && (
                  <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                    {r.pros && (
                      <ul className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
                        {lines(r.pros).map((x) => <li key={x}>+ {x}</li>)}
                      </ul>
                    )}
                    {r.cons && (
                      <ul className="rounded-xl bg-rose-50 p-3 text-rose-900">
                        {lines(r.cons).map((x) => <li key={x}>− {x}</li>)}
                      </ul>
                    )}
                  </div>
                )}
                {pics.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pics.map((p) => (
                      <a key={p.url} href={p.url} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt="Ảnh đánh giá" className="size-20 rounded-lg border border-line object-cover" />
                      </a>
                    ))}
                  </div>
                )}
                {r.admin_reply && (
                  <p className="mt-3 rounded-xl border-l-4 border-primary bg-primary-tint p-3 text-sm">
                    <strong className="text-primary">Phản hồi của YUKITECH:</strong> {r.admin_reply}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <span className="mr-auto flex items-center gap-3 text-xs text-subtle">
                    <span className="flex items-center gap-1"><ThumbsUp className="size-3.5" /> {r.helpful_count} hữu ích</span>
                    {pics.length > 0 && <span className="flex items-center gap-1"><ImageIcon className="size-3.5" /> {pics.length} ảnh</span>}
                  </span>
                  {r.status !== "approved" && (
                    <ActionButton action={moderateReviewAction.bind(null, r.id, "approved")} className="btn-primary btn-sm">
                      <Check className="size-3.5" /> Duyệt
                    </ActionButton>
                  )}
                  {r.status !== "hidden" && (
                    <ActionButton action={moderateReviewAction.bind(null, r.id, "hidden")} className="btn btn-sm border border-line text-muted hover:bg-slate-50">
                      <EyeOff className="size-3.5" /> Ẩn
                    </ActionButton>
                  )}
                  {r.status !== "pending" && (
                    <ActionButton action={moderateReviewAction.bind(null, r.id, "pending")} className="btn-ghost btn-sm">
                      <RotateCcw className="size-3.5" /> Chờ duyệt lại
                    </ActionButton>
                  )}
                  <Modal title={`Phản hồi đánh giá của ${r.full_name}`} triggerClassName="btn-outline btn-sm" trigger={<><MessageSquareReply className="size-3.5" /> {r.admin_reply ? "Sửa phản hồi" : "Phản hồi"}</>}>
                    <AdminForm
                      action={replyReviewAction}
                      cols={1}
                      submitLabel="Gửi phản hồi"
                      fields={[
                        { name: "id", type: "hidden", value: r.id },
                        { name: "reply", label: "Nội dung phản hồi công khai", type: "textarea", rows: 4, value: r.admin_reply, placeholder: "Cảm ơn bạn đã chia sẻ trải nghiệm…", help: "Để trống và lưu để xóa phản hồi." },
                      ]}
                    />
                  </Modal>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Pagination page={page} pages={pages} makeHref={(p) => `${href({ status: current })}&page=${p}`} />
    </div>
  );
}

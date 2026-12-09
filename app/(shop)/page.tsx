import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  GitCompareArrows,
  Microscope,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Check,
} from "lucide-react";
import { featuredProducts, getCategories, getProduct, listProducts } from "@/lib/catalog";
import { readCompareIds } from "@/lib/cart";
import { getDb } from "@/lib/db";
import { ProductCard } from "@/components/product-card";
import { CategoryIcon, SectionHeading, Stars, cx } from "@/components/ui";
import { vnd } from "@/lib/format";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const categories = getCategories();
  const compareIds = await readCompareIds();
  const products = tab ? listProducts({ category: tab, sort: "rating", perPage: 4 }).items : featuredProducts(4);
  const db = getDb();
  const stats = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM reviews WHERE status='approved') AS reviews,
              (SELECT ROUND(100.0 * SUM(rating >= 4) / COUNT(*)) FROM reviews WHERE status='approved') AS positive,
              (SELECT COUNT(*) FROM products WHERE is_visible = 1) AS products`,
    )
    .get() as { reviews: number; positive: number; products: number };
  const testimonials = db
    .prepare(
      `SELECT r.id, r.rating, r.content, u.full_name, p.name AS product, p.slug FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id
       WHERE r.status = 'approved' AND r.rating = 5 ORDER BY r.helpful_count DESC LIMIT 3`,
    )
    .all() as { id: number; rating: number; content: string; full_name: string; product: string; slug: string }[];
  const a = getProduct({ slug: "yukitech-apex-wireless-4k" });
  const b = getProduct({ slug: "logitech-g-pro-x-superlight-2" });

  return (
    <>
      {/* HERO */}
      <section className="container-page pt-10 pb-8 text-center md:pt-14">
        <span className="eyebrow">
          <ShieldCheck className="size-3.5" /> Hệ thống thiết bị ngoại vi chuẩn chọn lọc {new Date().getFullYear()}
        </span>
        <h1 className="mt-5 text-4xl font-extrabold md:text-6xl">
          Smart Gear. <span className="text-primary">Clear Choice.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted md:text-lg">
          Chọn đúng thiết bị ngoại vi phù hợp với bàn tay, đôi tai và góc làm việc của bạn. Không còn phân vân trước hàng ngàn thông số kỹ thuật phức tạp.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/san-pham" className="btn-primary px-6 py-3">
            Khám phá sản phẩm <ArrowRight className="size-4" />
          </Link>
          <Link href="/tu-van" className="btn-outline px-6 py-3">
            <Sparkles className="size-4 text-primary" /> Trợ lý SmartChoice (AI)
          </Link>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <BadgeCheck className="size-4 text-primary" /> {stats.positive}% phản hồi tích cực
          </span>
          <span className="flex items-center gap-1.5">
            <RefreshCcw className="size-4 text-primary" /> Đổi mới trong 30 ngày
          </span>
          <span className="flex items-center gap-1.5">
            <Star className="size-4 text-primary" /> {stats.reviews}+ đánh giá đã kiểm duyệt
          </span>
          <span className="flex items-center gap-1.5">
            <Truck className="size-4 text-primary" /> Giao nhanh 2H nội thành
          </span>
        </div>
      </section>
      <section className="container-page">
        <div className="relative overflow-hidden rounded-3xl shadow-pop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-setup.png" alt="Góc làm việc công nghệ cao với màn hình siêu rộng, bàn phím cơ và chuột không dây" className="h-[280px] w-full object-cover md:h-[460px]" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-ink/80 to-transparent p-5 md:p-8">
            <div className="text-white">
              <p className="text-xs font-semibold tracking-wider uppercase opacity-80">Concept setup 2025</p>
              <p className="font-display text-xl font-bold md:text-2xl">Tối giản đơn sắc – Tối đa năng suất</p>
            </div>
            <Link href="/san-pham" className="btn bg-white text-ink hover:bg-primary-tint">
              Xem trọn bộ combo <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* BA TRỤ CỘT */}
      <section className="container-page mt-20">
        <SectionHeading
          center
          eyebrow="Tại sao chọn YUKITECH?"
          title="Ba trụ cột đảm bảo quyết định mua sắm đúng đắn"
          desc="Chúng tôi không chỉ bán thiết bị, chúng tôi thẩm định kỹ thuật và giúp bạn hiểu rõ những gì mình cần."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Microscope,
              tag: "Chuẩn kiểm nghiệm",
              title: "Đánh giá khách quan (Real-Lab Reviews)",
              desc: "Mọi sản phẩm trước khi lên kệ đều được đo lại thông số. Đánh giá của khách được kiểm duyệt, chỉ tính vào điểm trung bình sau khi duyệt.",
              href: "/san-pham?sort=rating",
              cta: "Khám phá Lab Review",
            },
            {
              icon: GitCompareArrows,
              tag: "Đối chiếu trực quan",
              title: "Công cụ so sánh đa chiều (Side-by-Side Matrix)",
              desc: "Đặt 2–4 thiết bị cùng loại lên một bảng. Hệ thống tự làm nổi bật điểm khác biệt và thông số vượt trội.",
              href: "/so-sanh",
              cta: "Dùng thử bảng so sánh",
            },
            {
              icon: Sparkles,
              tag: "AI-trợ lý tư vấn",
              title: "Trợ lý SmartChoice (Form-Fit Assistant)",
              desc: "Trả lời 4 câu hỏi về thiết bị, mục đích, ngân sách và ưu tiên. Nhận Top 3 gợi ý kèm % phù hợp, lý do và lưu ý.",
              href: "/tu-van",
              cta: "Bắt đầu tư vấn ngay",
            },
          ].map((c) => (
            <div key={c.title} className="card flex flex-col p-6">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <c.icon className="size-6" />
              </span>
              <p className="mt-5 text-[11px] font-bold tracking-wider text-primary uppercase">{c.tag}</p>
              <h3 className="mt-1 text-lg font-bold">{c.title}</h3>
              <p className="mt-2 flex-1 text-sm text-muted">{c.desc}</p>
              <Link href={c.href} className="mt-5 flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                {c.cta} <ArrowRight className="size-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* DANH MỤC */}
      <section className="container-page mt-20">
        <SectionHeading
          eyebrow="Hệ sinh thái gear"
          title="Danh mục thiết bị tuyển chọn"
          action={
            <Link href="/san-pham" className="link text-sm">
              Xem tất cả danh mục →
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/danh-muc/${c.slug}`} className="card group flex flex-col items-center p-6 text-center transition hover:border-primary">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-tint text-primary transition group-hover:bg-primary group-hover:text-white">
                <CategoryIcon icon={c.icon} className="size-7" />
              </span>
              <span className="mt-3 font-display font-semibold">{c.name}</span>
              <span className="mt-1 text-xs text-subtle">{c.product_count} sản phẩm</span>
            </Link>
          ))}
        </div>
      </section>

      {/* SẢN PHẨM NỔI BẬT */}
      <section className="container-page mt-20">
        <SectionHeading
          eyebrow="Top Lab Test chọn 2025"
          title="Thiết bị nổi bật được đánh giá cao nhất"
          action={
            <div className="flex flex-wrap gap-1.5">
              <Link href="/" scroll={false} className={cx("chip", !tab && "border-primary bg-primary text-white")}>
                Tất cả
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`/?tab=${c.slug}`} scroll={false} className={cx("chip", tab === c.slug && "border-primary bg-primary text-white")}>
                  {c.name}
                </Link>
              ))}
            </div>
          }
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} inCompare={compareIds.includes(p.id)} />
          ))}
        </div>
      </section>

      {/* SO SÁNH NHANH */}
      {a && b && (
        <section className="container-page mt-20">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-4 p-6 md:p-8">
              <div>
                <span className="eyebrow">Minh bạch tuyệt đối</span>
                <h2 className="mt-2 text-2xl font-bold">Bạn đang phân vân? So sánh đối chiếu 1-chạm</h2>
                <p className="mt-1 text-sm text-muted">YUKITECH không giấu thông số. So sánh trực tiếp từng chi tiết kỹ thuật cốt lõi.</p>
              </div>
              <Link href={`/so-sanh?ids=${a.id},${b.id}`} className="btn-primary">
                Mở bảng so sánh đầy đủ <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th>Tiêu chí kỹ thuật (Lab Test)</th>
                    <th className="text-primary!">{a.name.replace("Chuột ", "")}</th>
                    <th>{b.name.replace("Chuột ", "")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-muted">Giá bán</td>
                    <td className="font-semibold text-primary">{vnd(a.price)}</td>
                    <td>{vnd(b.price)}</td>
                  </tr>
                  {a.specs
                    .filter((s) => ["weight", "sensor", "polling", "switch", "battery"].includes(s.key))
                    .map((s) => {
                      const other = b.specs.find((x) => x.key === s.key);
                      return (
                        <tr key={s.key}>
                          <td className="text-muted">{s.label}</td>
                          <td className="font-semibold">
                            <span className="inline-flex items-center gap-1.5">
                              <Check className="size-4 text-success" /> {s.value} {s.unit}
                            </span>
                          </td>
                          <td className="text-muted">
                            {other?.value ?? "—"} {other?.value ? other.unit : ""}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* SMARTCHOICE */}
      <section className="container-page mt-20">
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1c30] to-[#0f3150] p-8 text-white md:grid-cols-2 md:p-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider uppercase">
              <Sparkles className="size-3.5" /> Thuật toán khớp thiết bị SmartChoice
            </span>
            <h2 className="mt-4 text-3xl font-bold md:text-4xl">Chọn đúng gear ngay từ lần đầu tiên</h2>
            <p className="mt-3 text-white/75">
              80% người mua chuột hoặc phím có cảm giác không hợp tay sau một tuần. Hãy để SmartChoice phân tích nhu cầu, ngân sách và ưu tiên của bạn để đề xuất
              cấu hình chuẩn xác.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-white/80">
              <span className="flex items-center gap-1.5">
                <ClipboardCheck className="size-4" /> 4 bước, chưa tới 1 phút
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="size-4" /> Top 3 kèm lý do & lưu ý
              </span>
            </div>
            <Link href="/tu-van" className="btn mt-7 bg-white text-ink hover:bg-primary-tint">
              Bắt đầu kiểm tra 60 giây (miễn phí) <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="rounded-2xl bg-white p-5 text-ink shadow-pop">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold tracking-wide text-primary uppercase">Trợ lý cấu hình nhanh</span>
              <span className="text-subtle">Bước 2/4</span>
            </div>
            <p className="mt-3 text-sm font-semibold">Mục đích sử dụng chính của bạn?</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {["Gaming thi đấu", "Văn phòng", "Đồ họa", "Học tập"].map((x, i) => (
                <span key={x} className={cx("rounded-xl border px-3 py-2", i === 0 ? "border-primary bg-primary-soft font-semibold text-primary" : "border-line")}>
                  {x}
                </span>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-primary-tint p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/products/apex-wireless-4k.png" alt="" className="size-12 rounded-lg object-cover" />
              <div className="flex-1 text-xs">
                <p className="font-bold text-primary">98% tương thích</p>
                <p className="font-semibold">YUKITECH Apex Wireless 4K</p>
              </div>
              <span className="text-xs font-semibold text-primary">Xem →</span>
            </div>
          </div>
        </div>
      </section>

      {/* KHÁCH HÀNG NÓI GÌ */}
      <section className="container-page mt-20">
        <SectionHeading center eyebrow="Cộng đồng khách hàng" title="Được tin chọn bởi hàng ngàn chuyên gia & gamer" />
        <div className="grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.id} className="card flex flex-col p-6">
              <Stars value={t.rating} />
              <blockquote className="mt-3 flex-1 text-sm text-muted">“{t.content}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                  {t.full_name
                    .split(" ")
                    .slice(-2)
                    .map((w) => w[0])
                    .join("")}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{t.full_name}</span>
                  <Link href={`/san-pham/${t.slug}`} className="block text-xs text-subtle hover:text-primary">
                    Đã mua {t.product}
                  </Link>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page mt-20">
        <div className="rounded-3xl bg-primary px-6 py-12 text-center text-white md:py-16">
          <h2 className="text-3xl font-bold md:text-4xl">Sẵn sàng nâng cấp trải nghiệm setup của bạn?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">Nhận tư vấn chọn gear chính xác theo đúng ngân sách và góc làm việc của bạn tại YUKITECH.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/san-pham" className="btn bg-white text-primary hover:bg-primary-tint">
              Tìm thiết bị phù hợp ngay
            </Link>
            <Link href="/tu-van" className="btn border border-white/40 text-white hover:bg-white/10">
              <Sparkles className="size-4" /> Chat với chuyên viên SmartChoice
            </Link>
          </div>
          <p className="mt-6 text-xs text-white/70">Giao nhanh 2H nội thành · Đổi mới 30 ngày · Trả góp 0%</p>
        </div>
      </section>
    </>
  );
}

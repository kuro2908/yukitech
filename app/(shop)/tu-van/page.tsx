import Link from "next/link";
import { ArrowRight, Brain, ClipboardList, Gauge, ListChecks, Scale, ShieldCheck, Sparkles, Wallet, Target } from "lucide-react";
import { getAdvisorQuestions } from "@/lib/advisor";
import { getDb } from "@/lib/db";
import { CategoryIcon, SectionHeading } from "@/components/ui";

export const metadata = { title: "Tư vấn SmartChoice" };

export default function AdvisorLanding() {
  const device = getAdvisorQuestions().find((q) => q.step === 1);
  const icons: Record<string, string> = { chuot: "mouse", "ban-phim": "keyboard", "tai-nghe": "headphones", "man-hinh": "monitor" };
  const { n } = getDb().prepare("SELECT COUNT(*) AS n FROM products WHERE is_visible = 1").get() as { n: number };
  return (
    <div>
      <section className="bg-gradient-to-br from-[#0b1c30] via-[#0f3150] to-primary text-white">
        <div className="container-page grid items-center gap-10 py-16 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider uppercase">
              <Sparkles className="size-3.5" /> Thuật toán SmartChoice v4
            </span>
            <h1 className="mt-4 text-4xl leading-tight font-extrabold md:text-5xl">Tìm đúng thiết bị cho bạn chỉ sau 4 câu hỏi</h1>
            <p className="mt-4 max-w-xl text-white/75">
              Trả lời về loại thiết bị, mục đích, ngân sách và ưu tiên. SmartChoice so khớp trọng số với {n} sản phẩm đã qua kiểm định, trả về Top 3 kèm % phù hợp, lý do và lưu ý.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/tu-van/bat-dau" className="btn bg-white px-6 py-3 text-ink hover:bg-primary-tint">
                Bắt đầu tư vấn miễn phí <ArrowRight className="size-4" />
              </Link>
              <Link href="/so-sanh" className="btn border border-white/40 px-6 py-3 text-white hover:bg-white/10">
                Tự so sánh thông số
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-white/80">
              <span className="flex items-center gap-1.5"><Gauge className="size-4" /> Dưới 60 giây</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="size-4" /> Không cần đăng nhập</span>
              <span className="flex items-center gap-1.5"><ListChecks className="size-4" /> Giải thích lý do rõ ràng</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {device?.options.map((o) => (
              <Link key={o.id} href={`/tu-van/bat-dau?device=${o.id}`} className="rounded-2xl bg-white/10 p-5 backdrop-blur transition hover:bg-white/20">
                <CategoryIcon icon={icons[o.value ?? ""] ?? "box"} className="size-8" />
                <p className="mt-3 font-display text-lg font-bold">{o.label}</p>
                <p className="mt-1 text-xs text-white/70">{o.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page mt-16">
        <SectionHeading center eyebrow="Quy trình 4 bước" title="SmartChoice hoạt động như thế nào?" desc="Mỗi bước tương ứng một nhóm tiêu chí được quản trị viên cấu hình trọng số." />
        <div className="grid gap-5 md:grid-cols-4">
          {[
            { icon: ClipboardList, t: "1. Chọn thiết bị", d: "Chuột, bàn phím, tai nghe hoặc màn hình." },
            { icon: Target, t: "2. Mục đích", d: "Gaming, văn phòng, đồ họa hay học tập — chiếm phần lớn trọng số." },
            { icon: Wallet, t: "3. Ngân sách", d: "4 khoảng giá phổ biến theo khảo sát người dùng." },
            { icon: Scale, t: "4. Ưu tiên", d: "Tối đa 3 ưu tiên như siêu nhẹ, chống ồn, tần số quét cao." },
          ].map((s) => (
            <div key={s.t} className="card p-6">
              <s.icon className="size-8 text-primary" />
              <h3 className="mt-4 font-bold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted">{s.d}</p>
            </div>
          ))}
        </div>
        <div className="card mt-6 flex flex-wrap items-center gap-5 p-6">
          <Brain className="size-10 text-primary" />
          <div className="flex-1">
            <h3 className="font-bold">Minh bạch cách chấm điểm</h3>
            <p className="mt-1 text-sm text-muted">
              % phù hợp = 65% mức khớp tiêu chí (mục đích + ưu tiên) + 35% mức khớp ngân sách. Chỉ những sản phẩm đạt từ 70% trở lên mới được đề xuất; nếu không có, hệ thống gợi ý
              phương án gần nhất kèm giải thích và cách điều chỉnh.
            </p>
          </div>
          <Link href="/tu-van/bat-dau" className="btn-primary">
            Bắt đầu ngay <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

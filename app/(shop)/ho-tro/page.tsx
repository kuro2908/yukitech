import Link from "next/link";
import { CreditCard, FileText, Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";
import { BANK } from "@/lib/vietqr";
import { FREE_SHIP_THRESHOLD, SHIPPING_OPTIONS, vnd } from "@/lib/format";

export const metadata = { title: "Trung tâm hỗ trợ" };

const SECTIONS = [
  {
    id: "bao-hanh",
    icon: ShieldCheck,
    title: "Chính sách bảo hành",
    body: [
      "Tất cả sản phẩm tại YUKITECH là hàng chính hãng, được bảo hành theo thời hạn ghi trên trang sản phẩm (thông thường 12–36 tháng).",
      "Lỗi phần cứng do nhà sản xuất trong 30 ngày đầu: đổi mới ngay sản phẩm cùng loại.",
      "Mang sản phẩm kèm mã đơn hàng đến cửa hàng hoặc gửi qua đơn vị vận chuyển, YUKITECH chịu phí gửi bảo hành hai chiều.",
      "Không áp dụng bảo hành với hư hỏng do rơi vỡ, vào nước, cháy nổ do nguồn điện hoặc tự ý sửa chữa.",
    ],
  },
  {
    id: "doi-tra",
    icon: RotateCcw,
    title: "Đổi trả trong 7 ngày",
    body: [
      "Đổi trả miễn phí trong 7 ngày nếu sản phẩm còn nguyên hộp, đầy đủ phụ kiện và không trầy xước.",
      "Hoàn tiền qua chuyển khoản trong 1–3 ngày làm việc sau khi YUKITECH nhận lại hàng.",
      "Sản phẩm đã kích hoạt bản quyền phần mềm hoặc thuộc chương trình xả kho không áp dụng đổi trả theo nhu cầu.",
    ],
  },
  {
    id: "giao-hang",
    icon: Truck,
    title: "Giao hàng",
    body: [
      `${SHIPPING_OPTIONS.standard.label}: ${vnd(SHIPPING_OPTIONS.standard.fee)} – miễn phí cho đơn từ ${vnd(FREE_SHIP_THRESHOLD)}.`,
      `${SHIPPING_OPTIONS.express.label}: ${vnd(SHIPPING_OPTIONS.express.fee)}.`,
      "Bạn có thể theo dõi trạng thái đơn bất kỳ lúc nào tại trang Tra cứu đơn hàng bằng mã đơn và số điện thoại.",
    ],
  },
  {
    id: "thanh-toan",
    icon: CreditCard,
    title: "Phương thức thanh toán",
    body: [
      "Thanh toán khi nhận hàng (COD): kiểm tra hàng trước khi trả tiền.",
      `Chuyển khoản / quét VietQR: ${BANK.name} – STK ${BANK.account} – ${BANK.holder}. Nội dung chuyển khoản là mã đơn hàng.`,
      "Đơn chuyển khoản được xác nhận thủ công trong giờ làm việc; trạng thái thanh toán sẽ cập nhật trong trang đơn hàng.",
    ],
  },
  {
    id: "dieu-khoan",
    icon: FileText,
    title: "Điều khoản & bảo mật",
    body: [
      "Thông tin cá nhân chỉ dùng để xử lý đơn hàng, giao hàng và chăm sóc khách hàng; không chia sẻ cho bên thứ ba vì mục đích quảng cáo.",
      "Mật khẩu được mã hóa một chiều (scrypt). Bạn có thể đổi mật khẩu bất kỳ lúc nào trong trang Tài khoản.",
      "Đánh giá sản phẩm được kiểm duyệt trước khi hiển thị; YUKITECH có quyền ẩn nội dung spam, phản cảm hoặc sai sự thật.",
    ],
  },
];

export default function SupportPage() {
  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Hỗ trợ" }]} />
      <div className="mt-4 rounded-3xl bg-gradient-to-br from-primary to-primary-hover p-8 text-white md:p-12">
        <Headphones className="size-10" />
        <h1 className="mt-4 text-3xl font-bold text-white md:text-4xl">Trung tâm hỗ trợ YUKITECH</h1>
        <p className="mt-2 max-w-2xl text-white/80">Hotline 1900 6868 (8:00 – 21:00 mỗi ngày) · Email hotro@yukitech.vn</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium hover:bg-white/25">
              {s.title}
            </a>
          ))}
          <Link href="/tra-cuu-don-hang" className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-primary">Tra cứu đơn hàng</Link>
        </div>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="card scroll-mt-40 p-6">
            <h2 className="flex items-center gap-3 font-display text-xl font-bold">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <s.icon className="size-5" />
              </span>
              {s.title}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted marker:text-primary">
              {s.body.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

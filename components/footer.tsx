import Link from "next/link";

const COLS = [
  {
    title: "Danh mục thiết bị",
    links: [
      ["Chuột gaming & văn phòng", "/danh-muc/chuot"],
      ["Bàn phím cơ custom", "/danh-muc/ban-phim"],
      ["Tai nghe gaming & Hi-Res", "/danh-muc/tai-nghe"],
      ["Màn hình đồ họa 4K", "/danh-muc/man-hinh"],
    ],
  },
  {
    title: "Công cụ độc quyền",
    links: [
      ["YUKITECH SmartChoice", "/tu-van"],
      ["So sánh thông số 1-1", "/so-sanh"],
      ["Tra cứu đơn hàng", "/tra-cuu-don-hang"],
      ["Tất cả sản phẩm", "/san-pham"],
    ],
  },
  {
    title: "Hỗ trợ & chính sách",
    links: [
      ["Chính sách bảo hành 24T", "/ho-tro#bao-hanh"],
      ["Đổi mới trong 30 ngày", "/ho-tro#doi-tra"],
      ["Giao hàng hỏa tốc 2 giờ", "/ho-tro#giao-hang"],
      ["Phương thức thanh toán", "/ho-tro#thanh-toan"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <p className="font-display text-xl font-bold text-primary">YUKITECH</p>
          <p className="mt-3 text-sm text-muted">
            Nền tảng mua sắm thiết bị ngoại vi và phần cứng công nghệ chọn lọc. Chuẩn kỹ thuật, tư vấn chính xác bằng dữ liệu và trí tuệ nhân tạo.
          </p>
          <p className="mt-4 text-xs text-subtle">Tổng đài tư vấn: 1900 8899</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="mb-3 font-display text-sm font-bold">{c.title}</p>
            <ul className="space-y-2 text-sm text-muted">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-primary">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="mb-3 font-display text-sm font-bold">Ưu đãi độc quyền</p>
          <p className="text-sm text-muted">Đăng ký nhận báo giá dự án và ưu đãi flash sale thiết bị ngoại vi hằng tuần.</p>
          <form className="mt-3 flex gap-2" action="/ho-tro">
            <input type="email" name="email" placeholder="Email của bạn..." className="input" aria-label="Email nhận ưu đãi" />
            <button className="btn-primary px-4">Gửi</button>
          </form>
          <p className="mt-4 text-xs text-subtle">Cổng thanh toán an toàn</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["VISA", "MasterCard", "MoMo", "VietQR", "COD"].map((p) => (
              <span key={p} className="rounded-md border border-line px-2 py-1 text-[11px] font-semibold text-muted">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-subtle">
          <p>© {new Date().getFullYear()} YUKITECH. All rights reserved. Smart Gear. Clear Choice.</p>
          <p>Website TMĐT thiết bị ngoại vi máy tính · Khóa luận tốt nghiệp</p>
        </div>
      </div>
    </footer>
  );
}

import { BadgeCheck, GitCompareArrows, Sparkles, Star } from "lucide-react";

export function AuthShell({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="container-page pt-8">
      <div className="card grid overflow-hidden lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-[#0b1c30] to-primary p-10 text-white lg:flex">
          <div>
            <p className="font-display text-2xl font-bold">YUKITECH</p>
            <p className="mt-1 text-xs tracking-[0.12em] text-white/70 uppercase">Smart Gear. Clear Choice.</p>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Thành viên YUKITECH được gì?</h2>
            <ul className="mt-6 space-y-4 text-white/85">
              <li className="flex gap-3"><Star className="size-5 shrink-0" /> Gửi đánh giá kèm ảnh thực tế, nhận huy hiệu “Đã mua tại YUKITECH”.</li>
              <li className="flex gap-3"><Sparkles className="size-5 shrink-0" /> Lưu kết quả tư vấn SmartChoice để xem lại bất cứ lúc nào.</li>
              <li className="flex gap-3"><GitCompareArrows className="size-5 shrink-0" /> Theo dõi đơn hàng realtime, lịch sử mua và địa chỉ giao mặc định.</li>
              <li className="flex gap-3"><BadgeCheck className="size-5 shrink-0" /> Bảo hành điện tử 24 tháng, đổi mới trong 30 ngày.</li>
            </ul>
          </div>
          <p className="text-xs text-white/60">Hotline hỗ trợ 1900 8899 · 8:00 – 22:00</p>
        </div>
        <div className="p-6 md:p-10">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-muted">{desc}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

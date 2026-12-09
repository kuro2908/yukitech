import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getProduct } from "@/lib/catalog";

export const metadata = { title: "Gửi đánh giá thành công" };

export default async function ReviewSuccess({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProduct({ slug: (await params).slug });
  return (
    <div className="container-page max-w-xl pt-16">
      <div className="card flex flex-col items-center p-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-success">
          <CheckCircle2 className="size-9" />
        </span>
        <h1 className="mt-5 text-2xl font-bold">Cảm ơn bạn đã gửi đánh giá!</h1>
        <p className="mt-2 text-muted">
          Đánh giá cho <strong className="text-ink">{p?.name}</strong> đang ở trạng thái <strong className="text-amber-700">Chờ duyệt</strong>. Sau khi được quản trị viên
          duyệt, đánh giá sẽ hiển thị công khai và được tính vào điểm trung bình.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {p && (
            <Link href={`/san-pham/${p.slug}`} className="btn-outline">
              Quay lại sản phẩm
            </Link>
          )}
          <Link href="/tai-khoan/danh-gia" className="btn-primary">
            Xem đánh giá của tôi
          </Link>
        </div>
      </div>
    </div>
  );
}

import { notFound } from "next/navigation";
import { getProduct } from "@/lib/catalog";
import { requireUser } from "@/lib/auth";
import { Breadcrumbs, Notice, ProductImage } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";

export const metadata = { title: "Viết đánh giá" };

export default async function WriteReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireUser(`/san-pham/${slug}/danh-gia/viet`);
  const p = getProduct({ slug });
  if (!p) notFound();
  return (
    <div className="container-page max-w-3xl pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: p.name, href: `/san-pham/${p.slug}` }, { label: "Viết đánh giá" }]} />
      <div className="card p-6 md:p-8">
        <div className="mb-6 flex items-center gap-4">
          <ProductImage src={p.image} alt={p.name} className="size-20 rounded-xl" />
          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Viết đánh giá cho</p>
            <h1 className="text-xl font-bold">{p.name}</h1>
          </div>
        </div>
        <div className="mb-6">
          <Notice tone="info">Đánh giá trung thực giúp hàng ngàn người chọn đúng thiết bị. Nội dung sẽ được kiểm duyệt trước khi hiển thị công khai.</Notice>
        </div>
        <ReviewForm productId={p.id} productName={p.name} />
      </div>
    </div>
  );
}

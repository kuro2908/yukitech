import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { getBrands, getCategories } from "@/lib/catalog";
import { saveBrandAction, saveCategoryAction, toggleBrandAction, toggleCategoryAction } from "@/app/actions/admin";
import { ActionButton, AdminForm, Modal, type Field } from "@/components/admin/admin-ui";
import { CATEGORY_ICONS, CategoryIcon, cx } from "@/components/ui";
import type { Brand, Category } from "@/lib/catalog";

export const metadata = { title: "Danh mục & thương hiệu" };

const iconOptions = Object.keys(CATEGORY_ICONS).map((k) => ({ value: k, label: k }));

const catFields = (c?: Category): Field[] => [
  { name: "id", type: "hidden", value: c?.id ?? "" },
  { name: "name", label: "Tên danh mục", value: c?.name, required: true },
  { name: "slug", label: "Slug", value: c?.slug, help: "Để trống để tự tạo" },
  { name: "icon", label: "Biểu tượng", type: "select", value: c?.icon ?? "mouse", options: iconOptions },
  { name: "sort", label: "Thứ tự", type: "number", value: c?.sort ?? 0 },
  { name: "description", label: "Mô tả", type: "textarea", value: c?.description, span: 2 },
  { name: "is_visible", label: "Hiển thị trên cửa hàng", type: "checkbox", value: c ? !!c.is_visible : true, span: 2 },
];

const brandFields = (b?: Brand): Field[] => [
  { name: "id", type: "hidden", value: b?.id ?? "" },
  { name: "name", label: "Tên thương hiệu", value: b?.name, required: true },
  { name: "country", label: "Quốc gia", value: b?.country, placeholder: "VD: Thụy Sĩ" },
  { name: "slug", label: "Slug", value: b?.slug, help: "Để trống để tự tạo" },
  { name: "is_visible", label: "Đang hợp tác (hiển thị)", type: "checkbox", value: b ? !!b.is_visible : true },
];

export default function CategoriesPage() {
  const cats = getCategories(true);
  const brands = getBrands(true);
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Danh mục thiết bị</h1>
            <p className="text-sm text-muted">Ẩn danh mục sẽ ẩn toàn bộ menu và trang danh mục khỏi cửa hàng.</p>
          </div>
          <Modal title="Thêm danh mục" triggerClassName="btn-primary" trigger={<><Plus className="size-4" /> Thêm danh mục</>}>
            <AdminForm action={saveCategoryAction} fields={catFields()} submitLabel="Thêm danh mục" reset />
          </Modal>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cats.map((c) => (
            <div key={c.id} className={cx("card p-5", !c.is_visible && "opacity-60")}>
              <div className="flex items-start justify-between">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <CategoryIcon icon={c.icon} className="size-6" />
                </span>
                <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.is_visible ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700")}>
                  {c.is_visible ? "Hiển thị" : "Đang ẩn"}
                </span>
              </div>
              <h3 className="mt-3 font-display text-lg font-bold">{c.name}</h3>
              <p className="text-xs text-subtle">/{c.slug} · {c.product_count ?? 0} sản phẩm</p>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{c.description}</p>
              <div className="mt-4 flex gap-2">
                <Modal title={`Sửa danh mục: ${c.name}`} triggerClassName="btn-outline btn-sm" trigger={<><Pencil className="size-3.5" /> Sửa</>}>
                  <AdminForm action={saveCategoryAction} fields={catFields(c)} />
                </Modal>
                <ActionButton action={toggleCategoryAction.bind(null, c.id)} className="btn-ghost btn-sm">
                  {c.is_visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />} {c.is_visible ? "Ẩn" : "Hiện"}
                </ActionButton>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Thương hiệu</h2>
            <p className="text-sm text-muted">Thương hiệu bị ẩn sẽ không xuất hiện trong bộ lọc của khách hàng.</p>
          </div>
          <Modal title="Thêm thương hiệu" triggerClassName="btn-primary" trigger={<><Plus className="size-4" /> Thêm thương hiệu</>}>
            <AdminForm action={saveBrandAction} fields={brandFields()} submitLabel="Thêm thương hiệu" reset />
          </Modal>
        </div>
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Thương hiệu</th>
                <th>Quốc gia</th>
                <th className="text-center">Sản phẩm</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id}>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-primary-tint font-display font-bold text-primary">{b.name[0]}</span>
                      <span>
                        <span className="font-semibold">{b.name}</span>
                        <span className="block text-xs text-subtle">/{b.slug}</span>
                      </span>
                    </span>
                  </td>
                  <td>{b.country ?? "—"}</td>
                  <td className="text-center">{b.product_count ?? 0}</td>
                  <td>
                    <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", b.is_visible ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700")}>
                      {b.is_visible ? "Hiển thị" : "Đang ẩn"}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <Modal title={`Sửa thương hiệu: ${b.name}`} triggerClassName="btn-outline btn-sm" trigger={<><Pencil className="size-3.5" /> Sửa</>}>
                        <AdminForm action={saveBrandAction} fields={brandFields(b)} />
                      </Modal>
                      <ActionButton action={toggleBrandAction.bind(null, b.id)} className="btn-ghost btn-sm">
                        {b.is_visible ? "Ẩn" : "Hiện"}
                      </ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

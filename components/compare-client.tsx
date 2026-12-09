"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { replaceCompareAction, setCompareAction, toggleCompareAction } from "@/app/actions/shop";
import { useToast } from "./toast";

export function SyncCompare({ ids }: { ids: number[] }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setCompareAction(ids).then(() => router.replace("/so-sanh", { scroll: false }));
  }, [ids, router]);
  return (
    <div className="container-page flex items-center justify-center gap-2 py-24 text-muted">
      <Loader2 className="size-5 animate-spin" /> Đang tải bảng so sánh...
    </div>
  );
}

export function ReplaceSelect({ currentId, options }: { currentId: number; options: { id: number; name: string }[] }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!options.length) return null;
  return (
    <select
      aria-label="Thay thế sản phẩm"
      disabled={pending}
      defaultValue=""
      className="input py-1.5 text-xs"
      onChange={(e) => {
        const id = Number(e.target.value);
        if (id) start(async () => toast(await replaceCompareAction(currentId, id)));
      }}
    >
      <option value="">⇄ Thay thế bằng...</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}

export function RemoveCompare({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button disabled={pending} onClick={() => start(async () => toast(await toggleCompareAction(id)))} className="btn btn-sm text-danger hover:bg-rose-50">
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Xóa
    </button>
  );
}

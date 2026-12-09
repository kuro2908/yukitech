"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { saveAdvisorResultAction } from "@/app/actions/shop";
import { useToast } from "./toast";

export function SaveAdvisorButton({ loggedIn, query, summary, topProductId }: { loggedIn: boolean; query: string; summary: string; topProductId: number | null }) {
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!loggedIn)
    return (
      <Link href={`/dang-nhap?next=${encodeURIComponent("/tu-van/ket-qua?" + query)}`} className="btn-outline">
        <Bookmark className="size-4" /> Đăng nhập để lưu kết quả
      </Link>
    );
  return (
    <button
      disabled={saved || pending}
      className="btn-outline"
      onClick={() =>
        start(async () => {
          const r = await saveAdvisorResultAction(query, summary, topProductId);
          toast(r);
          if (r.ok) setSaved(true);
        })
      }
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <BookmarkCheck className="size-4 text-success" /> : <Bookmark className="size-4" />}
      {saved ? "Đã lưu vào tài khoản" : "Lưu kết quả tư vấn"}
    </button>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import { vnd } from "@/lib/format";

type Item = { slug: string; name: string; price: number; image: string | null; category: string };

const POPULAR = ["Chuột siêu nhẹ", "Bàn phím gasket", "Tai nghe chống ồn", "Màn hình 4K"];

export function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => {
          setItems(d.items);
          setActive(-1);
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const submit = (term: string) => {
    setOpen(false);
    router.push(term.trim() ? `/san-pham?q=${encodeURIComponent(term.trim())}` : "/san-pham");
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && items[active]) router.push(`/san-pham/${items[active].slug}`);
          else submit(q);
          setOpen(false);
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Tìm chuột DPI cao, switch linear, tai nghe chống ồn..."
          aria-label="Tìm kiếm sản phẩm"
          className="h-11 w-full rounded-full border border-transparent bg-primary-tint pr-16 pl-12 text-sm outline-none transition placeholder:text-subtle focus:border-primary/40 focus:bg-white focus:ring-4 focus:ring-primary/10"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-outline bg-primary-soft px-2 py-0.5 text-xs text-muted md:block">
          ⌘K
        </kbd>
      </form>
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
          {q.trim() === "" ? (
            <div className="p-4">
              <p className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">Tìm kiếm phổ biến</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((p) => (
                  <button key={p} type="button" className="chip hover:border-primary hover:text-primary" onClick={() => submit(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="p-4 text-sm text-muted">
              Không có gợi ý cho “{q}”. Nhấn Enter để tìm trong toàn bộ sản phẩm.
            </div>
          ) : (
            <ul>
              {items.map((it, i) => (
                <li key={it.slug}>
                  <Link
                    href={`/san-pham/${it.slug}`}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 hover:bg-primary-tint ${i === active ? "bg-primary-tint" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image ?? ""} alt="" className="size-11 rounded-lg bg-primary-tint object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{it.name}</p>
                      <p className="text-xs text-subtle">{it.category}</p>
                    </div>
                    <span className="text-sm font-semibold">{vnd(it.price)}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => submit(q)} className="flex w-full items-center justify-between border-t border-line px-4 py-3 text-sm font-semibold text-primary hover:bg-primary-tint">
                  Xem tất cả kết quả cho “{q}” <ArrowRight className="size-4" />
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

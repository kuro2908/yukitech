"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="no-scrollbar flex h-12 items-stretch overflow-x-auto">
      {links.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href.split("?")[0]);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cx(
              "flex items-center border-b-2 px-4 font-display text-sm font-semibold whitespace-nowrap transition-colors",
              active ? "border-primary text-primary" : "border-transparent text-muted hover:text-primary",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

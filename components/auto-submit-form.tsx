"use client";

import Form from "next/form";
import { useRef } from "react";

/** Form GET tự gửi khi người dùng thay đổi bộ lọc (điều hướng phía client). */
export function AutoSubmitForm({ action, children, className }: { action: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <Form
      ref={ref}
      action={action}
      scroll={false}
      className={className}
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (t instanceof HTMLInputElement && (t.type === "number" || t.type === "text")) return;
        ref.current?.requestSubmit();
      }}
    >
      {children}
    </Form>
  );
}

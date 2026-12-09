import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

export const metadata: Metadata = {
  title: { default: "YUKITECH – Smart Gear. Clear Choice.", template: "%s | YUKITECH" },
  description: "Website thương mại điện tử thiết bị ngoại vi máy tính: đánh giá thực tế, so sánh trực quan, tư vấn SmartChoice theo nhu cầu.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

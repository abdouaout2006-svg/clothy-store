import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CLOTHY STORE — ملابس عصرية | الدفع عند الاستلام",
  description: "Comfort, style & everyday value — التوصيل لجميع الولايات"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-[#fafafa] text-[#111111] min-h-screen antialiased">{children}</body>
    </html>
  );
}

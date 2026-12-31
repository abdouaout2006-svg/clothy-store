import type { Metadata } from "next";
import { Cairo, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-cairo"
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-serif-lux"
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-lux"
});

export const metadata: Metadata = {
  title: "CLOTHY STORE — الفخامة العصرية | التوصيل لـ 58 ولاية",
  description: "تشكيلة حصرية بتصاميم عصرية وجودة عالية — الدفع عند الاستلام لجميع ولايات الجزائر"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${cormorant.variable} ${jakarta.variable}`}
    >
      <body className="bg-[#070709] text-[#F4EFE6] min-h-screen antialiased font-[family-name:var(--font-cairo)] selection:bg-[#C9A96E]/30 selection:text-[#F4EFE6]">
        {children}
      </body>
    </html>
  );
}

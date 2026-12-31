import type { Metadata } from "next";
import { Amiri, Tajawal, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-arabic-serif"
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700"],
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
  title: "CLOTHY ATELIER — Luxury in Every Detail",
  description: "Curated luxury streetwear crafted for timeless presence. Worldwide & 58-wilaya delivery."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${amiri.variable} ${tajawal.variable} ${cormorant.variable} ${jakarta.variable}`}
    >
      <body className="bg-[#070709] text-[#F4EFE6] min-h-screen antialiased font-[family-name:var(--font-cairo)] selection:bg-[#C9A96E]/30 selection:text-[#F4EFE6]">
        {children}
      </body>
    </html>
  );
}

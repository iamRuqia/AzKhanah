import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn/wght.css";
import "./globals.css";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { ShopProvider } from "@/lib/shop-context";

export const metadata: Metadata = {
  title: {
    default: "کفایت سوپرمارکت",
    template: "%s | کفایت سوپرمارکت",
  },
  description:
    "ویترین نمایشی کفایت سوپرمارکت در کابل. قیمت‌ها نمونه و به افغانی است. سفارش و پرداخت از این صفحه انجام نمی‌شود.",
  openGraph: {
    locale: "fa_AF",
    title: "کفایت سوپرمارکت",
    description: "ویترین نمایشی با قیمت نمونه به افغانی.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa-AF" dir="rtl">
      <body>
        <ShopProvider>
          <a className="skip" href="#main">
            رفتن به محتوا
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </ShopProvider>
      </body>
    </html>
  );
}

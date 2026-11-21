import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import { CartProvider } from "@/components/cart";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { DIR, DEFAULT_LOCALE, t } from "@/i18n";
import { siteUrl } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${t.brand.nameFa} | ${t.brand.nameEn} — ${t.brand.tagline}`, template: `%s | ${t.brand.nameFa}` },
  description: t.brand.description,
  applicationName: "AZ KHANA",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: `${t.brand.nameFa} | ${t.brand.nameEn}`,
    locale: "fa_AF",
    title: `${t.brand.nameFa} — ${t.brand.tagline}`,
    description: t.brand.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#1e7f4d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa-AF" dir={DIR[DEFAULT_LOCALE]} data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        <CartProvider>{children}</CartProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.cart.title, robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-black">{t.cart.title}</h1>
      <CartView />
    </div>
  );
}

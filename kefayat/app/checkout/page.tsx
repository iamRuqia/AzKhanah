import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout-view";

export const metadata: Metadata = {
  title: "تکمیل نمایش خرید",
  description: "مرحله نمایشی خرید. سفارش و پرداخت واقعی انجام نمی‌شود.",
};

export default function CheckoutPage() {
  return <CheckoutView />;
}

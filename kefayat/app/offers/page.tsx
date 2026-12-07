import type { Metadata } from "next";
import { Listing } from "@/components/listing";
import { offerProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "پیشنهادها",
  description: "جنس‌های نمونه با قیمت پایین‌تر نمایشی، به افغانی.",
};

export default function OffersPage() {
  return (
    <Listing
      title="پیشنهادها"
      lead="قیمت خط‌خورده و قیمت پایین‌تر هر دو نمونه‌اند و از فهرست قدیمی سایت برداشته نشده‌اند."
      crumbs={[
        { href: "/", label: "خانه" },
        { label: "پیشنهادها" },
      ]}
      products={offerProducts()}
    />
  );
}

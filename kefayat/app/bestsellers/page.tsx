import type { Metadata } from "next";
import { Listing } from "@/components/listing";
import { bestsellers } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "پرفروش‌ها",
  description: "چند جنس نمونه که در ویترین پرفروش نشان داده شده‌اند.",
};

export default function BestsellersPage() {
  return (
    <Listing
      title="پرفروش‌ها"
      lead="این نشان برای چیدمان ویترین است، نه آمار فروش واقعی شعبه."
      crumbs={[
        { href: "/", label: "خانه" },
        { label: "پرفروش‌ها" },
      ]}
      products={bestsellers()}
    />
  );
}

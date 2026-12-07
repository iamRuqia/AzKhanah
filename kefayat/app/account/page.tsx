import type { Metadata } from "next";
import { AccountView } from "@/components/account-view";

export const metadata: Metadata = {
  title: "حساب",
  description: "حساب نمایشی که فقط روی همین دستگاه می‌ماند.",
};

export default function AccountPage() {
  return <AccountView />;
}

import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { MyOrders, TrackForm } from "@/components/order-client";
import { Card } from "@/components/ui";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.order.trackTitle };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 text-center">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PackageSearch className="size-7" /></span>
        <h1 className="text-3xl font-black">{t.order.trackTitle}</h1>
        <p className="mt-1 text-muted">{t.order.trackSub}</p>
      </div>
      <Card className="p-5 sm:p-6"><TrackForm /></Card>
      <MyOrders />
    </div>
  );
}

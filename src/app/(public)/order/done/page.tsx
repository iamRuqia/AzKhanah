import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { OrderPlacedEffect } from "@/components/order-client";
import { Card, LinkButton } from "@/components/ui";
import { t } from "@/i18n";
import { getOrderByCode } from "@/lib/orders-service";
import { fmtMoney } from "@/lib/format";

export const metadata: Metadata = { title: t.order.thanksTitle, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderDonePage({ searchParams }: { searchParams: Promise<{ codes?: string }> }) {
  const { codes: raw } = await searchParams;
  const codes = (raw ?? "").split(",").filter((c) => /^AK-[A-Z0-9]{10}$/.test(c)).slice(0, 10);
  const orders = (await Promise.all(codes.map((c) => getOrderByCode(c)))).filter((o) => !!o);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <OrderPlacedEffect codes={codes} />
      <span className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-brand-100 text-brand-600"><CheckCircle2 className="size-11" /></span>
      <h1 className="text-3xl font-black">{t.order.thanksTitle}</h1>
      <p className="mt-2 text-muted">{t.order.thanksBody}</p>

      <div className="mt-8 space-y-3 text-start">
        {orders.map((o) => (
          <Card key={o.order.code} className="p-5">
            <p className="text-sm text-muted">{t.cart.fromShop} <b className="text-ink">{o.shopName}</b></p>
            <p className="mt-2 text-xs font-semibold text-faint">{t.order.saveCode}</p>
            <p className="ltr text-start text-2xl font-black tracking-wider text-brand-800">{o.order.code}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-extrabold">{fmtMoney(o.order.total)}</span>
              <Link href={`/order/${o.order.code}`} className="text-sm font-bold text-brand-700 hover:underline">{t.order.trackButton} ←</Link>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-8 flex justify-center gap-3">
        <LinkButton href="/products" variant="outline">{t.cart.browse}</LinkButton>
        <LinkButton href="/track">{t.nav.track}</LinkButton>
      </div>
    </div>
  );
}

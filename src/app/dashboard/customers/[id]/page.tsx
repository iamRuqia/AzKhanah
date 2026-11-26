import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { StatusBadge } from "@/components/order-ui";
import { Card, StatCard } from "@/components/ui";
import { getCustomerForSeller } from "@/data/seller";
import { fill, t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtDate, fmtDateTime, fmtMoney, fmtNum, whatsappUrl } from "@/lib/format";
import { fmtPhone } from "@/lib/phone";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: t.customers.title };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { shop } = await requireSeller();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const data = await getCustomerForSeller(shop.id, id); // only this shop's customers
  if (!data) notFound();
  const { customer, history, totalSpent } = data;
  const C = t.customers;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/dashboard/customers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowRight className="size-4" />
        {C.title}
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-brand-100 text-2xl font-black text-brand-800">{customer.name.slice(0, 1)}</span>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold">{customer.name}</h1>
          <p className="ltr text-start text-muted">{fmtPhone(customer.phone)}</p>
          <p className="text-xs text-faint">{C.since} {fmtDate(customer.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <a href={whatsappUrl(customer.phone, fill(C.greeting, { name: customer.name, shop: shop.name }))} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            <MessageCircle className="size-4" />
            {t.shop.whatsapp}
          </a>
          <a href={`tel:${customer.phone}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-sand">
            <Phone className="size-4" />
            {t.orders.callCustomer}
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label={C.ordersCount} value={fmtNum(history.length)} />
        <StatCard label={C.totalSpent} value={fmtMoney(totalSpent)} hint={C.spentHint} tone="saffron" />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">{C.history}</h2>
        <Card className="divide-y divide-line">
          {history.map((o) => (
            <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center gap-3 p-4 transition hover:bg-sand/60">
              <div className="flex-1">
                <p className="ltr text-start font-semibold">{o.code}</p>
                <p className="text-xs text-faint">{fmtDateTime(o.createdAt)}</p>
              </div>
              <StatusBadge status={o.status} />
              <p className="w-28 text-end font-extrabold tabular-nums">{fmtMoney(o.total)}</p>
            </Link>
          ))}
        </Card>
      </section>
    </div>
  );
}

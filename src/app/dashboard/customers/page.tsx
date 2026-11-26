import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Search, Users } from "lucide-react";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { listCustomers } from "@/data/seller";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtMoney, fmtNum, fmtRelative } from "@/lib/format";
import { fmtPhone } from "@/lib/phone";

export const metadata: Metadata = { title: t.customers.title };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { shop } = await requireSeller();
  const { q } = await searchParams;
  const list = await listCustomers(shop.id, q);
  const C = t.customers;

  return (
    <>
      <PageHeader title={C.title} sub={`${fmtNum(list.length)} ${C.title}`} />
      <form className="mb-5 flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-faint" />
          <input name="q" defaultValue={q} placeholder={C.searchPlaceholder} className="h-12 w-full rounded-xl border border-line bg-surface ps-11 pe-3 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
        </div>
        <Button type="submit" variant="secondary" className="h-12">{t.common.search}</Button>
      </form>

      {list.length === 0 ? (
        <EmptyState icon={<Users className="size-7" />} title={q ? t.common.noResults : C.empty} body={q ? undefined : C.emptyBody} />
      ) : (
        <Card className="divide-y divide-line">
          {list.map((c) => (
            <Link key={c.id} href={`/dashboard/customers/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-sand/60">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-black text-brand-800">{c.name.slice(0, 1)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{c.name}</p>
                <p className="ltr text-start text-sm text-muted">{fmtPhone(c.phone)}</p>
                <p className="mt-0.5 text-xs text-faint">
                  {C.ordersCount}: {fmtNum(c.ordersCount)}
                  {c.lastOrderAt ? ` · ${C.lastOrder}: ${fmtRelative(c.lastOrderAt)}` : ""}
                </p>
              </div>
              <div className="text-end">
                <p className="text-xs text-muted">{C.totalSpent}</p>
                <p className="font-extrabold tabular-nums">{fmtMoney(c.totalSpent)}</p>
              </div>
              <ChevronLeft className="size-5 shrink-0 text-faint" />
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}

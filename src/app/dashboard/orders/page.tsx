import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ClipboardList } from "lucide-react";
import { StatusBadge } from "@/components/order-ui";
import { Alert, Card, EmptyState, PageHeader } from "@/components/ui";
import { getOrderCounts, listOrders } from "@/data/seller";
import type { OrderStatus } from "@/db/schema";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtDateTime, fmtMoney, fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: t.orders.title };

const STATUSES: OrderStatus[] = ["pending", "accepted", "processing", "completed", "rejected", "cancelled"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; err?: string }> }) {
  const { shop } = await requireSeller();
  const { status: raw, err } = await searchParams;
  const status = STATUSES.includes(raw as OrderStatus) ? (raw as OrderStatus) : undefined;
  const [orders, counts] = await Promise.all([listOrders(shop.id, status), getOrderCounts(shop.id)]);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <>
      <PageHeader title={t.orders.title} sub={`${fmtNum(total)} ${t.orders.title}`} />

      {err === "invalid" && <Alert tone="red" className="mb-5">{t.orders.invalidTransition}</Alert>}

      <div className="scroll-x -mx-4 mb-5 flex gap-2 px-4" role="tablist">
        {[{ key: undefined, label: t.common.all, n: total }, ...STATUSES.map((s) => ({ key: s, label: t.status[s], n: counts[s] ?? 0 }))].map((tab) => {
          const on = tab.key === status;
          return (
            <Link
              key={tab.key ?? "all"}
              href={tab.key ? `/dashboard/orders?status=${tab.key}` : "/dashboard/orders"}
              role="tab"
              aria-selected={on}
              className={clsx(
                "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition",
                on ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-surface text-muted hover:bg-sand",
              )}
            >
              {tab.label}
              <span className={clsx("rounded-full px-1.5 text-xs", on ? "bg-white/20" : "bg-sand")}>{fmtNum(tab.n)}</span>
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-7" />} title={t.orders.empty} body={t.orders.emptyBody} />
      ) : (
        <Card className="divide-y divide-line">
          {orders.map((o) => (
            <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center gap-3 p-4 transition hover:bg-sand/60">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold">{o.customerName}</p>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-0.5 truncate text-sm text-muted">
                  {o.firstItem}
                  {o.itemsCount > 1 ? ` + ${fmtNum(o.itemsCount - 1)}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  <span className="ltr">{o.code}</span> · {fmtDateTime(o.createdAt)}
                </p>
              </div>
              <p className="font-extrabold tabular-nums">{fmtMoney(o.total)}</p>
              <ChevronLeft className="size-5 shrink-0 text-faint" />
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}

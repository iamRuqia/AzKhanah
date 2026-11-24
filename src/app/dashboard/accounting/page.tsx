import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Info, Receipt, TrendingUp, Wallet } from "lucide-react";
import { deleteExpenseAction, deleteManualSaleAction } from "@/actions/accounting";
import { ConfirmButton } from "@/components/confirm-button";
import { ExpenseForm } from "@/components/expense-form";
import { ManualSaleForm } from "@/components/manual-sale-form";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { getFinanceSummary } from "@/data/seller";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { addDays, isIsoDate, isoToDate, kabulDate } from "@/lib/dates";
import { isJalaliMonth, jalaliMonthBounds, jalaliMonthLabel, jalaliMonthOf, shiftJalaliMonth } from "@/lib/jalali";
import { fmtDate, fmtMoney, fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: t.accounting.title };

type SP = { view?: string; date?: string; month?: string };

export default async function AccountingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { shop } = await requireSeller();
  const sp = await searchParams;
  const A = t.accounting;
  const today = kabulDate();

  const monthly = sp.view === "month";
  const day = isIsoDate(sp.date) ? sp.date : today;
  const thisMonth = jalaliMonthOf(today); // Solar Hijri month (e.g. 1405-08 = Aqrab 1405)
  const month = isJalaliMonth(sp.month) ? sp.month : thisMonth;
  const { from, to } = monthly ? jalaliMonthBounds(month) : { from: day, to: day };

  const s = await getFinanceSummary(shop.id, from, to);

  const prev = monthly ? `?view=month&month=${shiftJalaliMonth(month, -1)}` : `?date=${addDays(day, -1)}`;
  const next = monthly ? `?view=month&month=${shiftJalaliMonth(month, 1)}` : `?date=${addDays(day, 1)}`;
  const atPresent = monthly ? month >= thisMonth : day >= today;
  const label = monthly ? jalaliMonthLabel(month) : fmtDate(isoToDate(day));

  const cats = A.expenseCategories as Record<string, string>;
  const maxCat = Math.max(...s.byCategory.map((c) => c.amount), 1);

  return (
    <>
      <PageHeader title={A.title} sub={A.sub} />

      {/* Daily / monthly switch */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl bg-sand p-1" role="tablist">
          {[
            { href: "/dashboard/accounting", label: A.daily, on: !monthly },
            { href: "/dashboard/accounting?view=month", label: A.monthly, on: monthly },
          ].map((tab) => (
            <Link key={tab.label} href={tab.href} role="tab" aria-selected={tab.on} className={clsx("rounded-lg px-5 py-2 text-sm font-bold transition", tab.on ? "bg-surface text-brand-800 shadow-sm" : "text-muted")}>
              {tab.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Link href={prev} aria-label={A.prev} className="grid size-10 place-items-center rounded-xl border border-line bg-surface hover:bg-sand">
            <ChevronRight className="size-5" />
          </Link>
          <span className="min-w-36 text-center font-extrabold">{label}</span>
          {atPresent ? (
            <span className="grid size-10 place-items-center rounded-xl border border-line bg-sand text-faint"><ChevronLeft className="size-5" /></span>
          ) : (
            <Link href={next} aria-label={A.nextP} className="grid size-10 place-items-center rounded-xl border border-line bg-surface hover:bg-sand">
              <ChevronLeft className="size-5" />
            </Link>
          )}
        </div>
        {(monthly ? month !== thisMonth : day !== today) && (
          <Link href={monthly ? "/dashboard/accounting?view=month" : "/dashboard/accounting"} className="text-sm font-semibold text-brand-700 hover:underline">
            {monthly ? A.thisMonth : A.today}
          </Link>
        )}
      </div>

      {/* Summary: revenue and profit are deliberately separate */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label={A.income} value={fmtMoney(s.income)} hint={`${fmtNum(s.completed)} ${A.ordersCompleted}${s.manualSales.length ? ` · ${fmtNum(s.manualSales.length)} ${A.manualCount}` : ""}`} icon={<Receipt className="size-5" />} />
        <StatCard label={A.cogs} value={fmtMoney(s.cogs)} hint={A.cogsHint} tone="ink" />
        <StatCard label={A.expenses} value={fmtMoney(s.expenseTotal)} icon={<Wallet className="size-5" />} tone="saffron" />
        <div className={clsx("rounded-2xl border p-4 shadow-card sm:p-5", s.profit >= 0 ? "border-brand-300 bg-brand-50" : "border-red-200 bg-red-50")}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-muted">{A.profit}</p>
              <p className={clsx("mt-1 text-xl font-black leading-snug tabular-nums sm:text-2xl", s.profit >= 0 ? "text-brand-800" : "text-red-700")}>{fmtMoney(s.profit)}</p>
            </div>
            <TrendingUp className={clsx("size-5", s.profit >= 0 ? "text-brand-600" : "text-red-600")} />
          </div>
          <p className="mt-2 text-xs leading-5 text-faint">{A.profitHint}</p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-sand px-4 py-3 text-sm leading-7 text-muted">
        <Info className="mt-1 size-4 shrink-0 text-brand-600" />
        {A.revenueVsProfit}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <section>
            <h2 className="mb-3 text-lg font-extrabold">{A.manualList}</h2>
            {s.manualSales.length === 0 ? (
              <EmptyState icon={<Receipt className="size-7" />} title={A.noManual} body={A.manualIntro} />
            ) : (
              <Card className="divide-y divide-line">
                {s.manualSales.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs text-faint">{fmtDate(isoToDate(m.soldOn))}</span>
                      {m.note && <p className="mt-0.5 truncate text-sm text-muted">{m.note}</p>}
                      {m.cost > 0 && <p className="text-xs text-faint">{A.cogs}: {fmtMoney(m.cost)}</p>}
                    </div>
                    <p className="font-extrabold tabular-nums text-brand-800">{fmtMoney(m.amount)}</p>
                    <ConfirmButton action={deleteManualSaleAction.bind(null, m.id)} variant="ghost" size="sm">
                      {t.common.delete}
                    </ConfirmButton>
                  </div>
                ))}
              </Card>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-extrabold">{A.expensesList}</h2>
            {s.expenses.length === 0 ? (
              <EmptyState icon={<Wallet className="size-7" />} title={A.noExpenses} />
            ) : (
              <Card className="divide-y divide-line">
                {s.expenses.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="amber">{cats[e.category] ?? e.category}</Badge>
                        <span className="text-xs text-faint">{fmtDate(isoToDate(e.spentOn))}</span>
                      </div>
                      {e.note && <p className="mt-1 truncate text-sm text-muted">{e.note}</p>}
                    </div>
                    <p className="font-extrabold tabular-nums">{fmtMoney(e.amount)}</p>
                    <ConfirmButton action={deleteExpenseAction.bind(null, e.id)} variant="ghost" size="sm">
                      {t.common.delete}
                    </ConfirmButton>
                  </div>
                ))}
              </Card>
            )}
          </section>

          {s.byCategory.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-extrabold">{A.byCategory}</h2>
              <Card className="space-y-3 p-5">
                {s.byCategory.map((c) => (
                  <div key={c.category}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold">{cats[c.category] ?? c.category}</span>
                      <span className="tabular-nums text-muted">{fmtMoney(c.amount)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-sand">
                      <div className="h-full rounded-full bg-saffron-400" style={{ width: `${(c.amount / maxCat) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          )}
        </div>

        <div className="h-fit space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-5">
            <h2 className="text-lg font-extrabold">{A.manualTitle}</h2>
            <p className="text-sm leading-7 text-muted">{A.manualIntro}</p>
            <ManualSaleForm today={today} />
          </Card>
          <Card className="space-y-4 p-5">
            <h2 className="text-lg font-extrabold">{A.addExpense}</h2>
            <ExpenseForm today={today} />
          </Card>
        </div>
      </div>
    </>
  );
}

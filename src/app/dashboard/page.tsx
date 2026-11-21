import type { Metadata } from "next";
import Link from "next/link";
import { Banknote, Calculator, ClipboardList, Eye, Package, Plus, Share2, ShoppingBag, TrendingUp, Wallet, Clock } from "lucide-react";
import { CopyLink, ShareButtons } from "@/components/share";
import { StatusBadge } from "@/components/order-ui";
import { SalesChart } from "@/components/sales-chart";
import { Alert, Card, EmptyState, LinkButton, StatCard } from "@/components/ui";
import { getDashboardStats, listOrders } from "@/data/seller";
import { fill, t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtMoney, fmtNum, fmtRelative, siteUrl } from "@/lib/format";

export const metadata: Metadata = { title: t.nav.dashboard };

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { user, shop } = await requireSeller();
  const [stats, recent, sp] = await Promise.all([getDashboardStats(shop.id), listOrders(shop.id, undefined, 6), searchParams]);
  const D = t.dashboard;
  const shopUrl = `${siteUrl()}/shop/${shop.slug}`;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {D.welcome} {firstName} 👋
        </h1>
        <p className="mt-1 text-muted">{D.welcomeSub}</p>
      </div>

      {sp.welcome && (
        <Alert tone="green">🎉 {D.setupTitle}</Alert>
      )}

      {stats.pending > 0 && (
        <Link href="/dashboard/orders?status=pending" className="flex items-center gap-3 rounded-2xl border border-saffron-200 bg-saffron-50 p-4 transition hover:bg-saffron-100">
          <span className="grid size-10 place-items-center rounded-xl bg-saffron-400 text-ink">
            <Clock className="size-5" />
          </span>
          <span className="flex-1 font-bold">
            {fmtNum(stats.pending)} {D.newOrdersBadge}
          </span>
          <span className="text-sm font-semibold text-saffron-600">{D.viewOrders} ←</span>
        </Link>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatCard label={D.todaySales} value={fmtMoney(stats.todaySales)} hint={D.todaySalesHint} icon={<ShoppingBag className="size-5" />} tone="saffron" />
        <StatCard label={D.totalOrders} value={fmtNum(stats.totalOrders)} icon={<ClipboardList className="size-5" />} />
        <StatCard label={D.pendingOrders} value={fmtNum(stats.pending)} icon={<Clock className="size-5" />} tone="saffron" />
        <StatCard label={D.totalProducts} value={fmtNum(stats.totalProducts)} icon={<Package className="size-5" />} />
        <StatCard label={D.revenue} value={fmtMoney(stats.revenue)} hint={D.revenueHint} icon={<Banknote className="size-5" />} />
        <StatCard label={D.profit} value={fmtMoney(stats.estimatedProfit)} hint={D.profitHint} icon={<TrendingUp className="size-5" />} tone="ink" />
      </div>

      {/* Quick actions */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">{D.quickActions}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { href: "/dashboard/products/new", label: D.addProduct, Icon: Plus, primary: true },
            { href: "/dashboard/orders", label: D.viewOrders, Icon: ClipboardList },
            { href: "/dashboard/accounting", label: D.addExpense, Icon: Wallet },
            { href: `/shop/${shop.slug}`, label: D.viewShop, Icon: Eye },
          ].map(({ href, label, Icon, primary }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center text-sm font-bold transition hover:-translate-y-0.5 hover:shadow-pop ${primary ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-surface"}`}
            >
              <Icon className="size-6" />
              {label}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Sales overview */}
        <Card className="p-5 lg:col-span-3">
          <h2 className="mb-4 text-lg font-extrabold">{D.salesOverview}</h2>
          <SalesChart data={stats.week} />
        </Card>

        {/* Share */}
        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Share2 className="size-5 text-brand-600" />
            {D.shareShop}
          </h2>
          <CopyLink url={shopUrl} label={D.shopLink} />
          <ShareButtons compact url={shopUrl} message={fill(t.share.shopMessage, { name: shop.name })} imageUrl={null} />
        </Card>
      </div>

      {/* Recent orders */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{D.recentOrders}</h2>
          {recent.length > 0 && (
            <Link href="/dashboard/orders" className="text-sm font-semibold text-brand-700 hover:underline">
              {t.common.viewAll} ←
            </Link>
          )}
        </div>
        {recent.length ? (
          <Card className="divide-y divide-line">
            {recent.map((o) => (
              <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center gap-3 p-4 transition hover:bg-sand/60">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{o.customerName}</p>
                  <p className="truncate text-sm text-muted">
                    {o.firstItem}
                    {o.itemsCount > 1 ? ` + ${fmtNum(o.itemsCount - 1)}` : ""} · {fmtRelative(o.createdAt)}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-extrabold tabular-nums">{fmtMoney(o.total)}</p>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </Card>
        ) : (
          <EmptyState
            icon={<Calculator className="size-7" />}
            title={D.noOrders}
            body={D.noOrdersBody}
            action={<ShareButtons compact url={shopUrl} message={fill(t.share.shopMessage, { name: shop.name })} />}
          />
        )}
      </section>

      {stats.totalProducts === 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-4 border-brand-200 bg-brand-50 p-5">
          <p className="font-bold text-brand-900">{D.setupAddProduct}</p>
          <LinkButton href="/dashboard/products/new">
            <Plus className="size-4" />
            {D.addProduct}
          </LinkButton>
        </Card>
      )}
    </div>
  );
}

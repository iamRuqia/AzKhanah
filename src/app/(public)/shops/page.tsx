import type { Metadata } from "next";
import { Search, Store } from "lucide-react";
import { ShopCard } from "@/components/product-card";
import { Button, EmptyState, LinkButton } from "@/components/ui";
import { listShops } from "@/data/catalog";
import { t } from "@/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t.market.shopsTitle, description: t.market.shopsSub };

export default async function ShopsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const shops = await listShops({ q, limit: 48 });
  const M = t.market;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-black sm:text-4xl">{M.shopsTitle}</h1>
      <p className="mt-1 mb-6 text-muted">{M.shopsSub}</p>
      <form role="search" className="relative mb-8">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-faint" />
        <input name="q" defaultValue={q} placeholder={t.common.searchPlaceholder} className="h-14 w-full rounded-2xl border border-line bg-surface ps-12 pe-28 text-base shadow-card focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
        <Button type="submit" className="absolute end-2 top-1/2 -translate-y-1/2">{t.common.search}</Button>
      </form>
      {shops.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shops.map((s) => <ShopCard key={s.id} s={s} />)}
        </div>
      ) : (
        <EmptyState icon={<Store className="size-7" />} title={M.emptyShops} action={<LinkButton href="/register">{t.nav.startBusiness}</LinkButton>} />
      )}
    </div>
  );
}

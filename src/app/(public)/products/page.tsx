import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { CategoryIcon } from "@/components/media";
import { ProductGrid } from "@/components/product-card";
import { Button, EmptyState, LinkButton } from "@/components/ui";
import { enabledCities } from "@/config/cities";
import { getCategories, listProducts, type ProductSort } from "@/data/catalog";
import { t } from "@/i18n";
import { fmtNum, toLatinDigits } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t.market.title, description: t.market.sub };

type SP = { q?: string; category?: string; sort?: string; min?: string; max?: string; city?: string; page?: string };
const SORTS: ProductSort[] = ["latest", "popular", "price_asc", "price_desc"];
const num = (v?: string) => {
  const n = Number(toLatinDigits(v ?? ""));
  return v && Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

export default async function MarketPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const M = t.market;
  const sort = SORTS.includes(sp.sort as ProductSort) ? (sp.sort as ProductSort) : "latest";
  const page = Math.max(1, Math.min(num(sp.page) ?? 1, 200));
  const cities = enabledCities();
  const city = cities.find((c) => c.nameFa === sp.city)?.nameFa;

  const [categories, res] = await Promise.all([
    getCategories(),
    listProducts({ q: sp.q, category: sp.category, sort, min: num(sp.min), max: num(sp.max), city, page, pageSize: 12 }),
  ]);

  const activeCat = categories.find((c) => c.slug === sp.category);
  const hasFilters = !!(sp.q || sp.category || sp.min || sp.max || city || sort !== "latest");
  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "page" && v === "1")) p.set(k, String(v));
    const s = p.toString();
    return `/products${s ? `?${s}` : ""}`;
  };
  const pages = Math.max(1, Math.ceil(res.total / res.pageSize));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-black sm:text-4xl">{activeCat ? activeCat.nameFa : M.title}</h1>
        <p className="mt-1 text-muted">{M.sub}</p>
      </div>

      {/* Search */}
      <form action="/products" role="search" className="mb-5">
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        <div className="relative">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-faint" />
          <input
            name="q"
            defaultValue={sp.q}
            placeholder={M.searchPlaceholder}
            className="h-14 w-full rounded-2xl border border-line bg-surface ps-12 pe-28 text-base shadow-card focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
          <Button type="submit" className="absolute end-2 top-1/2 -translate-y-1/2">{t.common.search}</Button>
        </div>
      </form>

      {/* Category chips */}
      <div className="scroll-x -mx-4 mb-5 flex gap-2 px-4">
        <Chip href={href({ category: undefined, page: undefined })} on={!sp.category}>{t.common.all}</Chip>
        {categories.map((c) => (
          <Chip key={c.id} href={href({ category: c.slug, page: undefined })} on={sp.category === c.slug}>
            <CategoryIcon name={c.icon} className="size-4" />
            {c.nameFa}
          </Chip>
        ))}
      </div>

      {/* Sort + price filter (plain GET form — works without JS) */}
      <details className="mb-6 rounded-2xl border border-line bg-surface shadow-card" open={!!(sp.min || sp.max)}>
        <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-bold">
          <span className="inline-flex items-center gap-2"><SlidersHorizontal className="size-4 text-brand-600" />{M.filters} · {M.sort}</span>
          <span className="text-muted">{fmtNum(res.total)} {M.resultsCount}</span>
        </summary>
        <form action="/products" className="grid gap-3 border-t border-line p-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          {sp.category && <input type="hidden" name="category" value={sp.category} />}
          <label className="text-sm font-semibold">
            {M.sort}
            <select name="sort" defaultValue={sort} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3">
              <option value="latest">{M.sortLatest}</option>
              <option value="popular">{M.sortPopular}</option>
              <option value="price_asc">{M.sortPriceAsc}</option>
              <option value="price_desc">{M.sortPriceDesc}</option>
            </select>
          </label>
          <label className="text-sm font-semibold">
            {M.priceFrom}
            <input name="min" inputMode="numeric" dir="ltr" defaultValue={sp.min} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-start" />
          </label>
          <label className="text-sm font-semibold">
            {M.priceTo}
            <input name="max" inputMode="numeric" dir="ltr" defaultValue={sp.max} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-start" />
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" className="h-11">{t.common.search}</Button>
            {hasFilters && <LinkButton href="/products" variant="ghost" className="h-11">{M.clearFilters}</LinkButton>}
          </div>
        </form>
      </details>

      {res.items.length ? (
        <>
          <ProductGrid items={res.items} />
          {pages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-3" aria-label="pagination">
              {page > 1 ? (
                <Link href={href({ page: String(page - 1) })} className="grid size-11 place-items-center rounded-xl border border-line bg-surface hover:bg-sand" aria-label="prev"><ChevronRight className="size-5" /></Link>
              ) : <span className="size-11" />}
              <span className="text-sm font-semibold text-muted">{fmtNum(page)} / {fmtNum(pages)}</span>
              {res.hasMore ? (
                <Link href={href({ page: String(page + 1) })} className="grid size-11 place-items-center rounded-xl border border-line bg-surface hover:bg-sand" aria-label="next"><ChevronLeft className="size-5" /></Link>
              ) : <span className="size-11" />}
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Search className="size-7" />}
          title={M.emptyTitle}
          body={M.emptyBody}
          action={hasFilters ? <LinkButton href="/products" variant="outline">{M.clearFilters}</LinkButton> : undefined}
        />
      )}
    </div>
  );
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on ? "true" : undefined}
      className={clsx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold transition",
        on ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

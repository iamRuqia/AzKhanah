import type { Metadata } from "next";
import Link from "next/link";
import { Eye, Package, Pencil, Plus, Search, ShoppingBag } from "lucide-react";
import { deleteProductAction, toggleAvailabilityAction } from "@/actions/products";
import { ConfirmButton } from "@/components/confirm-button";
import { ImagePlaceholder, Photo } from "@/components/media";
import { Alert, Badge, Button, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { getCategories } from "@/data/catalog";
import { listMyProducts } from "@/data/seller";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtMoney, fmtNum } from "@/lib/format";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: t.products.title };

type SP = { q?: string; category?: string; availability?: string; saved?: string };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { shop } = await requireSeller();
  const sp = await searchParams;
  const availability = sp.availability === "available" || sp.availability === "unavailable" ? sp.availability : undefined;
  const category = sp.category && isUuid(sp.category) ? sp.category : undefined;
  const [items, categories] = await Promise.all([
    listMyProducts(shop.id, { q: sp.q, category, availability }),
    getCategories({ includeInactive: true }),
  ]);
  const P = t.products;
  const filtered = !!(sp.q || category || availability);

  return (
    <>
      <PageHeader
        title={P.title}
        sub={`${fmtNum(items.length)} ${t.market.productsCount}`}
        action={
          <LinkButton href="/dashboard/products/new">
            <Plus className="size-4" />
            {P.add}
          </LinkButton>
        }
      />
      {sp.saved && <Alert tone="green" className="mb-4">{t.common.updated}</Alert>}

      {/* Search & filter (plain GET form: works without JavaScript) */}
      <form className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]" role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-faint" />
          <input
            name="q"
            defaultValue={sp.q}
            placeholder={t.common.searchPlaceholder}
            className="h-12 w-full rounded-xl border border-line bg-surface ps-11 pe-3 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <select name="category" defaultValue={category ?? ""} className="h-12 rounded-xl border border-line bg-surface px-3 text-[15px]" aria-label={t.common.category}>
          <option value="">{t.common.category}: {t.common.all}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.nameFa}</option>
          ))}
        </select>
        <select name="availability" defaultValue={availability ?? ""} className="h-12 rounded-xl border border-line bg-surface px-3 text-[15px]" aria-label={t.common.status}>
          <option value="">{t.common.status}: {t.common.all}</option>
          <option value="available">{P.filterAvailable}</option>
          <option value="unavailable">{P.filterUnavailable}</option>
        </select>
        <Button type="submit" variant="secondary" size="md" className="h-12">{t.common.search}</Button>
      </form>

      {items.length === 0 ? (
        filtered ? (
          <EmptyState title={t.common.noResults} action={<LinkButton href="/dashboard/products" variant="outline">{t.market.clearFilters}</LinkButton>} />
        ) : (
          <EmptyState
            icon={<Package className="size-7" />}
            title={P.empty}
            body={P.emptyBody}
            action={<LinkButton href="/dashboard/products/new"><Plus className="size-4" />{P.add}</LinkButton>}
          />
        )
      ) : (
        <div className="space-y-3">
          {items.map((p) => {
            const out = p.stock <= 0;
            return (
              <Card key={p.id} className="flex flex-col gap-4 p-3 sm:flex-row sm:items-center sm:p-4">
                <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-sand sm:size-24">
                    {p.image ? <Photo src={p.image} alt={p.title} sizes="96px" /> : <ImagePlaceholder />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-extrabold">{p.title}</h3>
                    <p className="mt-0.5 font-bold text-brand-800">{fmtMoney(p.price)}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {p.status === "hidden" ? (
                        <Badge tone="red">{P.statusHidden}</Badge>
                      ) : p.available ? (
                        <Badge tone="green">{P.statusAvailable}</Badge>
                      ) : (
                        <Badge tone="gray">{P.statusUnavailable}</Badge>
                      )}
                      <Badge tone={out ? "red" : "gray"}>{out ? P.outOfStock : `${t.common.quantity}: ${fmtNum(p.stock)}`}</Badge>
                      {p.categoryName && <span className="text-xs text-muted">{p.categoryName}</span>}
                    </div>
                    <p className="mt-1 flex gap-3 text-xs text-faint">
                      <span className="inline-flex items-center gap-1"><ShoppingBag className="size-3" />{fmtNum(p.soldCount)} {P.sold}</span>
                      <span className="inline-flex items-center gap-1"><Eye className="size-3" />{fmtNum(p.viewCount)} {P.views}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 sm:border-0 sm:pt-0">
                  <form action={toggleAvailabilityAction.bind(null, p.id, !p.available)}>
                    <Button type="submit" variant="outline" size="sm">{p.available ? P.markUnavailable : P.markAvailable}</Button>
                  </form>
                  <Link href={`/dashboard/products/${p.id}/edit`} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100">
                    <Pencil className="size-4" />{t.common.edit}
                  </Link>
                  <ConfirmButton action={deleteProductAction.bind(null, p.id)} question={P.deleteBody}>
                    {t.common.delete}
                  </ConfirmButton>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, PackageOpen, Search, Truck, Wallet } from "lucide-react";
import { Photo } from "@/components/media";
import { ProductGrid } from "@/components/product-card";
import { ShareButtons } from "@/components/share";
import { Alert, EmptyState, btn } from "@/components/ui";
import { getShopBySlug, listProducts } from "@/data/catalog";
import { fill, t } from "@/i18n";
import { fmtDate, fmtMoney, fmtNum, siteUrl, toLatinDigits, whatsappUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);
  if (!shop) return { title: t.common.notFoundTitle };
  const image = shop.coverUrl ?? shop.logoUrl;
  const desc = shop.description ?? `${shop.name} — ${shop.city}`;
  return {
    title: shop.name,
    description: desc,
    alternates: { canonical: `/shop/${shop.slug}` },
    openGraph: { title: `${shop.name} | ${t.brand.nameFa}`, description: desc, url: `/shop/${shop.slug}`, images: image ? [{ url: image }] : undefined },
    twitter: { card: "summary_large_image", images: image ? [image] : undefined },
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const shop = await getShopBySlug(slug);
  if (!shop) notFound();

  const page = Math.max(1, Math.min(Number(toLatinDigits(sp.page ?? "1")) || 1, 100));
  const { items, total, hasMore, pageSize } = await listProducts({ shopId: shop.id, q: sp.q, page, pageSize: 12, sort: "latest" });
  const S = t.shop;
  const url = `${siteUrl()}/shop/${shop.slug}`;
  const qs = (p: number) => `/shop/${shop.slug}?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), page: String(p) })}`;

  return (
    <div>
      {/* Cover */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 sm:h-64">
        {shop.coverUrl ? <Photo src={shop.coverUrl} alt="" sizes="100vw" priority /> : <div className="pattern-dots absolute inset-0 opacity-40 invert" />}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        {/* Profile header */}
        <div className="relative -mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-3xl border-4 border-canvas bg-brand-600 shadow-pop sm:size-28">
            {shop.logoUrl ? (
              <Photo src={shop.logoUrl} alt={shop.name} sizes="112px" priority />
            ) : (
              <div className="grid size-full place-items-center text-4xl font-black text-white">{shop.name.slice(0, 1)}</div>
            )}
          </div>
          <div className="min-w-0 flex-1 sm:pb-1">
            <h1 className="text-2xl font-black sm:text-3xl">{shop.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{shop.city}{shop.area ? ` · ${shop.area}` : ""}</span>
              <span>{fmtNum(shop.productCount)} {t.market.productsCount}</span>
              <span>{S.since} {fmtDate(shop.createdAt)}</span>
            </p>
          </div>
          {shop.whatsapp && (
            <a href={whatsappUrl(shop.whatsapp, fill(t.share.shopMessage, { name: shop.name }))} target="_blank" rel="noopener noreferrer" className={btn("primary", "md", "shrink-0")}>
              <MessageCircle className="size-5" />
              {t.market.contactSeller}
            </a>
          )}
        </div>

        {!shop.acceptsOrders && <Alert tone="amber" className="mt-5">{S.notAccepting}</Alert>}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
          {/* About + share */}
          <aside className="space-y-4 lg:order-2">
            {shop.description && (
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                <h2 className="mb-2 font-extrabold">{S.about}</h2>
                <p className="whitespace-pre-line leading-8 text-muted">{shop.description}</p>
              </div>
            )}
            <div className="space-y-3 rounded-2xl border border-line bg-surface p-5 text-sm shadow-card">
              {shop.deliveryAreas && (
                <p className="flex gap-2"><Truck className="mt-1 size-4 shrink-0 text-brand-600" /><span><b>{S.deliveryAreas}:</b> {shop.deliveryAreas}</span></p>
              )}
              <p className="flex gap-2"><Truck className="mt-1 size-4 shrink-0 text-brand-600" /><span><b>{S.deliveryFee}:</b> {shop.deliveryFee ? fmtMoney(shop.deliveryFee) : S.free}</span></p>
              <p className="flex gap-2"><Wallet className="mt-1 size-4 shrink-0 text-brand-600" /><span><b>{S.payment}:</b> {shop.paymentNote ?? t.market.cashOnDelivery}</span></p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <h2 className="mb-3 font-extrabold">{S.shareShop}</h2>
              <ShareButtons compact url={url} message={fill(t.share.shopMessage, { name: shop.name })} imageUrl={shop.coverUrl ? shop.coverUrl : null} />
            </div>
          </aside>

          {/* Catalog */}
          <section className="min-w-0 lg:order-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold">{S.products}</h2>
              <form role="search" className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input name="q" defaultValue={sp.q} placeholder={S.searchIn} className="h-11 w-full rounded-xl border border-line bg-surface ps-10 pe-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
              </form>
            </div>
            {items.length ? (
              <>
                <ProductGrid items={items} hideShop />
                {(page > 1 || hasMore) && (
                  <nav className="mt-8 flex items-center justify-center gap-3">
                    {page > 1 ? <Link href={qs(page - 1)} className="grid size-11 place-items-center rounded-xl border border-line bg-surface hover:bg-sand"><ChevronRight className="size-5" /></Link> : <span className="size-11" />}
                    <span className="text-sm font-semibold text-muted">{fmtNum(page)} / {fmtNum(Math.ceil(total / pageSize))}</span>
                    {hasMore ? <Link href={qs(page + 1)} className="grid size-11 place-items-center rounded-xl border border-line bg-surface hover:bg-sand"><ChevronLeft className="size-5" /></Link> : <span className="size-11" />}
                  </nav>
                )}
              </>
            ) : (
              <EmptyState icon={<PackageOpen className="size-7" />} title={sp.q ? t.common.noResults : S.emptyTitle} body={sp.q ? undefined : S.emptyBody} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

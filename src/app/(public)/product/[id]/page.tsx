import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, Check, MapPin, MessageCircle, Truck } from "lucide-react";
import { Photo } from "@/components/media";
import { ProductGrid } from "@/components/product-card";
import { BuyBox, Gallery, ReportForm } from "@/components/product-detail-client";
import { ProductViewBeacon } from "@/components/product-view";
import { ShareButtons } from "@/components/share";
import { Alert, Badge, btn } from "@/components/ui";
import { getProductDetail, getRelatedProducts } from "@/data/catalog";
import { fill, t } from "@/i18n";
import { fmtMoney, fmtNum, siteUrl, whatsappUrl } from "@/lib/format";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = isUuid(id) ? await getProductDetail(id) : null;
  if (!p) return { title: t.common.notFoundTitle };
  const desc = p.description?.slice(0, 160) || `${p.title} — ${fmtMoney(p.price)} — ${p.shopName}`;
  return {
    title: p.title,
    description: desc,
    alternates: { canonical: `/product/${p.id}` },
    openGraph: { title: p.title, description: desc, url: `/product/${p.id}`, images: p.images[0] ? [{ url: p.images[0] }] : undefined },
    twitter: { card: "summary_large_image", images: p.images[0] ? [p.images[0]] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const p = await getProductDetail(id);
  if (!p) notFound();

  const related = await getRelatedProducts(p.id, p.categoryId, p.shopId, 4);
  const M = t.market;
  const url = `${siteUrl()}/product/${p.id}`;
  const canBuy = p.available && p.stock > 0 && p.acceptsOrders;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description ?? undefined,
    image: p.images.map((i) => (i.startsWith("http") ? i : `${siteUrl()}${i}`)),
    offers: {
      "@type": "Offer",
      priceCurrency: "AFN",
      price: p.price,
      availability: canBuy ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <ProductViewBeacon id={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="breadcrumb">
        <Link href="/products" className="hover:text-ink">{t.nav.market}</Link>
        {p.categorySlug && (<><span>/</span><Link href={`/products?category=${p.categorySlug}`} className="hover:text-ink">{p.categoryName}</Link></>)}
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Gallery images={p.images} alt={p.title} />

        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-black leading-snug sm:text-3xl">{p.title}</h1>
            <p className="mt-3 text-3xl font-black text-brand-800">{fmtMoney(p.price)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!p.available ? (
                <Badge tone="gray">{M.unavailable}</Badge>
              ) : p.stock <= 0 ? (
                <Badge tone="red">{M.soldOut}</Badge>
              ) : p.stock <= 3 ? (
                <Badge tone="amber">{fill(M.onlyLeft, { n: fmtNum(p.stock) })}</Badge>
              ) : (
                <Badge tone="green"><Check className="size-3" />{M.inStock}</Badge>
              )}
              {p.categoryName && <Badge>{p.categoryName}</Badge>}
            </div>
          </div>

          {!p.acceptsOrders && <Alert tone="amber">{t.shop.notAccepting}</Alert>}

          <BuyBox
            item={{
              productId: p.id,
              shopId: p.shopId,
              shopSlug: p.shopSlug,
              shopName: p.shopName,
              title: p.title,
              price: p.price,
              image: p.images[0] ?? null,
              max: p.available ? p.stock : 0,
              deliveryFee: p.deliveryFee,
              acceptsOrders: p.acceptsOrders,
            }}
          />

          <div className="space-y-2.5 rounded-2xl bg-sand/70 p-4 text-sm">
            <p className="flex items-start gap-2"><Banknote className="mt-1 size-4 shrink-0 text-brand-600" />{p.paymentNote ?? M.cashOnDelivery}</p>
            <p className="flex items-start gap-2"><Truck className="mt-1 size-4 shrink-0 text-brand-600" />{M.delivery}: {p.deliveryFee ? fmtMoney(p.deliveryFee) : t.shop.free}{p.deliveryAreas ? ` — ${p.deliveryAreas}` : ""}</p>
          </div>

          {p.description && (
            <section>
              <h2 className="mb-2 text-lg font-extrabold">{t.common.description}</h2>
              <p className="whitespace-pre-line leading-8 text-muted">{p.description}</p>
            </section>
          )}

          {/* Seller */}
          <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <p className="mb-3 text-xs font-semibold text-faint">{M.seller}</p>
            <div className="flex items-center gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-brand-600">
                {p.shopLogo ? <Photo src={p.shopLogo} alt={p.shopName} sizes="56px" /> : <div className="grid size-full place-items-center text-xl font-black text-white">{p.shopName.slice(0, 1)}</div>}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/shop/${p.shopSlug}`} className="block truncate font-extrabold hover:text-brand-700">{p.shopName}</Link>
                <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{p.city}{p.shopArea ? ` · ${p.shopArea}` : ""}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/shop/${p.shopSlug}`} className={btn("outline", "sm")}>{M.visitShop}</Link>
              {p.shopWhatsapp && (
                <a href={whatsappUrl(p.shopWhatsapp, `سلام، دربارهٔ «${p.title}» می‌خواستم بپرسم:`)} target="_blank" rel="noopener noreferrer" className={btn("primary", "sm")}>
                  <MessageCircle className="size-4" />{M.whatsappOrder}
                </a>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-bold text-muted">{t.share.title}</h2>
            <ShareButtons compact url={url} message={fill(t.share.productMessage, { title: p.title, price: fmtMoney(p.price), shop: p.shopName })} imageUrl={p.images[0] ?? null} />
          </section>

          <ReportForm productId={p.id} />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-extrabold">{M.related}</h2>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}

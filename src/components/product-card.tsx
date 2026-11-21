import Link from "next/link";
import { MapPin } from "lucide-react";
import { t } from "@/i18n";
import { fmtMoney } from "@/lib/format";
import type { ProductCardData, ShopCardData } from "@/data/catalog";
import { AddToCartButton } from "./cart";
import { ImagePlaceholder, Photo } from "./media";
import { Badge } from "./ui";

export function ProductCard({ p, hideShop }: { p: ProductCardData; hideShop?: boolean }) {
  const soldOut = p.stock <= 0;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
      <Link href={`/product/${p.id}`} className="block" aria-label={p.title}>
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          {p.image ? (
            <Photo
              src={p.image}
              alt={p.title}
              sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw"
              className="transition duration-500 group-hover:scale-105"
            />
          ) : (
            <ImagePlaceholder />
          )}
          {soldOut && (
            <div className="absolute inset-0 grid place-items-center bg-white/60">
              <Badge tone="gray" className="bg-surface text-sm">
                {t.market.soldOut}
              </Badge>
            </div>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Link href={`/product/${p.id}`} className="line-clamp-2 min-h-[2.9em] text-[15px] font-bold leading-snug hover:text-brand-700">
          {p.title}
        </Link>
        {!hideShop && (
          <Link
            href={`/shop/${p.shopSlug}`}
            className="flex items-center gap-1 truncate text-xs text-muted hover:text-brand-700"
          >
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">
              {p.shopName} · {p.city}
            </span>
          </Link>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          <span className="text-[15px] font-extrabold text-brand-800">{fmtMoney(p.price)}</span>
          <AddToCartButton
            compact
            size="sm"
            className="!h-9 !w-9 !rounded-lg !px-0"
            item={{
              productId: p.id,
              shopId: p.shopId,
              shopSlug: p.shopSlug,
              shopName: p.shopName,
              title: p.title,
              price: p.price,
              image: p.image,
              max: p.stock,
              deliveryFee: p.deliveryFee,
              acceptsOrders: p.acceptsOrders,
            }}
          />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, hideShop }: { items: ProductCardData[]; hideShop?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} hideShop={hideShop} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="skeleton aspect-[4/5]" />
          <div className="space-y-2 p-3">
            <div className="skeleton h-4 w-4/5 rounded" />
            <div className="skeleton h-3 w-2/5 rounded" />
            <div className="skeleton h-5 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShopCard({ s }: { s: ShopCardData }) {
  return (
    <Link
      href={`/shop/${s.slug}`}
      className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-pop"
    >
      <div className="relative h-28 bg-gradient-to-br from-brand-100 via-brand-50 to-saffron-100">
        {s.coverUrl && <Photo src={s.coverUrl} alt="" sizes="(min-width:1024px) 30vw, 90vw" />}
      </div>
      <div className="relative px-4 pb-4 pt-9">
        <div className="absolute -top-8 start-4 size-16 overflow-hidden rounded-2xl border-4 border-surface bg-brand-600 shadow">
          {s.logoUrl ? (
            <Photo src={s.logoUrl} alt={s.name} sizes="64px" />
          ) : (
            <div className="grid size-full place-items-center text-2xl font-black text-white">{s.name.slice(0, 1)}</div>
          )}
        </div>
        <h3 className="truncate text-lg font-extrabold group-hover:text-brand-700">{s.name}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
          <MapPin className="size-3" />
          {s.city}
          {s.area ? ` · ${s.area}` : ""}
        </p>
        {s.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{s.description}</p>}
      </div>
    </Link>
  );
}

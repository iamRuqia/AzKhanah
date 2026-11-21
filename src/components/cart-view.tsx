"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
import { refreshCartAction } from "@/actions/cart";
import { checkoutAction } from "@/actions/orders";
import { enabledCities } from "@/config/cities";
import { t } from "@/i18n";
import { fmtMoney, fmtNum } from "@/lib/format";
import { useCart } from "./cart";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "./form";
import { Photo, ImagePlaceholder } from "./media";
import { Alert, Card, EmptyState, LinkButton, Skeleton } from "./ui";

export function CartView() {
  const { items, ready, setQty, remove, replaceAll } = useCart();
  const [note, setNote] = useState<string | null>(null);
  const cities = enabledCities();

  // Refresh prices/stock from the server once the cart is loaded.
  useEffect(() => {
    if (!ready || items.length === 0) return;
    let cancelled = false;
    refreshCartAction(items.map((i) => i.productId))
      .then((fresh) => {
        if (cancelled) return;
        const map = new Map(fresh.map((f) => [f.productId, f]));
        let changed = false;
        const next = items
          .filter((i) => {
            const f = map.get(i.productId);
            if (!f || !f.available) {
              changed = true;
              return false;
            }
            return true;
          })
          .map((i) => {
            const f = map.get(i.productId)!;
            if (f.price !== i.price) changed = true;
            return { ...i, title: f.title, price: f.price, image: f.image, max: f.stock, deliveryFee: f.deliveryFee, acceptsOrders: f.acceptsOrders, qty: Math.min(i.qty, Math.max(f.stock, 1)) };
          });
        if (changed) {
          replaceAll(next);
          setNote(t.cart.priceChanged);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // run once when the cart becomes ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const groups = useMemo(() => {
    const m = new Map<string, { shopName: string; shopSlug: string; deliveryFee: number; acceptsOrders: boolean; lines: typeof items }>();
    for (const i of items) {
      const g = m.get(i.shopId) ?? { shopName: i.shopName, shopSlug: i.shopSlug, deliveryFee: i.deliveryFee, acceptsOrders: i.acceptsOrders, lines: [] };
      g.lines.push(i);
      m.set(i.shopId, g);
    }
    return [...m.values()];
  }, [items]);

  if (!ready) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-7" />}
        title={t.cart.empty}
        body={t.cart.emptyBody}
        action={<LinkButton href="/products">{t.cart.browse}</LinkButton>}
      />
    );
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const delivery = groups.reduce((s, g) => s + g.deliveryFee, 0);
  const blocked = items.some((i) => i.max <= 0 || !i.acceptsOrders);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-5">
        {note && <Alert tone="amber">{note}</Alert>}
        {groups.map((g) => (
          <Card key={g.shopSlug} className="overflow-hidden">
            <Link href={`/shop/${g.shopSlug}`} className="flex items-center gap-2 border-b border-line bg-sand/60 px-4 py-3 text-sm font-bold hover:text-brand-700">
              <Store className="size-4 text-brand-600" />
              {t.cart.fromShop} {g.shopName}
              <span className="ms-auto text-xs font-normal text-muted">
                {t.cart.deliveryFee}: {g.deliveryFee ? fmtMoney(g.deliveryFee) : t.shop.free}
              </span>
            </Link>
            <ul className="divide-y divide-line">
              {g.lines.map((i) => (
                <li key={i.productId} className="flex gap-3 p-4">
                  <Link href={`/product/${i.productId}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-sand">
                    {i.image ? <Photo src={i.image} alt={i.title} sizes="80px" /> : <ImagePlaceholder />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/product/${i.productId}`} className="line-clamp-2 font-bold hover:text-brand-700">{i.title}</Link>
                      <button type="button" onClick={() => remove(i.productId)} aria-label={t.cart.remove} className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    {i.max <= 0 && <p className="text-sm font-semibold text-red-600">{t.market.soldOut}</p>}
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-line">
                        <button type="button" aria-label="-" disabled={i.qty <= 1} onClick={() => setQty(i.productId, i.qty - 1)} className="grid size-9 place-items-center disabled:opacity-40"><Minus className="size-4" /></button>
                        <span className="w-8 text-center font-extrabold tabular-nums">{fmtNum(i.qty)}</span>
                        <button type="button" aria-label="+" disabled={i.qty >= i.max} onClick={() => setQty(i.productId, i.qty + 1)} className="grid size-9 place-items-center disabled:opacity-40"><Plus className="size-4" /></button>
                      </div>
                      <p className="font-extrabold tabular-nums text-brand-800">{fmtMoney(i.price * i.qty)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
        {groups.length > 1 && <p className="text-sm text-muted">ℹ️ {t.cart.separateOrders}</p>}
      </div>

      {/* Summary + checkout */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="space-y-5 p-5">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">{t.cart.subtotal}</dt><dd className="tabular-nums">{fmtMoney(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">{t.cart.deliveryFee}</dt><dd className="tabular-nums">{delivery ? fmtMoney(delivery) : t.shop.free}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-lg font-black"><dt>{t.cart.grandTotal}</dt><dd className="tabular-nums text-brand-800">{fmtMoney(subtotal + delivery)}</dd></div>
          </dl>

          <ActionForm action={checkoutAction} className="space-y-4">
            <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ productId: i.productId, quantity: i.qty })))} />
            <h2 className="text-lg font-extrabold">{t.cart.yourInfo}</h2>
            <Field label={t.cart.fullName} name="name"><Input name="name" autoComplete="name" /></Field>
            <Field label={t.cart.phone} name="phone" hint={t.cart.phoneHint}>
              <Input name="phone" type="tel" inputMode="tel" autoComplete="tel" ltr placeholder="07XXXXXXXX" />
            </Field>
            <Field label={t.cart.city} name="city">
              <Select name="city" defaultValue={cities[0]?.nameFa}>
                {cities.map((c) => <option key={c.slug} value={c.nameFa}>{c.nameFa}</option>)}
              </Select>
            </Field>
            <Field label={t.cart.address} name="address" hint={t.cart.addressHint}><Textarea name="address" rows={3} autoComplete="street-address" /></Field>
            <Field label={t.cart.note} name="note" hint={t.cart.noteHint} optional><Input name="note" /></Field>
            <p className="rounded-xl bg-brand-50 px-3.5 py-3 text-xs leading-6 text-brand-800">💵 {t.cart.codNote}</p>
            <SubmitButton size="lg" className="w-full" pendingText={t.cart.placing}>
              {blocked ? t.market.unavailable : t.cart.place}
            </SubmitButton>
          </ActionForm>
        </Card>
      </aside>
    </div>
  );
}

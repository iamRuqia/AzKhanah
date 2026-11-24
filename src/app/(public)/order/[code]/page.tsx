import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { cancelOrderByCodeAction } from "@/actions/orders";
import { ConfirmButton } from "@/components/confirm-button";
import { ImagePlaceholder, Photo } from "@/components/media";
import { OrderTimeline, StatusBadge } from "@/components/order-ui";
import { Card } from "@/components/ui";
import { t } from "@/i18n";
import { fmtDateTime, fmtMoney, fmtNum, whatsappUrl } from "@/lib/format";
import { getOrderByCode } from "@/lib/orders-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t.order.title, robots: { index: false, follow: false } };

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await getOrderByCode(code.toUpperCase());
  if (!data) notFound();
  const { order, items, shopName, shopSlug, shopWhatsapp, shopPhone } = data;
  const contact = shopWhatsapp ?? shopPhone;
  const O = t.order;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">{O.title}</h1>
          <p className="mt-1 text-sm text-muted">{O.code}: <span className="ltr font-bold text-ink">{order.code}</span></p>
          <p className="text-xs text-faint">{O.placedOn}: {fmtDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <Card className="space-y-3 p-5">
        <OrderTimeline status={order.status} />
        <p className="text-center text-sm text-muted">{t.statusHelp[order.status]}</p>
        {(order.status === "rejected" || order.status === "cancelled") && order.rejectReason && <p className="text-center text-sm">{order.rejectReason}</p>}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-sand/60 px-5 py-3 text-sm">
          <span>{O.shop}: <Link href={`/shop/${shopSlug}`} className="font-extrabold hover:text-brand-700">{shopName}</Link></span>
        </div>
        <ul className="divide-y divide-line">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 px-5 py-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">{it.imageUrl ? <Photo src={it.imageUrl} alt={it.title} sizes="56px" /> : <ImagePlaceholder />}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{it.title}</p>
                <p className="text-sm text-muted">{fmtNum(it.quantity)} × {fmtMoney(it.unitPrice)}</p>
              </div>
              <p className="font-extrabold tabular-nums">{fmtMoney(it.unitPrice * it.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line p-5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t.cart.subtotal}</dt><dd className="tabular-nums">{fmtMoney(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t.cart.deliveryFee}</dt><dd className="tabular-nums">{order.deliveryFee ? fmtMoney(order.deliveryFee) : t.shop.free}</dd></div>
          <div className="flex justify-between text-base font-black"><dt>{t.common.total}</dt><dd className="tabular-nums text-brand-800">{fmtMoney(order.total)}</dd></div>
        </dl>
      </Card>

      <Card className="space-y-2 p-5 text-sm">
        <h2 className="text-base font-extrabold">{O.delivery}</h2>
        <p className="flex items-start gap-2"><MapPin className="mt-1 size-4 shrink-0 text-brand-600" />{order.deliveryCity} — {order.deliveryAddress}</p>
        {order.note && <p className="text-muted">{t.cart.note}: {order.note}</p>}
        <p className="text-xs text-faint">{t.market.cashOnDelivery}</p>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {contact && (
          <>
            <a href={whatsappUrl(contact, `سلام، دربارهٔ سفارش ${order.code}:`)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700">
              <MessageCircle className="size-5" />{O.contactShop}
            </a>
            <a href={`tel:${contact}`} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-5 font-semibold hover:bg-sand">
              <Phone className="size-4" />{t.market.callSeller}
            </a>
          </>
        )}
        {order.status === "pending" && (
          <ConfirmButton action={cancelOrderByCodeAction.bind(null, order.code)} confirmLabel={O.cancelConfirm} size="md">
            {O.cancel}
          </ConfirmButton>
        )}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { updateOrderStatusAction } from "@/actions/orders";
import { ImagePlaceholder, Photo } from "@/components/media";
import { OrderTimeline, StatusBadge } from "@/components/order-ui";
import { Alert, Button, Card } from "@/components/ui";
import { getOrderForSeller } from "@/data/seller";
import type { OrderStatus } from "@/db/schema";
import { fill, t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fmtDateTime, fmtMoney, fmtNum, whatsappUrl } from "@/lib/format";
import { fmtPhone } from "@/lib/phone";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: t.orders.detail };

export default async function SellerOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { shop } = await requireSeller();
  const { id } = await params;
  const { err } = await searchParams;
  if (!isUuid(id)) notFound();
  const data = await getOrderForSeller(shop.id, id); // scoped to this seller's shop
  if (!data) notFound();
  const { order, items } = data;
  const O = t.orders;

  const vars = { name: order.customerName, code: order.code, shop: shop.name };
  const msgByStatus: Partial<Record<OrderStatus, string>> = {
    accepted: O.customerMsgAccepted,
    processing: O.customerMsgProcessing,
    completed: O.customerMsgCompleted,
  };
  const waText = fill(msgByStatus[order.status] ?? O.customerMsgDefault, vars);
  const bind = (to: OrderStatus) => updateOrderStatusAction.bind(null, order.id, to);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowRight className="size-4" />
        {t.nav.orders}
      </Link>

      {err === "transition" && <Alert tone="red">{O.invalidTransition}</Alert>}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{O.detail}</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="ltr font-semibold">{order.code}</span> · {fmtDateTime(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <Card className="p-5">
        <OrderTimeline status={order.status} />
        {(order.status === "rejected" || order.status === "cancelled") && order.rejectReason && (
          <p className="mt-4 text-sm text-muted">
            {t.order.rejectReason}: {order.rejectReason}
          </p>
        )}
      </Card>

      {/* Workflow actions */}
      {order.status === "pending" && (
        <Card className="space-y-4 border-saffron-200 bg-saffron-50/60 p-5">
          <form action={bind("accepted")}>
            <Button type="submit" size="lg" className="w-full">
              <Check className="size-5" />
              {O.accept}
            </Button>
          </form>
          <details className="group">
            <summary className="cursor-pointer text-center text-sm font-bold text-red-700 hover:underline">{O.reject}</summary>
            <form action={bind("rejected")} className="mt-3 space-y-3">
              <label className="block text-sm font-semibold" htmlFor="reason">{O.rejectReasonLabel}</label>
              <input id="reason" name="reason" maxLength={200} className="h-12 w-full rounded-xl border border-line bg-surface px-3.5 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
              <Button type="submit" variant="danger" className="w-full">
                <X className="size-4" />
                {O.rejectConfirm}
              </Button>
            </form>
          </details>
        </Card>
      )}
      {order.status === "accepted" && (
        <div className="flex flex-wrap gap-3">
          <form action={bind("processing")} className="flex-1">
            <Button type="submit" size="lg" className="w-full">{O.startProcessing}</Button>
          </form>
          <form action={bind("cancelled")}>
            <Button type="submit" size="lg" variant="outline">{O.cancel}</Button>
          </form>
        </div>
      )}
      {order.status === "processing" && (
        <div className="flex flex-wrap gap-3">
          <form action={bind("completed")} className="flex-1">
            <Button type="submit" size="lg" className="w-full">
              <Check className="size-5" />
              {O.complete}
            </Button>
          </form>
          <form action={bind("cancelled")}>
            <Button type="submit" size="lg" variant="outline">{O.cancel}</Button>
          </form>
        </div>
      )}
      {(order.status === "rejected" || order.status === "cancelled") && <Alert tone="amber">{O.stockRestored}</Alert>}

      {/* Customer */}
      <Card className="space-y-4 p-5">
        <h2 className="text-lg font-extrabold">{O.customer}</h2>
        <div>
          <p className="font-bold">{order.customerName}</p>
          <p className="ltr text-start text-muted">{fmtPhone(order.customerPhone)}</p>
        </div>
        <p className="flex items-start gap-2 text-sm">
          <MapPin className="mt-1 size-4 shrink-0 text-brand-600" />
          <span>
            <span className="font-semibold">{order.deliveryCity}</span> — {order.deliveryAddress}
          </span>
        </p>
        {order.note && (
          <p className="rounded-xl bg-sand px-4 py-3 text-sm">
            <b>{O.note}:</b> {order.note}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <a href={whatsappUrl(order.customerPhone, waText)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            <MessageCircle className="size-4" />
            {O.messageCustomer}
          </a>
          <a href={`tel:${order.customerPhone}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-sand">
            <Phone className="size-4" />
            {O.callCustomer}
          </a>
        </div>
      </Card>

      {/* Items */}
      <Card className="overflow-hidden">
        <h2 className="p-5 pb-3 text-lg font-extrabold">{t.order.items}</h2>
        <ul className="divide-y divide-line">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 px-5 py-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                {it.imageUrl ? <Photo src={it.imageUrl} alt={it.title} sizes="56px" /> : <ImagePlaceholder />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{it.title}</p>
                <p className="text-sm text-muted">{fmtNum(it.quantity)} × {fmtMoney(it.unitPrice)}</p>
              </div>
              <p className="font-extrabold tabular-nums">{fmtMoney(it.unitPrice * it.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line bg-sand/50 p-5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t.cart.subtotal}</dt><dd className="tabular-nums">{fmtMoney(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t.cart.deliveryFee}</dt><dd className="tabular-nums">{order.deliveryFee ? fmtMoney(order.deliveryFee) : t.shop.free}</dd></div>
          <div className="flex justify-between text-base font-extrabold"><dt>{t.common.total}</dt><dd className="tabular-nums">{fmtMoney(order.total)}</dd></div>
        </dl>
      </Card>
    </div>
  );
}

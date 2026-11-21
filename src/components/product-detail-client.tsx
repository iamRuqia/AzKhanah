"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import clsx from "clsx";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { reportProductAction } from "@/actions/reports";
import { t } from "@/i18n";
import { fmtNum } from "@/lib/format";
import { AddToCartButton, useCart, type CartItem } from "./cart";
import { ActionForm, Field, Select, SubmitButton, Textarea } from "./form";
import { Button } from "./ui";

/** Main image + thumbnails. First image loads eagerly, the rest lazily (saves data). */
export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) {
    return <div className="grid aspect-square place-items-center rounded-3xl bg-gradient-to-br from-brand-50 via-sand to-saffron-50 text-6xl">🛍️</div>;
  }
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-sand">
        <Image
          key={images[i]}
          src={images[i]}
          alt={alt}
          fill
          priority={i === 0}
          sizes="(min-width:1024px) 40vw, 100vw"
          unoptimized={images[i].endsWith(".svg")}
          className="animate-fade-up object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="scroll-x mt-3 flex gap-2.5">
          {images.map((src, idx) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`${idx + 1}`}
              aria-current={idx === i}
              className={clsx("relative size-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:size-20", idx === i ? "border-brand-600" : "border-transparent opacity-70 hover:opacity-100")}
            >
              <Image src={src} alt="" fill sizes="80px" loading="lazy" unoptimized={src.endsWith(".svg")} className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BuyBox({ item }: { item: Omit<CartItem, "qty"> }) {
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const { add } = useCart();
  const max = Math.max(item.max, 0);
  const disabled = max <= 0 || !item.acceptsOrders;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-muted">{t.common.quantity}</span>
        <div className="inline-flex items-center rounded-xl border border-line bg-surface">
          <button type="button" aria-label="-" disabled={qty <= 1 || disabled} onClick={() => setQty((q) => q - 1)} className="grid size-11 place-items-center disabled:opacity-40">
            <Minus className="size-4" />
          </button>
          <span className="w-10 text-center text-lg font-extrabold tabular-nums">{fmtNum(qty)}</span>
          <button type="button" aria-label="+" disabled={qty >= max || disabled} onClick={() => setQty((q) => q + 1)} className="grid size-11 place-items-center disabled:opacity-40">
            <Plus className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          size="lg"
          disabled={disabled}
          className="min-w-44 flex-1"
          onClick={() => {
            add(item, qty);
            router.push("/cart");
          }}
        >
          <ShoppingBag className="size-5" />
          {disabled ? t.market.unavailable : t.cart.checkout}
        </Button>
        <AddToCartButton item={item} qty={qty} size="lg" className="!bg-brand-50 !text-brand-800 hover:!bg-brand-100" />
      </div>
    </div>
  );
}

export function ReportForm({ productId }: { productId: string }) {
  const M = t.market;
  return (
    <details className="rounded-2xl border border-line bg-surface">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-muted hover:text-ink">🚩 {M.reportListing}</summary>
      <div className="border-t border-line p-4">
        <ActionForm action={reportProductAction} className="space-y-4">
          <input type="hidden" name="productId" value={productId} />
          <Field label={M.reportReason} name="reason">
            <Select name="reason" defaultValue={M.reportReasons[0]}>
              {M.reportReasons.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label={M.reportDetails} name="details" optional>
            <Textarea name="details" rows={3} />
          </Field>
          <SubmitButton variant="secondary">{M.reportSend}</SubmitButton>
        </ActionForm>
      </div>
    </details>
  );
}

"use client";

import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";
import { useShop } from "@/lib/shop-context";
import { Price } from "./price";
import { Qty } from "./qty";

export function Purchase({ product }: { product: Product }) {
  const shop = useShop();
  const [qty, setQty] = useState(1);
  const inCart = shop.ready ? shop.lines.find((line) => line.slug === product.slug)?.qty : 0;

  return (
    <div className="buybox">
      <Price product={product} large />
      <div className="buy-row">
        <Qty qty={qty} label={product.name} onChange={(next) => setQty(Math.max(1, Math.min(24, next)))} />
        <button type="button" className="btn btn-primary" onClick={() => shop.add(product.slug, qty)}>
          به سبد بگذار
        </button>
      </div>
      {inCart ? <p className="fine">الان {formatNumber(inCart)} عدد از این جنس در سبد همین دستگاه است.</p> : null}
      <p className="fine">قیمت نمونه است. با این دکمه پرداختی انجام نمی‌شود.</p>
    </div>
  );
}

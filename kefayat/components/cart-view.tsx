"use client";

import Link from "next/link";
import { getProduct, salePrice } from "@/lib/catalog";
import { formatAfn } from "@/lib/format";
import { useShop } from "@/lib/shop-context";
import { ProductArt } from "./product-art";
import { Qty } from "./qty";

export function CartView() {
  const shop = useShop();
  const rows = shop.lines
    .map((line) => {
      const product = getProduct(line.slug);
      if (!product) return null;
      return { line, product, total: salePrice(product) * line.qty };
    })
    .filter((row) => row !== null);
  const sum = rows.reduce((total, row) => total + row.total, 0);

  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>سبد</h1>
        <p>جنس‌ها روی همین دستگاه می‌مانند. هنوز سفارشی ساخته نشده.</p>
      </header>
      {rows.length === 0 ? (
        <div className="panel empty">
          <ProductArt art="kolche" />
          <h2>سبد خالی است</h2>
          <p>از دسته‌ها یک جنس نمونه بردارید.</p>
          <Link className="btn btn-primary" href="/categories">
            دیدن دسته‌ها
          </Link>
        </div>
      ) : (
        <div className="panel">
          {rows.map(({ line, product, total }) => (
            <article className="cart-line" key={product.slug}>
              <Link href={`/product/${product.slug}`} aria-label={product.name}>
                <ProductArt art={product.art} />
              </Link>
              <div>
                <h2 className="line-title">
                  <Link href={`/product/${product.slug}`}>{product.name}</Link>
                </h2>
                <p className="unit">
                  {product.unit} · هر واحد <span dir="ltr">{formatAfn(salePrice(product))}</span>
                </p>
                <p className="price">
                  <span className="price-now" dir="ltr">
                    {formatAfn(total)}
                  </span>
                  <span className="sample">جمع نمونه</span>
                </p>
                <div className="line-actions">
                  <Qty
                    qty={line.qty}
                    label={product.name}
                    onChange={(qty) => {
                      if (qty < 1) shop.remove(product.slug);
                      else shop.setQty(product.slug, qty);
                    }}
                  />
                  <button type="button" className="linkish" onClick={() => shop.remove(product.slug)}>
                    بردار
                  </button>
                </div>
              </div>
            </article>
          ))}
          <p className="totals">
            <span>جمع سبد</span>
            <span dir="ltr">{formatAfn(sum)}</span>
          </p>
          <p className="fine">این جمع قیمت نمونه است و به افغانی حساب شده.</p>
          <Link className="btn btn-primary btn-block" href="/checkout">
            ادامه نمایش خرید
          </Link>
        </div>
      )}
    </div>
  );
}

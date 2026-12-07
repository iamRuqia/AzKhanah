"use client";

import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { useShop } from "@/lib/shop-context";
import { ProductArt } from "./product-art";
import { Price } from "./price";
import { Qty } from "./qty";

export function ProductCard({ product }: { product: Product }) {
  const shop = useShop();
  const line = shop.ready ? shop.lines.find((item) => item.slug === product.slug) : undefined;

  return (
    <article className="pcard">
      <Link href={`/product/${product.slug}`} className="pcard-media">
        <ProductArt art={product.art} />
        <span className="sr-only">{product.name}</span>
      </Link>
      <div className="pcard-body">
        <div className="badges">
          {product.offer != null && product.offer < product.price ? <span className="tag tag-offer">پیشنهاد</span> : null}
          {product.bestseller ? <span className="tag">پرفروش</span> : null}
          {product.madeByKefayat ? <span className="tag tag-own">پخت کفایت</span> : null}
        </div>
        <h3>
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="unit">{product.unit}</p>
        <Price product={product} />
        {line ? (
          <Qty
            qty={line.qty}
            label={product.name}
            onChange={(qty) => {
              if (qty < 1) shop.remove(product.slug);
              else shop.setQty(product.slug, qty);
            }}
          />
        ) : (
          <button type="button" className="btn btn-primary add-btn" onClick={() => shop.add(product.slug, 1)}>
            به سبد
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}

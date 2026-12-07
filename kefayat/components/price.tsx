import type { Product } from "@/lib/catalog";
import { salePrice } from "@/lib/catalog";
import { formatAfn } from "@/lib/format";

export function Price({ product, large = false }: { product: Product; large?: boolean }) {
  const now = salePrice(product);
  const discounted = product.offer != null && product.offer < product.price;
  return (
    <p className="price">
      <span className="price-now" dir="ltr" style={large ? { fontSize: "1.35rem" } : undefined}>
        {formatAfn(now)}
      </span>
      {discounted ? (
        <s className="price-was" dir="ltr">
          {formatAfn(product.price)}
        </s>
      ) : null}
      <span className="sample">قیمت نمونه</span>
    </p>
  );
}

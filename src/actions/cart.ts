"use server";

import { getCartSnapshot } from "@/data/catalog";
import { isUuid } from "@/lib/validation";

export type CartFresh = {
  productId: string;
  title: string;
  price: number;
  image: string | null;
  stock: number;
  available: boolean;
  deliveryFee: number;
  acceptsOrders: boolean;
};

/** Read-only: returns current data for the given product ids so the cart never shows stale prices. */
export async function refreshCartAction(ids: string[]): Promise<CartFresh[]> {
  const clean = Array.isArray(ids) ? ids.filter((i) => typeof i === "string" && isUuid(i)).slice(0, 60) : [];
  const rows = await getCartSnapshot(clean);
  return rows.map((r) => ({
    productId: r.id,
    title: r.title,
    price: r.price,
    image: r.image,
    stock: r.stock,
    available: r.available,
    deliveryFee: r.deliveryFee,
    acceptsOrders: r.acceptsOrders,
  }));
}

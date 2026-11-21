"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { t } from "@/i18n";
import { fmtNum } from "@/lib/format";
import { Button } from "./ui";

/** A cart line is a snapshot for display; the server re-reads real prices and stock when the order is placed. */
export type CartItem = {
  productId: string;
  shopId: string;
  shopSlug: string;
  shopName: string;
  title: string;
  price: number;
  image: string | null;
  qty: number;
  max: number;
  deliveryFee: number;
  acceptsOrders: boolean;
};

type CartCtx = {
  items: CartItem[];
  ready: boolean;
  count: number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  replaceAll: (items: CartItem[]) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "azk-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      /* private mode / corrupted — start empty */
    }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          setItems(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persist = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.qty, 0),
      add: (item, qty = 1) => {
        const existing = items.find((i) => i.productId === item.productId);
        const next = existing
          ? items.map((i) =>
              i.productId === item.productId ? { ...i, ...item, qty: Math.min(i.qty + qty, item.max || 99) } : i,
            )
          : [...items, { ...item, qty: Math.min(qty, item.max || 99) }];
        persist(next);
      },
      setQty: (productId, qty) =>
        persist(items.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, Math.min(qty, i.max || 99)) } : i))),
      remove: (productId) => persist(items.filter((i) => i.productId !== productId)),
      replaceAll: persist,
      clear: () => persist([]),
    }),
    [items, ready, persist],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside <CartProvider>");
  return c;
}

export function CartBadge() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={t.nav.cart}
      className="relative grid size-10 place-items-center rounded-xl text-ink transition hover:bg-sand"
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -end-0.5 grid min-w-5 place-items-center rounded-full bg-saffron-400 px-1 text-[11px] font-extrabold leading-5 text-ink">
          {fmtNum(count)}
        </span>
      )}
    </Link>
  );
}

export function AddToCartButton({
  item,
  qty = 1,
  className,
  size = "md",
  compact,
}: {
  item: Omit<CartItem, "qty">;
  qty?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  compact?: boolean;
}) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  const disabled = item.max <= 0 || !item.acceptsOrders;

  return (
    <Button
      type="button"
      size={size}
      variant={done ? "secondary" : "primary"}
      disabled={disabled}
      className={className}
      aria-label={t.market.addToCart}
      onClick={() => {
        add(item, qty);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
      {!compact && (done ? t.market.addedToCart : disabled ? t.market.unavailable : t.market.addToCart)}
    </Button>
  );
}

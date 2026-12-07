"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getProduct, salePrice } from "./catalog";
import { formatPlain } from "./format";

const CART_KEY = "kefayat-cart";
const ACCOUNT_KEY = "kefayat-account";
const ORDERS_KEY = "kefayat-demo-orders";
const NOTES_KEY = "kefayat-local-notes";

export type CartLine = { slug: string; qty: number };

export type Account = { name: string; phone: string };

export type DemoLine = { slug: string; name: string; qty: number; price: number };

export type DemoOrder = {
  id: string;
  at: string;
  name: string;
  phone: string;
  note: string;
  lines: DemoLine[];
  total: number;
};

export type LocalNote = { id: string; name: string; message: string; at: string };

type Shop = {
  ready: boolean;
  lines: CartLine[];
  count: number;
  account: Account | null;
  orders: DemoOrder[];
  notes: LocalNote[];
  announce: string;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clearCart: () => void;
  saveAccount: (account: Account) => void;
  clearAccount: () => void;
  placeDemo: (input: { name: string; phone: string; note: string }) => DemoOrder | null;
  clearOrders: () => void;
  saveNote: (input: { name: string; message: string }) => LocalNote | null;
  removeNote: (id: string) => void;
};

const ShopContext = createContext<Shop | null>(null);

function clamp(qty: number): number {
  return Math.max(1, Math.min(24, Math.round(qty)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function readCart(): CartLine[] {
  const value = readJson(CART_KEY);
  if (!Array.isArray(value)) return [];
  const lines: CartLine[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.slug !== "string" || typeof item.qty !== "number") continue;
    if (!getProduct(item.slug)) continue;
    lines.push({ slug: item.slug, qty: clamp(item.qty) });
  }
  return lines;
}

function readAccount(): Account | null {
  const value = readJson(ACCOUNT_KEY);
  if (!isRecord(value) || typeof value.name !== "string") return null;
  const name = value.name.trim().slice(0, 60);
  if (!name) return null;
  const phone = typeof value.phone === "string" ? value.phone.trim().slice(0, 20) : "";
  return { name, phone };
}

function readOrders(): DemoOrder[] {
  const value = readJson(ORDERS_KEY);
  if (!Array.isArray(value)) return [];
  return value.filter(isOrder).slice(0, 10);
}

function isOrder(value: unknown): value is DemoOrder {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.at === "string" && typeof value.name === "string" && Array.isArray(value.lines);
}

function readNotes(): LocalNote[] {
  const value = readJson(NOTES_KEY);
  if (!Array.isArray(value)) return [];
  return value.filter(isNote).slice(0, 20);
}

function isNote(value: unknown): value is LocalNote {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.message === "string" && typeof value.at === "string";
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private mode or a full disk should not break the page. */
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [notes, setNotes] = useState<LocalNote[]>([]);
  const [ready, setReady] = useState(false);
  const [announce, setAnnounce] = useState("");
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) {
      setLines(readCart());
      setAccount(readAccount());
      setOrders(readOrders());
      setNotes(readNotes());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeJson(CART_KEY, lines);
  }, [lines, ready]);

  useEffect(() => {
    if (!ready) return;
    if (account) writeJson(ACCOUNT_KEY, account);
    else localStorage.removeItem(ACCOUNT_KEY);
  }, [account, ready]);

  useEffect(() => {
    if (ready) writeJson(ORDERS_KEY, orders);
  }, [orders, ready]);

  useEffect(() => {
    if (ready) writeJson(NOTES_KEY, notes);
  }, [notes, ready]);

  const mark = () => {
    dirty.current = true;
  };

  const add = useCallback((slug: string, qty = 1) => {
    if (!getProduct(slug)) return;
    mark();
    setLines((current) => {
      const found = current.find((line) => line.slug === slug);
      if (!found) return [...current, { slug, qty: clamp(qty) }];
      return current.map((line) => (line.slug === slug ? { ...line, qty: clamp(line.qty + qty) } : line));
    });
    setAnnounce("به سبد گذاشته شد. این خرید واقعی نیست.");
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    mark();
    setLines((current) => {
      if (qty < 1) return current.filter((line) => line.slug !== slug);
      return current.map((line) => (line.slug === slug ? { ...line, qty: clamp(qty) } : line));
    });
  }, []);

  const remove = useCallback((slug: string) => {
    mark();
    setLines((current) => current.filter((line) => line.slug !== slug));
    setAnnounce("از سبد برداشته شد.");
  }, []);

  const clearCart = useCallback(() => {
    mark();
    setLines([]);
  }, []);

  const saveAccount = useCallback((next: Account) => {
    const name = next.name.trim().slice(0, 60);
    if (!name) return;
    mark();
    setAccount({ name, phone: next.phone.trim().slice(0, 20) });
    setAnnounce("حساب فقط روی همین دستگاه ماند.");
  }, []);

  const clearAccount = useCallback(() => {
    mark();
    setAccount(null);
    setAnnounce("حساب از همین دستگاه پاک شد.");
  }, []);

  const placeDemo = useCallback((input: { name: string; phone: string; note: string }) => {
    const name = input.name.trim().slice(0, 60);
    if (!name) return null;
    const priced: DemoLine[] = [];
    for (const line of lines) {
      const product = getProduct(line.slug);
      if (!product) continue;
      priced.push({ slug: product.slug, name: product.name, qty: line.qty, price: salePrice(product) });
    }
    if (priced.length === 0) return null;
    const order: DemoOrder = {
      id: `نمونه-${formatPlain(Date.now() % 100000)}`,
      at: new Date().toISOString(),
      name,
      phone: input.phone.trim().slice(0, 20),
      note: input.note.trim().slice(0, 400),
      lines: priced,
      total: priced.reduce((sum, line) => sum + line.price * line.qty, 0),
    };
    mark();
    setOrders((current) => [order, ...current].slice(0, 10));
    setLines([]);
    setAnnounce("رسید نمونه روی همین دستگاه ماند. پرداختی انجام نشد.");
    return order;
  }, [lines]);

  const clearOrders = useCallback(() => {
    mark();
    setOrders([]);
  }, []);

  const saveNote = useCallback((input: { name: string; message: string }) => {
    const message = input.message.trim().slice(0, 1000);
    if (!message) return null;
    const note: LocalNote = {
      id: `یادداشت-${formatPlain(Date.now() % 100000)}`,
      name: input.name.trim().slice(0, 60) || "بی‌نام",
      message,
      at: new Date().toISOString(),
    };
    mark();
    setNotes((current) => [note, ...current].slice(0, 20));
    setAnnounce("پیام فرستاده نشد و فقط روی همین دستگاه ماند.");
    return note;
  }, []);

  const removeNote = useCallback((id: string) => {
    mark();
    setNotes((current) => current.filter((note) => note.id !== id));
  }, []);

  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  const value = useMemo<Shop>(
    () => ({
      ready,
      lines,
      count,
      account,
      orders,
      notes,
      announce,
      add,
      setQty,
      remove,
      clearCart,
      saveAccount,
      clearAccount,
      placeDemo,
      clearOrders,
      saveNote,
      removeNote,
    }),
    [ready, lines, count, account, orders, notes, announce, add, setQty, remove, clearCart, saveAccount, clearAccount, placeDemo, clearOrders, saveNote, removeNote],
  );

  return (
    <ShopContext.Provider value={value}>
      {children}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </ShopContext.Provider>
  );
}

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  return shop;
}

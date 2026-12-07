"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { verifiedBranch } from "@/lib/content";
import { getProduct, salePrice } from "@/lib/catalog";
import { formatAfn, formatWhen } from "@/lib/format";
import type { DemoOrder } from "@/lib/shop-context";
import { useShop } from "@/lib/shop-context";

export function CheckoutView() {
  const shop = useShop();
  const [name, setName] = useState(shop.account?.name ?? "");
  const [phone, setPhone] = useState(shop.account?.phone ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [order, setOrder] = useState<DemoOrder | null>(null);

  useEffect(() => {
    if (!shop.ready || !shop.account) return;
    setName((current) => current || shop.account?.name || "");
    setPhone((current) => current || shop.account?.phone || "");
  }, [shop.ready, shop.account]);

  const rows = shop.lines
    .map((line) => {
      const product = getProduct(line.slug);
      if (!product) return null;
      return { name: product.name, qty: line.qty, total: salePrice(product) * line.qty };
    })
    .filter((row) => row !== null);
  const sum = rows.reduce((total, row) => total + row.total, 0);

  if (order) {
    return (
      <div className="wrap page">
        <div className="receipt" role="status">
          <p className="tag tag-offer">نمونه</p>
          <h1>رسید نمونه آماده شد</h1>
          <p className="banner">هیچ سفارشی به کفایت سوپرمارکت فرستاده نشد و هیچ پرداختی انجام نشده است. این رسید فقط روی همین دستگاه مانده.</p>
          <p>
            شماره نمایش: {order.id}
            <br />
            {formatWhen(order.at)}
          </p>
          <ol>
            {order.lines.map((line) => (
              <li key={line.slug}>
                {line.name} · {formatAfn(line.price)} × {line.qty}
              </li>
            ))}
          </ol>
          <p className="totals">
            <span>جمع نمونه</span>
            <span dir="ltr">{formatAfn(order.total)}</span>
          </p>
          <p>نام روی رسید: {order.name}</p>
          <p>محل نوشته‌شده در این نمایش: {verifiedBranch.line}. چیزی در شعبه رزرو نشده است.</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/account">
              دیدن حساب دستگاه
            </Link>
            <Link className="btn btn-line" href="/">
              برگشت به خانه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>تکمیل نمایش خرید</h1>
        <p>این مرحله فقط شکل یک خرید را نشان می‌دهد.</p>
      </header>
      <p className="banner">دکمه پایین سفارش واقعی نمی‌سازد، به صندوق وصل نیست و پولی کم نمی‌کند.</p>
      {rows.length === 0 ? (
        <div className="panel">
          <h2>سبد خالی است</h2>
          <Link className="btn btn-primary" href="/categories">
            انتخاب جنس
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <form
            className="panel stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) {
                setError("نام را بنویسید.");
                return;
              }
              const made = shop.placeDemo({ name, phone, note });
              if (!made) {
                setError("سبد برای این نمایش خالی است.");
                return;
              }
              setError("");
              setOrder(made);
            }}
          >
            <h2>نام روی رسید نمونه</h2>
            <label>
              نام
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required maxLength={60} />
            </label>
            <label>
              شماره موبایل، اگر خواستید
              <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" maxLength={20} />
            </label>
            <label>
              یادداشت
              <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={400} />
            </label>
            <p>در این نمایش، محل مراجعه همان شعبه تأییدشده است: {verifiedBranch.line}. رزروی انجام نمی‌شود.</p>
            {error ? <p role="alert">{error}</p> : null}
            <button className="btn btn-orange" type="submit">
              ساخت رسید نمونه
            </button>
          </form>
          <aside className="panel">
            <h2>جمع نمونه</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.name}>
                  {row.name} × {row.qty} · <span dir="ltr">{formatAfn(row.total)}</span>
                </li>
              ))}
            </ul>
            <p className="totals">
              <span>جمع</span>
              <span dir="ltr">{formatAfn(sum)}</span>
            </p>
            <p className="fine">همه رقم‌ها به افغانی است (؋ / AFN).</p>
          </aside>
        </div>
      )}
    </div>
  );
}

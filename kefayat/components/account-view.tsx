"use client";

import { useEffect, useState } from "react";
import { formatAfn, formatWhen } from "@/lib/format";
import { useShop } from "@/lib/shop-context";

export function AccountView() {
  const shop = useShop();
  const [name, setName] = useState(shop.account?.name ?? "");
  const [phone, setPhone] = useState(shop.account?.phone ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!shop.ready) return;
    setName(shop.account?.name ?? "");
    setPhone(shop.account?.phone ?? "");
  }, [shop.ready, shop.account]);

  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>حساب</h1>
        <p>این حساب فقط در حافظه همین مرورگر می‌ماند و به کفایت وصل نیست.</p>
      </header>
      <p className="banner">ورود واقعی، رمز و پیامک اینجا نیست. نامی که می‌نویسید از این دستگاه بیرون نمی‌رود.</p>
      <div className="checkout-grid">
        <form
          className="panel stack"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("نام را بنویسید.");
              return;
            }
            setError("");
            shop.saveAccount({ name, phone });
          }}
        >
          <h2>{shop.account ? `سلام، ${shop.account.name}` : "ذخیره نام روی دستگاه"}</h2>
          <label>
            نام
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={60} required />
          </label>
          <label>
            موبایل، اختیاری
            <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" maxLength={20} />
          </label>
          {error ? <p role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            ماندن روی همین دستگاه
          </button>
          {shop.account ? (
            <button
              className="btn btn-line"
              type="button"
              onClick={() => {
                shop.clearAccount();
                setName("");
                setPhone("");
              }}
            >
              پاک کردن حساب از این دستگاه
            </button>
          ) : null}
        </form>
        <section className="panel">
          <h2>رسیدهای نمونه</h2>
          {shop.orders.length === 0 ? (
            <p>هنوز رسید نمونه‌ای روی این دستگاه نیست.</p>
          ) : (
            <ul className="stack">
              {shop.orders.map((order) => (
                <li key={order.id}>
                  <strong>{order.id}</strong>
                  <br />
                  {formatWhen(order.at)} · <span dir="ltr">{formatAfn(order.total)}</span>
                  <br />
                  {order.lines.map((line) => line.name).join("، ")}
                </li>
              ))}
            </ul>
          )}
          {shop.orders.length > 0 ? (
            <button className="btn btn-line" type="button" onClick={shop.clearOrders}>
              پاک کردن رسیدهای نمونه
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}

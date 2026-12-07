"use client";

import { useMemo, useState } from "react";
import type { BandKey, Product, SortKey } from "@/lib/catalog";
import { filterProducts } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";
import { Crumbs } from "./crumbs";
import { ProductGrid } from "./product-card";

export function Listing({
  title,
  lead,
  crumbs,
  products,
}: {
  title: string;
  lead: string;
  crumbs: { href?: string; label: string }[];
  products: Product[];
}) {
  const [sort, setSort] = useState<SortKey>("featured");
  const [band, setBand] = useState<BandKey>("all");
  const [offersOnly, setOffersOnly] = useState(false);
  const shown = useMemo(() => filterProducts(products, { sort, band, offersOnly }), [products, sort, band, offersOnly]);

  return (
    <div className="wrap page">
      <header className="page-intro">
        <Crumbs items={crumbs} />
        <h1>{title}</h1>
        <p className="lede">{lead}</p>
      </header>
      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <label>
          مرتب‌سازی
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="featured">چینش ویترین</option>
            <option value="cheap">ارزان‌تر</option>
            <option value="dear">گران‌تر</option>
            <option value="name">نام</option>
          </select>
        </label>
        <fieldset className="chips">
          <legend>محدوده قیمت نمونه</legend>
          {(
            [
              ["all", "همه"],
              ["low", "تا ۱۰۰ افغانی"],
              ["mid", "۱۰۰ تا ۴۰۰"],
              ["high", "بیشتر از ۴۰۰"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="chip">
              <input type="radio" name="band" value={value} checked={band === value} onChange={() => setBand(value)} />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={offersOnly} onChange={(event) => setOffersOnly(event.target.checked)} />
          فقط پیشنهادها
        </label>
      </form>
      <p className="muted">{formatNumber(shown.length)} جنس · قیمت‌ها نمونه است</p>
      {shown.length === 0 ? (
        <div className="panel">
          <h2>با این فیلتر جنسی نماند</h2>
          <button
            type="button"
            className="btn btn-line"
            onClick={() => {
              setSort("featured");
              setBand("all");
              setOffersOnly(false);
            }}
          >
            پاک کردن فیلتر
          </button>
        </div>
      ) : (
        <ProductGrid products={shown} />
      )}
    </div>
  );
}

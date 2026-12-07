import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { searchProducts } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "جستجو",
  description: "جستجو در اجناس نمونه کفایت سوپرمارکت.",
};

function queryOf(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").slice(0, 80);
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = queryOf(params.q);
  const results = searchProducts(q);

  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>جستجو</h1>
        {q ? (
          <p>
            نتیجه برای «{q}»: {formatNumber(results.length)} جنس
          </p>
        ) : (
          <p>نام جنس را در نوار بالا بنویسید، مثلاً برنج، کچالو یا کلچه.</p>
        )}
      </header>
      {q && results.length === 0 ? (
        <div className="panel">
          <h2>جنسی با این نام پیدا نشد</h2>
          <p>کلمه را کوتاه‌تر بنویسید یا از دسته‌ها بروید.</p>
          <Link className="btn btn-primary" href="/categories">
            دسته‌ها
          </Link>
        </div>
      ) : null}
      {results.length > 0 ? <ProductGrid products={results} /> : null}
    </div>
  );
}

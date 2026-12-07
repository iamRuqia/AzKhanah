import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGlyph } from "@/components/icons";
import { categories, countIn } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "دسته‌ها",
  description: "ده دسته اجناس نمونه کفایت سوپرمارکت.",
};

export default function CategoriesPage() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>دسته‌ها</h1>
        <p>ده دسته برای ویترین. هر کارت به فهرست همان دسته می‌رود.</p>
      </header>
      <div className="cat-grid">
        {categories.map((category) => (
          <Link key={category.slug} href={`/category/${category.slug}`} className="cat-card">
            <span className="glyph">
              <CategoryGlyph slug={category.slug} />
            </span>
            <strong>{category.name}</strong>
            <span>{category.blurb}</span>
            <span>{formatNumber(countIn(category.slug))} جنس نمونه</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

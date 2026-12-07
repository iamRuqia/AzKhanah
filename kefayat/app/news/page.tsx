import type { Metadata } from "next";
import Link from "next/link";
import { news } from "@/lib/content";

export const metadata: Metadata = {
  title: "آشنایی",
  description: "دو نوشته کوتاه بر پایه معرفی عمومی کفایت سوپرمارکت.",
};

export default function NewsPage() {
  return (
    <div className="wrap page">
      <header className="page-intro">
        <h1>آشنایی</h1>
        <p>دو نوشته، فقط از نکته‌هایی که در معرفی سوپرمارکت آمده. خبر تازه‌ای به آن‌ها اضافه نشده.</p>
      </header>
      <div className="news-grid">
        {news.map((item) => (
          <Link key={item.slug} href={`/news/${item.slug}`} className="news-card">
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

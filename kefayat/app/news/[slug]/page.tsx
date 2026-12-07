import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { getNews, news } from "@/lib/content";

export function generateStaticParams() {
  return news.map((item) => ({ slug: item.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getNews(slug);
  if (!item) return { title: "نوشته" };
  return { title: item.title, description: item.summary };
}

export default async function NewsArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getNews(slug);
  if (!item) notFound();
  return (
    <article className="wrap page">
      <Crumbs
        items={[
          { href: "/", label: "خانه" },
          { href: "/news", label: "آشنایی" },
          { label: item.title },
        ]}
      />
      <header className="page-intro">
        <p className="kicker">بر پایه معرفی عمومی</p>
        <h1>{item.title}</h1>
      </header>
      {item.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </article>
  );
}

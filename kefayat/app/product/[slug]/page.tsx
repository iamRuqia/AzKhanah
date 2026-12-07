import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { ProductArt } from "@/components/product-art";
import { ProductGrid } from "@/components/product-card";
import { Purchase } from "@/components/purchase";
import { getCategory, getProduct, products, productsIn } from "@/lib/catalog";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "جنس" };
  return { title: product.name, description: product.summary };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  const category = getCategory(product.category);
  const related = productsIn(product.category).filter((item) => item.slug !== product.slug).slice(0, 4);

  return (
    <div className="wrap page">
      <Crumbs
        items={[
          { href: "/", label: "خانه" },
          { href: "/categories", label: "دسته‌ها" },
          { href: `/category/${product.category}`, label: category?.name ?? "دسته" },
          { label: product.name },
        ]}
      />
      <article className="detail-grid">
        <div className="detail-art">
          <ProductArt art={product.art} />
        </div>
        <div className="detail-copy">
          <p className="kicker">{category?.name}</p>
          <h1>{product.name}</h1>
          <p className="unit">{product.unit}</p>
          <div className="badges">
            {product.bestseller ? <span className="tag">پرفروش نمونه</span> : null}
            {product.madeByKefayat ? <span className="tag tag-own">پخت کفایت</span> : null}
          </div>
          <p>{product.summary}</p>
          <Purchase product={product} />
          <p>{product.detail}</p>
          <p className="fine">این جنس نمونه‌ای برای نمایش سایت است، نه فهرست رسمی فروش.</p>
        </div>
      </article>
      {related.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <h2>از همین دسته</h2>
            <Link href={`/category/${product.category}`}>همه</Link>
          </div>
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}

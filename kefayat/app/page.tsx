import Link from "next/link";
import { CategoryGlyph, PinIcon } from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { ProductGrid } from "@/components/product-card";
import { bestsellers, categories, countIn, offerProducts } from "@/lib/catalog";
import { news, origins, verifiedBranch } from "@/lib/content";
import { formatNumber } from "@/lib/format";

export default function HomePage() {
  const offers = offerProducts();
  const popular = bestsellers();

  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">کابل · از سال ۲۰۱۲</p>
          <h1>کفایت سوپرمارکت</h1>
          <p className="lede">
            بیش از ۱۵٬۰۰۰ قلم کالا از ترکیه، دبی، چین، روسیه و بازارهای دیگر. کلچه افغانی و کیک ترکی را هم خود کفایت می‌پزد.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-orange" href="/categories">
              دیدن دسته‌ها
            </Link>
            <Link className="btn btn-ghost" href="/branches">
              شعبه شهرنو
            </Link>
          </div>
        </div>
        <div className="hero-stall" aria-hidden="true">
          <ProductArt art="rice" />
          <ProductArt art="apple" />
          <ProductArt art="kolche" />
          <ProductArt art="tea" />
        </div>
      </section>

      <ul className="fact-row">
        <li>
          <strong>۲۰۱۲</strong>
          <span>آغاز با کفایت گروپ و نبی‌زاده گروپ</span>
        </li>
        <li>
          <strong>۱۵٬۰۰۰+</strong>
          <span>قلم کالا از چند بازار</span>
        </li>
        <li>
          <strong>کلچه و کیک</strong>
          <span>پخت خود سوپرمارکت</span>
        </li>
      </ul>

      <section className="section" aria-labelledby="cats-title">
        <div className="section-head">
          <h2 id="cats-title">دسته‌ها</h2>
          <Link href="/categories">همه</Link>
        </div>
        <div className="cat-grid">
          {categories.map((category) => (
            <Link key={category.slug} href={`/category/${category.slug}`} className="cat-card">
              <span className="glyph">
                <CategoryGlyph slug={category.slug} />
              </span>
              <strong>{category.name}</strong>
              <span>{formatNumber(countIn(category.slug))} جنس نمونه</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="offers-title">
        <div className="section-head">
          <h2 id="offers-title">پیشنهادها</h2>
          <Link href="/offers">همه</Link>
        </div>
        <ProductGrid products={offers.slice(0, 4)} />
      </section>

      <section className="section" aria-labelledby="best-title">
        <div className="section-head">
          <h2 id="best-title">پرفروش‌ها</h2>
          <Link href="/bestsellers">همه</Link>
        </div>
        <ProductGrid products={popular.slice(0, 4)} />
      </section>

      <section className="section" aria-labelledby="origin-title">
        <div className="section-head">
          <h2 id="origin-title">برند و مبدأ</h2>
        </div>
        <p className="muted">پخت خود کفایت، و بازارهایی که کالا از آن‌ها می‌آید. نام برند جداگانه‌ای اینجا ساخته نشده.</p>
        <ul className="origin-grid">
          <li className="origin origin-own">
            <Link href="/category/bakery">
              <strong>کفایت</strong>
              <span>کلچه افغانی و کیک ترکی، پخت خود سوپرمارکت</span>
            </Link>
          </li>
          {origins.map((origin) => (
            <li key={origin.id} className="origin">
              <strong>{origin.name}</strong>
              <span>مبدأ واردات</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="branch-title">
        <div className="section-head">
          <h2 id="branch-title">شعبه</h2>
          <Link href="/branches">جزئیات</Link>
        </div>
        <article className="branch-card">
          <div className="pin-row">
            <PinIcon />
            <div>
              <h3>شهرنو</h3>
              <p>{verifiedBranch.line}</p>
              <p className="fine">این تنها نشانی‌ای است که در منبع این صفحه نام داشت.</p>
            </div>
          </div>
        </article>
      </section>

      <section className="section" aria-labelledby="news-title">
        <div className="section-head">
          <h2 id="news-title">آشنایی</h2>
          <Link href="/news">هر دو نوشته</Link>
        </div>
        <div className="news-grid">
          {news.map((item) => (
            <Link key={item.slug} href={`/news/${item.slug}`} className="news-card">
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

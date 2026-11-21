import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Calculator,
  Check,
  ClipboardList,
  MessageCircle,
  Shirt,
  Store,
  Users,
  Zap,
  Gem,
  Palette,
  Bell,
} from "lucide-react";
import { t } from "@/i18n";
import { getLandingData } from "@/data/catalog";
import { CategoryIcon } from "@/components/media";
import { ProductGrid, ShopCard } from "@/components/product-card";
import { Card, EmptyState, LinkButton, SectionHeader } from "@/components/ui";
import { fmtMoney, fmtNum } from "@/lib/format";

export const dynamic = "force-dynamic";

async function load() {
  try {
    return await getLandingData();
  } catch (e) {
    console.error("landing data failed", e);
    return { categories: [], shops: [], products: [] };
  }
}

const benefitIcons = [Store, ClipboardList, Calculator, Banknote, Users, Zap];

export default async function LandingPage() {
  const { categories, shops, products } = await load();
  const L = t.landing;

  return (
    <>
      {/* ───── Hero ───── */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pattern-dots absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
        <div aria-hidden className="absolute -top-24 start-[-8rem] size-[26rem] rounded-full bg-brand-200/50 blur-3xl" />
        <div aria-hidden className="absolute -bottom-20 end-[-6rem] size-[22rem] rounded-full bg-saffron-200/50 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand-800">
              <span className="size-2 rounded-full bg-saffron-500" />
              {L.heroBadge}
            </span>
            <h1 className="mt-5 text-[2.6rem] font-black leading-[1.25] tracking-tight sm:text-6xl">
              <span className="text-brand-700">{L.heroTitleA}</span>
              <br />
              <span className="relative inline-block">
                {L.heroTitleB}
                <svg aria-hidden viewBox="0 0 200 12" className="absolute -bottom-2 start-0 w-full text-saffron-400" preserveAspectRatio="none">
                  <path d="M2 8c40-7 110-8 196-2" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-9 text-muted">{L.heroSub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/register" size="lg">
                {L.ctaStart}
                <ArrowLeft className="size-5" />
              </LinkButton>
              <LinkButton href="/products" size="lg" variant="outline">
                {L.ctaBrowse}
              </LinkButton>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-muted">
              <Check className="size-4 text-brand-600" />
              {L.heroNote}
            </p>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* ───── Categories ───── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeader title={L.categoriesTitle} sub={L.categoriesSub} href="/products" hrefLabel={t.common.viewAll} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.slice(0, 6).map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-5 text-center shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-pop"
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                <CategoryIcon name={c.icon} className="size-7" />
              </span>
              <span className="text-[15px] font-bold leading-snug">{c.nameFa}</span>
              {c.count > 0 && <span className="-mt-1 text-xs text-faint">{fmtNum(c.count)} {t.market.resultsCount}</span>}
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Featured shops ───── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeader title={L.shopsTitle} sub={L.shopsSub} href="/shops" hrefLabel={t.common.viewAll} />
        {shops.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((s) => (
              <ShopCard key={s.id} s={s} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Store className="size-7" />}
            title={L.emptyShops}
            action={<LinkButton href="/register">{L.ctaStart}</LinkButton>}
          />
        )}
      </section>

      {/* ───── Latest products ───── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeader title={L.productsTitle} sub={L.productsSub} href="/products" hrefLabel={t.common.viewAll} />
        {products.length ? <ProductGrid items={products} /> : <EmptyState title={L.emptyProducts} />}
      </section>

      {/* ───── How it works ───── */}
      <section id="how" className="scroll-mt-20 bg-sand/70 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold">{L.howTitle}</h2>
            <p className="mt-2 text-muted">{L.howSub}</p>
          </div>
          <ol className="grid gap-5 md:grid-cols-3">
            {L.steps.map((s, i) => (
              <li key={s.t} className="relative rounded-2xl border border-line bg-surface p-6 shadow-card">
                <span className="mb-4 grid size-11 place-items-center rounded-xl bg-brand-600 text-lg font-black text-white">
                  {fmtNum(i + 1)}
                </span>
                <h3 className="text-lg font-extrabold">{s.t}</h3>
                <p className="mt-2 leading-8 text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───── Benefits ───── */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-10 max-w-xl text-3xl font-extrabold leading-snug">{L.benefitsTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {L.benefits.map((b, i) => {
            const Icon = benefitIcons[i];
            return (
              <Card key={b.t} className="p-6">
                <span className="mb-4 grid size-12 place-items-center rounded-xl bg-saffron-50 text-saffron-600">
                  <Icon className="size-6" />
                </span>
                <h3 className="text-lg font-extrabold">{b.t}</h3>
                <p className="mt-2 leading-8 text-muted">{b.d}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* ───── CTA band ───── */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 px-6 py-14 text-center text-white sm:px-12">
          <div aria-hidden className="pattern-dots absolute inset-0 opacity-30 invert" />
          <div className="relative">
            <h2 className="text-3xl font-black sm:text-4xl">{L.ctaBandTitle}</h2>
            <p className="mx-auto mt-3 max-w-lg text-brand-100">{L.ctaBandSub}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <LinkButton href="/register" variant="accent" size="lg">
                {L.ctaStart}
              </LinkButton>
              <LinkButton href="/products" size="lg" className="!bg-white/10 !text-white hover:!bg-white/20">
                {L.ctaBrowse}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** Decorative preview of a seller storefront + live order notification. Illustration only. */
function HeroVisual() {
  const tiles = [
    { Icon: Shirt, name: "پیراهن گلدوزی", price: 2500, bg: "from-brand-100 to-brand-200" },
    { Icon: Gem, name: "گوشوارهٔ نقره", price: 1200, bg: "from-saffron-100 to-saffron-200" },
    { Icon: Palette, name: "جانماز دست‌دوز", price: 1800, bg: "from-saffron-100 to-brand-100" },
    { Icon: Shirt, name: "کلاه بافتنی", price: 600, bg: "from-brand-200 to-brand-100" },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:150ms]">
      <div className="absolute inset-x-6 -bottom-4 top-10 -rotate-3 rounded-[2rem] bg-brand-200/70" />
      <div className="relative overflow-hidden rounded-[2rem] border border-line bg-surface shadow-pop">
        <div className="h-28 bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800" />
        <div className="relative px-5 pb-5">
          <div className="-mt-9 flex items-end gap-3">
            <div className="grid size-[4.5rem] place-items-center rounded-2xl border-4 border-surface bg-saffron-400 text-2xl font-black text-ink shadow">
              گ
            </div>
            <div className="pb-1">
              <p className="font-extrabold">خیاطی گل‌سرخ</p>
              <p className="text-xs text-muted">کابل · شهرنو</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {tiles.map(({ Icon, name, price, bg }) => (
              <div key={name} className="overflow-hidden rounded-xl border border-line">
                <div className={`grid aspect-[5/4] place-items-center bg-gradient-to-br ${bg} text-brand-700/70`}>
                  <Icon className="size-9" />
                </div>
                <div className="px-2.5 py-2">
                  <p className="truncate text-[13px] font-bold">{name}</p>
                  <p className="text-xs font-extrabold text-brand-700">{fmtMoney(price)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute -end-3 top-8 flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-pop sm:-end-8">
        <span className="grid size-9 place-items-center rounded-xl bg-saffron-100 text-saffron-600">
          <Bell className="size-5" />
        </span>
        <span className="text-xs leading-5">
          <b className="block text-[13px]">سفارش تازه</b>
          {fmtMoney(4300)}
        </span>
      </div>
      <div className="absolute -end-2 bottom-10 flex items-center gap-2 rounded-2xl bg-brand-600 px-3.5 py-2.5 text-sm font-bold text-white shadow-pop sm:-end-6">
        <MessageCircle className="size-5" />
        واتساپ
      </div>
    </div>
  );
}

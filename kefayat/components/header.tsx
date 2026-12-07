"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CartIcon, UserIcon } from "./icons";
import { formatNumber } from "@/lib/format";
import { useShop } from "@/lib/shop-context";

const links: { href: string; label: string; also?: string[] }[] = [
  { href: "/", label: "خانه" },
  { href: "/categories", label: "دسته‌ها", also: ["/category"] },
  { href: "/offers", label: "پیشنهادها" },
  { href: "/bestsellers", label: "پرفروش‌ها" },
  { href: "/branches", label: "شعبه‌ها" },
  { href: "/about", label: "درباره" },
  { href: "/news", label: "اخبار" },
  { href: "/contact", label: "تماس" },
];

function current(pathname: string, href: string, also: string[] = []): boolean {
  if (href === "/") return pathname === "/";
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  return also.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function SearchForm({ id }: { id: string }) {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  return (
    <form action="/search" role="search" className="search-form">
      <label className="sr-only" htmlFor={id}>
        جستجو در اجناس
      </label>
      <input
        id={id}
        key={q}
        name="q"
        type="search"
        defaultValue={q}
        placeholder="جستجو، مثلاً برنج یا کلچه"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={80}
      />
      <button type="submit">جستجو</button>
    </form>
  );
}

function SearchFallback({ id }: { id: string }) {
  return (
    <form action="/search" role="search" className="search-form">
      <label className="sr-only" htmlFor={id}>
        جستجو در اجناس
      </label>
      <input id={id} name="q" type="search" placeholder="جستجو، مثلاً برنج یا کلچه" maxLength={80} />
      <button type="submit">جستجو</button>
    </form>
  );
}

function Badge({ count }: { count: number }) {
  if (count < 1) return null;
  return <span className="badge">{count > 99 ? formatNumber(99) : formatNumber(count)}</span>;
}

export function Header() {
  const pathname = usePathname();
  const shop = useShop();
  const count = shop.ready ? shop.count : 0;

  return (
    <header className="site-header">
      <div className="sticky-mini">
        <Link href="/" className="logo-link" aria-label="کفایت سوپرمارکت، صفحه خانه">
          <Image
            src="/brand/kefayat-logo.webp"
            alt=""
            width={341}
            height={169}
            priority
            className="logo"
            style={{ width: "112px", height: "auto" }}
          />
        </Link>
        <div className="search-desktop">
          <Suspense fallback={<SearchFallback id="q-desktop-wait" />}>
            <SearchForm id="q-desktop" />
          </Suspense>
        </div>
        <div className="icon-row">
          <Link href="/account" className="icon-btn" aria-label="حساب" aria-current={pathname === "/account" ? "page" : undefined}>
            <UserIcon />
            <span className="icon-label">حساب</span>
          </Link>
          <Link href="/cart" className="icon-btn" aria-label={count ? `سبد، ${formatNumber(count)} جنس` : "سبد"} aria-current={pathname === "/cart" ? "page" : undefined}>
            <CartIcon />
            <span className="icon-label">سبد</span>
            <Badge count={count} />
          </Link>
        </div>
        <div className="search-mobile">
          <Suspense fallback={<SearchFallback id="q-mobile-wait" />}>
            <SearchForm id="q-mobile" />
          </Suspense>
        </div>
      </div>
      <nav className="top-nav" aria-label="بخش‌ها">
        {links.map((link) => (
          <Link key={link.href} href={link.href} aria-current={current(pathname, link.href, link.also) ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
      <p className="demo-ribbon">نمایشی است. سفارش، پرداخت و حساب به کفایت وصل نیست و قیمت‌ها نمونه است.</p>
      <nav className="bottom-nav" aria-label="میانبر">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
          خانه
        </Link>
        <Link href="/categories" aria-current={current(pathname, "/categories", ["/category"]) ? "page" : undefined}>
          دسته‌ها
        </Link>
        <Link href="/cart" aria-current={pathname === "/cart" ? "page" : undefined}>
          سبد
          <Badge count={count} />
        </Link>
        <Link href="/account" aria-current={pathname === "/account" ? "page" : undefined}>
          حساب
        </Link>
      </nav>
    </header>
  );
}

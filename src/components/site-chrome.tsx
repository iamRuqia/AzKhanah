import Link from "next/link";
import { LayoutDashboard, LogIn, ShieldCheck } from "lucide-react";
import { t } from "@/i18n";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { logoutAction } from "@/actions/auth";
import { CartBadge } from "./cart";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { btn } from "./ui";

const links = [
  { href: "/products", label: t.nav.market },
  { href: "/shops", label: t.nav.shops },
  { href: "/track", label: t.nav.track },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  const home = user ? homeFor(user.role) : "/login";

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Logo />
        <nav className="ms-6 hidden items-center gap-1 md:flex" aria-label="main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-[15px] font-semibold text-muted transition hover:bg-sand hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <CartBadge />
          {user ? (
            <>
              <Link href={home} className={btn("secondary", "sm", "hidden sm:inline-flex")}>
                {user.role === "admin" ? <ShieldCheck className="size-4" /> : <LayoutDashboard className="size-4" />}
                {user.role === "admin" ? t.nav.admin : t.nav.dashboard}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={btn("ghost", "sm", "hidden sm:inline-flex")}>
                <LogIn className="size-4" />
                {t.nav.login}
              </Link>
              <Link href="/register" className={btn("primary", "sm", "hidden sm:inline-flex")}>
                {t.nav.startBusiness}
              </Link>
            </>
          )}
          <MobileMenu
            links={links}
            account={
              user
                ? { label: user.role === "admin" ? t.nav.admin : t.nav.dashboard, href: home, logout: t.nav.logout }
                : { label: t.nav.startBusiness, href: "/register", login: t.nav.login }
            }
            logoutAction={user ? logoutAction : undefined}
          />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const wa = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "");
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "ruqiaenayat398@gmail.com";
  return (
    <footer className="mt-20 bg-brand-900 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-7 text-brand-200">{t.landing.footerAbout}</p>
        </div>
        <FooterCol title={t.landing.footerBuyers}>
          <FooterLink href="/products">{t.nav.market}</FooterLink>
          <FooterLink href="/shops">{t.nav.shops}</FooterLink>
          <FooterLink href="/track">{t.nav.track}</FooterLink>
          <FooterLink href="/cart">{t.nav.cart}</FooterLink>
        </FooterCol>
        <FooterCol title={t.landing.footerSellers}>
          <FooterLink href="/register">{t.nav.startBusiness}</FooterLink>
          <FooterLink href="/login">{t.nav.login}</FooterLink>
          <FooterLink href="/#how">{t.landing.howTitle}</FooterLink>
        </FooterCol>
        <FooterCol title={t.landing.footerContact}>
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              {t.landing.footerWhatsapp}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className="hover:text-white">
              {email}
            </a>
          )}
          {!wa && !email && <span className="text-brand-300">{t.brand.nameFa} · {t.brand.nameEn}</span>}
        </FooterCol>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-brand-300">
        <div className="mb-2 flex justify-center gap-5">
          <Link href="/terms" className="hover:text-white">شرایط استفاده</Link>
          <Link href="/privacy" className="hover:text-white">حریم خصوصی</Link>
        </div>
        © {t.brand.nameFa} · AZ KHANA — {t.landing.rights}
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-3 text-sm font-bold text-white">{title}</h4>
      <div className="flex flex-col gap-2 text-sm text-brand-200">{children}</div>
    </div>
  );
}
function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="hover:text-white">
      {children}
    </Link>
  );
}

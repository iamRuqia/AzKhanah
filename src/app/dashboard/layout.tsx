import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { DashboardNav } from "@/components/dashboard-nav";
import { Logo } from "@/components/logo";
import { NewOrderWatcher } from "@/components/new-order-watcher";
import { Photo } from "@/components/media";
import { Alert } from "@/components/ui";
import { getPendingCount } from "@/data/seller";
import { releaseStaleOrders } from "@/lib/orders-service";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, shop } = await requireSeller();
  await releaseStaleOrders({ shopIds: [shop.id] }).catch(() => 0); // free stock held by unanswered orders
  const pending = await getPendingCount(shop.id);

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-e border-line bg-surface p-4 lg:flex">
        <Logo className="px-2 pt-1" />
        <Link href={`/shop/${shop.slug}`} className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 transition hover:bg-brand-100">
          <ShopAvatar name={shop.name} logo={shop.logoUrl} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-extrabold">{shop.name}</span>
            <span className="flex items-center gap-1 text-xs text-brand-700">
              {t.dashboard.viewShop} <ExternalLink className="size-3" />
            </span>
          </span>
        </Link>
        <DashboardNav variant="side" pending={pending} />
        <div className="mt-auto space-y-2 border-t border-line pt-4">
          <p className="truncate px-2 text-sm text-muted">{user.name}</p>
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-muted transition hover:bg-sand hover:text-ink">
              <LogOut className="size-5" />
              {t.nav.logout}
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur lg:hidden">
          <Logo />
          <Link href={`/shop/${shop.slug}`} className="flex items-center gap-2 rounded-full bg-brand-50 py-1 ps-1 pe-3 text-sm font-bold text-brand-800">
            <ShopAvatar name={shop.name} logo={shop.logoUrl} small />
            <span className="max-w-28 truncate">{shop.name}</span>
          </Link>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-10">
          {shop.status === "suspended" && <Alert tone="amber" className="mb-6">{t.dashboard.suspendedBanner}</Alert>}
          {children}
        </main>
      </div>

      <DashboardNav variant="bottom" pending={pending} />
      <NewOrderWatcher pending={pending} />
    </div>
  );
}

function ShopAvatar({ name, logo, small }: { name: string; logo: string | null; small?: boolean }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-600 font-black text-white ${small ? "size-7 rounded-full text-sm" : "size-11 text-lg"}`}>
      {logo ? <Photo src={logo} alt="" sizes="48px" /> : name.slice(0, 1)}
    </span>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Calculator, ClipboardList, House, Menu, Package, Settings, Users, type LucideIcon } from "lucide-react";
import { t } from "@/i18n";
import { fmtNum } from "@/lib/format";

type NavItem = { href: string; label: string; Icon: LucideIcon; exact?: boolean; badge?: boolean };

const items: NavItem[] = [
  { href: "/dashboard", label: t.nav.home, Icon: House, exact: true },
  { href: "/dashboard/orders", label: t.nav.orders, Icon: ClipboardList, badge: true },
  { href: "/dashboard/products", label: t.nav.products, Icon: Package },
  { href: "/dashboard/customers", label: t.nav.customers, Icon: Users },
  { href: "/dashboard/accounting", label: t.nav.accounting, Icon: Calculator },
  { href: "/dashboard/settings", label: t.nav.settings, Icon: Settings },
];

const bottomItems: NavItem[] = [
  items[0],
  items[1],
  items[2],
  items[3],
  { href: "/dashboard/more", label: t.nav.more, Icon: Menu },
];

export function DashboardNav({ variant, pending }: { variant: "side" | "bottom"; pending: number }) {
  const pathname = usePathname();
  const list = variant === "side" ? items : bottomItems;
  const active = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  // "More" is active for the pages it contains
  const moreActive = (href: string) =>
    href === "/dashboard/more" && (pathname.startsWith("/dashboard/accounting") || pathname.startsWith("/dashboard/settings") || pathname === href);

  if (variant === "side") {
    return (
      <nav className="flex flex-col gap-1" aria-label="dashboard">
        {list.map(({ href, label, Icon, exact, badge }) => {
          const on = active(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition",
                on ? "bg-brand-600 text-white shadow-sm" : "text-muted hover:bg-sand hover:text-ink",
              )}
            >
              <Icon className="size-5" />
              <span className="flex-1">{label}</span>
              {badge && pending > 0 && (
                <span className={clsx("grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-extrabold leading-6", on ? "bg-white text-brand-700" : "bg-saffron-400 text-ink")}>
                  {fmtNum(pending)}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label="dashboard"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 px-1 pt-1.5 backdrop-blur lg:hidden"
    >
      {list.map(({ href, label, Icon, exact, badge }) => {
        const on = active(href, exact) || moreActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={clsx("relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition", on ? "text-brand-700" : "text-faint")}
          >
            <span className={clsx("grid h-7 w-12 place-items-center rounded-full transition", on && "bg-brand-100")}>
              <Icon className="size-5" />
            </span>
            {label}
            {badge && pending > 0 && (
              <span className="absolute end-2.5 top-0 grid min-w-4 place-items-center rounded-full bg-saffron-400 px-1 text-[10px] font-extrabold leading-4 text-ink">
                {fmtNum(pending)}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

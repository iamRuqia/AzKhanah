"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { t } from "@/i18n";

const tabs = [
  { href: "/admin", label: t.admin.overview, exact: true },
  { href: "/admin/users", label: t.admin.users },
  { href: "/admin/shops", label: t.admin.shops },
  { href: "/admin/categories", label: t.admin.categories },
  { href: "/admin/reports", label: t.admin.reports },
  { href: "/admin/account", label: t.admin.account },
];

export function AdminNav() {
  const p = usePathname();
  return (
    <nav className="scroll-x mx-auto flex max-w-6xl gap-1 px-4" aria-label="admin">
      {tabs.map((tab) => {
        const on = tab.exact ? p === tab.href : p.startsWith(tab.href);
        return (
          <Link key={tab.href} href={tab.href} aria-current={on ? "page" : undefined} className={clsx("shrink-0 border-b-2 px-4 py-3 text-sm font-bold transition", on ? "border-brand-600 text-brand-800" : "border-transparent text-muted hover:text-ink")}>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

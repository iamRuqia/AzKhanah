"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { t } from "@/i18n";
import { btn } from "./ui";

type Account = { label: string; href: string; logout?: string; login?: string };

export function MobileMenu({
  links,
  account,
  logoutAction,
}: {
  links: { href: string; label: string }[];
  account: Account;
  logoutAction?: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t.nav.menu}
        className="grid size-10 place-items-center rounded-xl hover:bg-sand"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-16 animate-fade-up border-b border-line bg-canvas px-4 pb-5 pt-2 shadow-pop">
          <nav className="flex flex-col">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-2 py-3 text-base font-semibold hover:bg-sand">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-line pt-4">
            <Link href={account.href} className={btn("primary", "md")}>
              {account.label}
            </Link>
            {account.login && (
              <Link href="/login" className={btn("outline", "md")}>
                {account.login}
              </Link>
            )}
            {account.logout && logoutAction && (
              <form action={logoutAction}>
                <button className={btn("outline", "md", "w-full")}>{account.logout}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, ChevronLeft, ExternalLink, LogOut, Settings } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";

export const metadata: Metadata = { title: t.nav.more };

export default async function MorePage() {
  const { shop } = await requireSeller();
  const rows = [
    { href: "/dashboard/accounting", label: t.nav.accounting, Icon: Calculator },
    { href: "/dashboard/settings", label: t.nav.settings, Icon: Settings },
    { href: `/shop/${shop.slug}`, label: t.dashboard.viewShop, Icon: ExternalLink },
  ];
  return (
    <>
      <PageHeader title={t.nav.more} />
      <Card className="divide-y divide-line">
        {rows.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 p-4 font-semibold transition hover:bg-sand/60">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="size-5" />
            </span>
            <span className="flex-1">{label}</span>
            <ChevronLeft className="size-5 text-faint" />
          </Link>
        ))}
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-3 p-4 text-start font-semibold text-red-700 transition hover:bg-red-50">
            <span className="grid size-10 place-items-center rounded-xl bg-red-50">
              <LogOut className="size-5" />
            </span>
            {t.nav.logout}
          </button>
        </form>
      </Card>
    </>
  );
}

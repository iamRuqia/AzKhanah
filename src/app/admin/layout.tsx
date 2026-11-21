import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.title, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Logo />
          <span className="hidden items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white sm:inline-flex"><ShieldCheck className="size-3.5" />{t.admin.title}</span>
          <div className="ms-auto flex items-center gap-3">
            <Link href="/" className="hidden text-sm font-semibold text-muted hover:text-ink sm:block">{t.nav.home}</Link>
            <span className="hidden text-sm text-muted sm:block">{admin.name}</span>
            <form action={logoutAction}>
              <button aria-label={t.nav.logout} className="grid size-10 place-items-center rounded-xl text-muted hover:bg-sand hover:text-ink"><LogOut className="size-5" /></button>
            </form>
          </div>
        </div>
        <AdminNav />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}

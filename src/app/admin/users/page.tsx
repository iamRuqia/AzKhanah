import { Search } from "lucide-react";
import { setUserStatusAction } from "@/actions/admin";
import { ConfirmButton } from "@/components/confirm-button";
import { ResetPassword } from "@/components/reset-password";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { listUsers } from "@/data/admin";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { fmtPhone } from "@/lib/phone";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdmin();
  const { q } = await searchParams;
  const list = await listUsers(q);
  const A = t.admin;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{A.users}</h1>
      <form className="flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-faint" />
          <input name="q" defaultValue={q} placeholder={t.customers.searchPlaceholder} className="h-12 w-full rounded-xl border border-line bg-surface ps-11 pe-3 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
        </div>
        <Button type="submit" variant="secondary" className="h-12">{t.common.search}</Button>
      </form>
      {list.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <Card className="divide-y divide-line">
          {list.map((u) => (
            <div key={u.id} className="space-y-3 p-4">
              <div className="min-w-0">
                <p className="font-extrabold break-words">{u.name}</p>
                <p dir="ltr" className="whitespace-nowrap text-end text-sm text-muted">{fmtPhone(u.phone)}</p>
                <p className="text-xs text-faint">{A.joined}: {fmtDate(u.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={u.role === "admin" ? "violet" : "blue"}>{A.roles[u.role]}</Badge>
                <Badge tone={u.status === "active" ? "green" : "red"}>{u.status === "active" ? A.active : A.suspended}</Badge>
                {u.id !== admin.id && u.role !== "admin" && <ResetPassword userId={u.id} />}
                {u.id !== admin.id && (
                  u.status === "active" ? (
                    <ConfirmButton action={setUserStatusAction.bind(null, u.id, "suspended")} confirmLabel={A.confirmSuspend}>{A.suspend}</ConfirmButton>
                  ) : (
                    <form action={setUserStatusAction.bind(null, u.id, "active")}><Button type="submit" size="sm" variant="secondary">{A.activate}</Button></form>
                  )
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

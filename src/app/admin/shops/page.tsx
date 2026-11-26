import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { setShopStatusAction } from "@/actions/admin";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { listShopsAdmin } from "@/data/admin";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, fmtNum } from "@/lib/format";
import { fmtPhone } from "@/lib/phone";

export default async function AdminShops() {
  await requireAdmin();
  const list = await listShopsAdmin();
  const A = t.admin;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{A.shops}</h1>
      {list.length === 0 ? (
        <EmptyState title={t.landing.emptyShops} />
      ) : (
        <Card className="divide-y divide-line">
          {list.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/shop/${s.slug}`} className="inline-flex items-center gap-1.5 font-extrabold hover:text-brand-700">
                  {s.name}
                  <ExternalLink className="size-3.5 text-faint" />
                </Link>
                <p className="text-sm text-muted">{A.owner}: {s.ownerName} · <span className="ltr">{fmtPhone(s.ownerPhone)}</span></p>
                <p className="text-xs text-faint">{s.city} · {A.productsCount}: {fmtNum(s.productCount)} · {A.ordersCount}: {fmtNum(s.orderCount)} · {fmtDate(s.createdAt)}</p>
              </div>
              <Badge tone={s.status === "active" ? "green" : "red"}>{s.status === "active" ? A.active : A.suspended}</Badge>
              {s.status === "active" ? (
                <ConfirmButton action={setShopStatusAction.bind(null, s.id, "suspended")} confirmLabel={A.confirmSuspend}>{A.suspend}</ConfirmButton>
              ) : (
                <form action={setShopStatusAction.bind(null, s.id, "active")}><Button type="submit" size="sm" variant="secondary">{A.activate}</Button></form>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

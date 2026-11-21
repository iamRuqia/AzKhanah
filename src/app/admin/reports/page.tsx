import Link from "next/link";
import { Flag } from "lucide-react";
import { moderateReportAction } from "@/actions/admin";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { listReportsAdmin } from "@/data/admin";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { fmtRelative } from "@/lib/format";

export default async function AdminReports() {
  await requireAdmin();
  const list = await listReportsAdmin();
  const A = t.admin;
  const statusLabel = { open: A.reportOpen, resolved: A.reportResolved, dismissed: A.reportDismissed } as const;
  const tone = { open: "amber", resolved: "green", dismissed: "gray" } as const;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{A.reports}</h1>
      {list.length === 0 ? (
        <EmptyState icon={<Flag className="size-7" />} title={A.noReports} />
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <Card key={r.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={tone[r.status]}>{statusLabel[r.status]}</Badge>
                {r.productStatus === "hidden" && <Badge tone="red">{t.products.statusHidden}</Badge>}
                <span className="ms-auto text-xs text-faint">{fmtRelative(r.createdAt)}</span>
              </div>
              <div>
                <Link href={`/product/${r.productId}`} className="font-extrabold hover:text-brand-700">{r.productTitle}</Link>
                <p className="text-sm text-muted">{r.shopName}</p>
              </div>
              <p className="text-sm"><b>{A.reportReason}:</b> {r.reason}</p>
              {r.details && <p className="rounded-xl bg-sand px-3 py-2 text-sm">{r.details}</p>}
              <div className="flex flex-wrap gap-2">
                {r.status === "open" && (
                  <>
                    <form action={moderateReportAction.bind(null, r.id, "hide")}><Button type="submit" size="sm" variant="danger">{A.hideProduct}</Button></form>
                    <form action={moderateReportAction.bind(null, r.id, "resolve")}><Button type="submit" size="sm" variant="secondary">{A.resolve}</Button></form>
                    <form action={moderateReportAction.bind(null, r.id, "dismiss")}><Button type="submit" size="sm" variant="outline">{A.dismiss}</Button></form>
                  </>
                )}
                {r.productStatus === "hidden" && (
                  <form action={moderateReportAction.bind(null, r.id, "unhide")}><Button type="submit" size="sm" variant="outline">{A.unhideProduct}</Button></form>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

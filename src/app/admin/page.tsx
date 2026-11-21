import { Banknote, ClipboardList, Flag, Package, Store, UserPlus, Users, UserCheck } from "lucide-react";
import { Badge, Card, StatCard } from "@/components/ui";
import { getPlatformStats, getRecentActivity } from "@/data/admin";
import { t } from "@/i18n";
import { fmtMoney, fmtNum, fmtRelative } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";

export default async function AdminHome() {
  await requireAdmin();
  const [s, activity] = await Promise.all([getPlatformStats(), getRecentActivity()]);
  const A = t.admin;
  const kindLabel = { user: A.newUser, shop: A.newShop, order: A.newOrder } as const;
  const tone = { user: "blue", shop: "green", order: "amber" } as const;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{A.overview}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={A.stats.users} value={fmtNum(s.users)} icon={<Users className="size-5" />} />
        <StatCard label={A.stats.sellers} value={fmtNum(s.sellers)} icon={<UserCheck className="size-5" />} />
        <StatCard label={A.stats.shops} value={fmtNum(s.shops)} icon={<Store className="size-5" />} />
        <StatCard label={A.stats.products} value={fmtNum(s.products)} icon={<Package className="size-5" />} />
        <StatCard label={A.stats.orders} value={fmtNum(s.orders)} icon={<ClipboardList className="size-5" />} />
        <StatCard label={A.stats.reports} value={fmtNum(s.openReports)} icon={<Flag className="size-5" />} tone="saffron" />
        <StatCard label={A.stats.gmv} value={fmtMoney(s.gmv)} icon={<Banknote className="size-5" />} tone="ink" />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-extrabold">{A.recentActivity}</h2>
        <Card className="divide-y divide-line">
          {activity.map((a, i) => (
            <div key={i} className="flex items-center gap-3 p-4">
              <span className="grid size-9 place-items-center rounded-xl bg-sand"><UserPlus className="size-4 text-muted" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{a.title}</p>
                <p className="truncate text-xs text-muted">{a.detail}</p>
              </div>
              <Badge tone={tone[a.kind]}>{kindLabel[a.kind]}</Badge>
              <span className="w-24 text-end text-xs text-faint">{fmtRelative(a.at)}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}

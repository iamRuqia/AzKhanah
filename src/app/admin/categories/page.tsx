import { toggleCategoryAction } from "@/actions/admin";
import { EditCategoryForm, NewCategoryForm } from "@/components/category-forms";
import { CategoryIcon } from "@/components/media";
import { Badge, Button, Card } from "@/components/ui";
import { listCategoriesAdmin } from "@/data/admin";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { fmtNum } from "@/lib/format";

export default async function AdminCategories() {
  await requireAdmin();
  const list = await listCategoriesAdmin();
  const A = t.admin;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{A.categories}</h1>
      <Card className="p-5">
        <h2 className="mb-4 text-lg font-extrabold">{A.addCategory}</h2>
        <NewCategoryForm />
      </Card>
      <Card className="divide-y divide-line">
        {list.map((c) => (
          <div key={c.id} className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><CategoryIcon name={c.icon} className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{c.nameFa}</p>
                <p className="ltr text-start text-xs text-faint">{c.slug} · {fmtNum(c.productCount)} {t.market.productsCount}</p>
              </div>
              <Badge tone={c.active ? "green" : "gray"}>{c.active ? A.active : A.disable}</Badge>
              <form action={toggleCategoryAction.bind(null, c.id, !c.active)}>
                <Button type="submit" size="sm" variant="outline">{c.active ? A.disable : A.enable}</Button>
              </form>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-brand-700">{t.common.edit}</summary>
              <div className="mt-3 rounded-xl bg-sand/60 p-4"><EditCategoryForm id={c.id} nameFa={c.nameFa} icon={c.icon} sortOrder={c.sortOrder} /></div>
            </details>
          </div>
        ))}
      </Card>
    </div>
  );
}

import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { changePasswordAction } from "@/actions/auth";
import { updateShopAction } from "@/actions/shop";
import { ActionForm, Field, Input, PasswordInput, Select, SubmitButton, Switch, Textarea } from "@/components/form";
import { ImageUploader } from "@/components/image-uploader";
import { CopyLink, ShareButtons } from "@/components/share";
import { Card, PageHeader } from "@/components/ui";
import { CITIES, enabledCities } from "@/config/cities";
import { db, schema } from "@/db";
import { fill, t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/format";

export const metadata: Metadata = { title: t.settings.title };

export default async function SettingsPage() {
  const { shop } = await requireSeller();
  const [settings] = await db.select().from(schema.shopSettings).where(eq(schema.shopSettings.shopId, shop.id)).limit(1);
  const S = t.settings;
  const O = t.onboarding;
  const shopUrl = `${siteUrl()}/shop/${shop.slug}`;
  const cities = enabledCities();
  const areas = CITIES.find((c) => c.nameFa === shop.city)?.areas ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={S.title} />

      <Card className="space-y-4 p-5">
        <h2 className="text-lg font-extrabold">{S.shareSection}</h2>
        <CopyLink url={shopUrl} label={t.dashboard.shopLink} />
        <ShareButtons compact url={shopUrl} message={fill(t.share.shopMessage, { name: shop.name })} imageUrl={null} />
        <p className="text-xs text-muted">{S.slugLocked}</p>
      </Card>

      <ActionForm action={updateShopAction} className="space-y-6">
        <Card className="space-y-5 p-5">
          <h2 className="text-lg font-extrabold">{S.shopInfo}</h2>
          <Field label={O.shopName} name="shopName">
            <Input name="shopName" defaultValue={shop.name} />
          </Field>
          <Field label={O.shopDesc} name="description" optional>
            <Textarea name="description" defaultValue={shop.description ?? ""} />
          </Field>
          <div className="flex flex-wrap gap-6">
            <ImageUploader name="logoUrl" label={O.logo} initial={shop.logoUrl} shape="square" maxDim={512} />
          </div>
          <ImageUploader name="coverUrl" label={O.cover} initial={shop.coverUrl} shape="wide" maxDim={1600} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.common.city} name="city">
              <Select name="city" defaultValue={shop.city}>
                {cities.map((c) => <option key={c.slug} value={c.nameFa}>{c.nameFa}</option>)}
              </Select>
            </Field>
            <Field label={O.neighborhood} name="neighborhood" optional>
              <Input name="neighborhood" list="areas" defaultValue={shop.area ?? ""} />
              <datalist id="areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
            </Field>
          </div>
          <Field label={O.whatsapp} name="whatsapp" hint={O.whatsappHint} optional>
            <Input name="whatsapp" type="tel" inputMode="tel" ltr defaultValue={shop.whatsapp?.replace("+93", "0") ?? ""} />
          </Field>
        </Card>

        <Card className="space-y-5 p-5">
          <h2 className="text-lg font-extrabold">{S.orderSettings}</h2>
          <Switch name="acceptsOrders" label={S.acceptsOrders} description={S.acceptsOrdersHint} defaultChecked={settings?.acceptsOrders ?? true} />
          <Field label={S.deliveryAreas} name="deliveryAreas" hint={S.deliveryAreasHint} optional>
            <Input name="deliveryAreas" defaultValue={settings?.deliveryAreas ?? ""} />
          </Field>
          <Field label={S.deliveryFee} name="deliveryFee" hint={S.deliveryFeeHint} optional>
            <Input name="deliveryFee" inputMode="numeric" ltr defaultValue={settings?.deliveryFee ?? 0} />
          </Field>
          <Field label={S.paymentNote} name="paymentNote" hint={S.paymentNoteHint} optional>
            <Textarea name="paymentNote" rows={3} defaultValue={settings?.paymentNote ?? ""} />
          </Field>
        </Card>
        <SubmitButton size="lg" className="w-full sm:w-auto sm:min-w-48">{t.common.save}</SubmitButton>
      </ActionForm>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-extrabold">{S.changePassword}</h2>
        <ActionForm action={changePasswordAction} className="space-y-4">
          <Field label={S.currentPassword} name="current"><PasswordInput name="current" autoComplete="current-password" /></Field>
          <Field label={S.newPassword} name="password" hint={t.auth.passwordHint}><PasswordInput name="password" autoComplete="new-password" /></Field>
          <Field label={t.auth.confirmLabel} name="confirm"><PasswordInput name="confirm" autoComplete="new-password" /></Field>
          <SubmitButton variant="secondary">{t.common.save}</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

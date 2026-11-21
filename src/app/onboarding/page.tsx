import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Camera, MapPin, Store } from "lucide-react";
import { createShopAction } from "@/actions/shop";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { ImageUploader } from "@/components/image-uploader";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";
import { enabledCities, CITIES } from "@/config/cities";
import { t } from "@/i18n";
import { getMyShop, requireUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: t.onboarding.title };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.role !== "seller") redirect(homeFor(user.role));
  if (await getMyShop(user.id)) redirect("/dashboard");

  const O = t.onboarding;
  const cities = enabledCities();
  const areas = CITIES.find((c) => c.enabled)?.areas ?? [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="mb-8 flex justify-center">
        <Logo />
      </div>
      <h1 className="text-center text-3xl font-black">{O.title}</h1>
      <p className="mx-auto mt-2 mb-8 max-w-md text-center text-muted">{O.sub}</p>

      <ActionForm action={createShopAction} className="space-y-6">
        <Card className="space-y-5 p-5 sm:p-6">
          <SectionTitle icon={<Store className="size-5" />} title={O.stepShop} />
          <Field label={O.shopName} name="shopName" hint={O.shopNameHint}>
            <Input name="shopName" />
          </Field>
          <Field label={O.sellerName} name="sellerName">
            <Input name="sellerName" defaultValue={user.name} autoComplete="name" />
          </Field>
          <Field label={O.shopDesc} name="description" hint={O.shopDescHint} optional>
            <Textarea name="description" />
          </Field>
          <Field label={O.shopSlug} name="slug" hint={O.shopSlugHint} optional>
            <Input name="slug" ltr placeholder="my-shop" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </Field>
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <SectionTitle icon={<Camera className="size-5" />} title={O.stepPhotos} />
          <div className="flex flex-wrap gap-6">
            <ImageUploader name="avatarUrl" label={O.profilePhoto} shape="round" maxDim={512} />
            <ImageUploader name="logoUrl" label={O.logo} shape="square" maxDim={512} />
          </div>
          <ImageUploader name="coverUrl" label={O.cover} shape="wide" maxDim={1600} />
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <SectionTitle icon={<MapPin className="size-5" />} title={O.stepLocation} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.common.city} name="city" hint={cities.length === 1 ? O.cityOnlyKabul : undefined}>
              <Select name="city" defaultValue={cities[0]?.nameFa}>
                {cities.map((c) => (
                  <option key={c.slug} value={c.nameFa}>
                    {c.nameFa}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={O.neighborhood} name="neighborhood" optional>
              <Input name="neighborhood" list="areas" autoComplete="off" />
              <datalist id="areas">
                {areas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </Field>
          </div>
          <p className="-mt-2 text-xs leading-6 text-muted">{O.neighborhoodHint}</p>
          <Field label={O.whatsapp} name="whatsapp" hint={O.whatsappHint} optional>
            <Input name="whatsapp" type="tel" inputMode="tel" ltr defaultValue={user.phone.replace("+93", "0")} />
          </Field>
          <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">🔒 {O.privacyNote}</p>
        </Card>

        <SubmitButton size="lg" className="w-full" pendingText={t.common.saving}>
          {O.finish}
        </SubmitButton>
      </ActionForm>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-lg font-extrabold">
      <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      {title}
    </h2>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/actions/auth";
import { ActionForm, Field, Input, PasswordInput, SubmitButton } from "@/components/form";
import { allowedCountryCodes } from "@/config/phone";
import { t } from "@/i18n";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: t.auth.registerTitle };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <>
      <h1 className="text-2xl font-extrabold">{t.auth.registerTitle}</h1>
      <p className="mt-1 mb-6 text-sm text-muted">{t.auth.registerSub}</p>
      <ActionForm action={registerAction}>
        <Field label={t.auth.fullName} name="name">
          <Input name="name" autoComplete="name" />
        </Field>
        <Field label={t.auth.phoneLabel} name="phone" hint={allowedCountryCodes() === null ? t.auth.phoneHintIntl : t.auth.phoneHint}>
          <Input name="phone" type="tel" inputMode="tel" autoComplete="username" ltr placeholder="07XXXXXXXX" />
        </Field>
        <Field label={t.auth.passwordLabel} name="password" hint={t.auth.passwordHint}>
          <PasswordInput name="password" autoComplete="new-password" />
        </Field>
        <Field label={t.auth.confirmLabel} name="confirm">
          <PasswordInput name="confirm" autoComplete="new-password" />
        </Field>
        <p className="text-center text-xs leading-6 text-muted">
          با ساخت حساب، <Link href="/terms" className="font-bold text-brand-700 hover:underline">شرایط استفاده</Link> و <Link href="/privacy" className="font-bold text-brand-700 hover:underline">حریم خصوصی</Link> را می‌پذیرید.
        </p>
        <SubmitButton className="w-full" size="lg">
          {t.auth.registerButton}
        </SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-bold text-brand-700 hover:underline">
          {t.auth.loginButton}
        </Link>
      </p>
    </>
  );
}

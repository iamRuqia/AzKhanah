import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/actions/auth";
import { ActionForm, Field, Input, PasswordInput, SubmitButton } from "@/components/form";
import { allowedCountryCodes } from "@/config/phone";
import { t } from "@/i18n";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: t.auth.loginTitle };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const { next } = await searchParams;

  return (
    <>
      <h1 className="text-2xl font-extrabold">{t.auth.loginTitle}</h1>
      <p className="mt-1 mb-6 text-sm text-muted">{t.auth.loginSub}</p>
      <ActionForm action={loginAction}>
        {next && <input type="hidden" name="next" value={next} />}
        <Field label={t.auth.phoneLabel} name="phone" hint={allowedCountryCodes() === null ? t.auth.phoneHintIntl : t.auth.phoneHint}>
          <Input name="phone" type="tel" inputMode="tel" autoComplete="username" ltr placeholder="07XXXXXXXX" />
        </Field>
        <Field label={t.auth.passwordLabel} name="password">
          <PasswordInput name="password" autoComplete="current-password" />
        </Field>
        <SubmitButton className="w-full" size="lg">
          {t.auth.loginButton}
        </SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-bold text-brand-700 hover:underline">
          {t.auth.registerButton}
        </Link>
      </p>
    </>
  );
}

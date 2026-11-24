import { changePasswordAction } from "@/actions/auth";
import { ActionForm, Field, PasswordInput, SubmitButton } from "@/components/form";
import { Card } from "@/components/ui";
import { t } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { fmtPhone } from "@/lib/format";

/** The admin's own account: change password (the first admin password is generated at seed time and must be replaced). */
export default async function AdminAccountPage() {
  const admin = await requireAdmin();
  const S = t.settings;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{t.admin.account}</h1>
        <p className="mt-1 text-muted">{t.admin.accountSub}</p>
      </div>
      <Card className="p-5">
        <p className="font-bold">{admin.name}</p>
        <p className="ltr text-start text-sm text-muted">{fmtPhone(admin.phone)}</p>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 text-lg font-extrabold">{S.changePassword}</h2>
        <ActionForm action={changePasswordAction} className="space-y-4">
          <Field label={S.currentPassword} name="current">
            <PasswordInput name="current" autoComplete="current-password" />
          </Field>
          <Field label={S.newPassword} name="password" hint={t.auth.passwordHint}>
            <PasswordInput name="password" autoComplete="new-password" />
          </Field>
          <Field label={t.auth.confirmLabel} name="confirm">
            <PasswordInput name="confirm" autoComplete="new-password" />
          </Field>
          <SubmitButton>{t.common.save}</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

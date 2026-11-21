"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { resetUserPasswordAction } from "@/actions/admin";
import { t } from "@/i18n";
import type { FormState } from "@/lib/form-state";
import { Alert, Button } from "./ui";

/** Admin: reset a seller's password. Two-step (confirm), result shown exactly once. */
export function ResetPassword({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(resetUserPasswordAction.bind(null, userId), {} as FormState);
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const temp = state.ok ? state.data?.password : undefined;

  if (temp) {
    return (
      <div className="w-full basis-full space-y-2 rounded-xl border border-brand-200 bg-brand-50 p-3">
        <p className="text-sm text-brand-900">{state.message}</p>
        <div className="flex items-center gap-2">
          <code dir="ltr" className="flex-1 rounded-lg bg-surface px-3 py-2 text-center text-lg font-bold tracking-wider">{temp}</code>
          <Button
            type="button"
            size="sm"
            variant={copied ? "secondary" : "primary"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(temp);
                setCopied(true);
              } catch {}
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? t.common.copied : t.common.copy}
          </Button>
        </div>
      </div>
    );
  }

  if (!asking) {
    return (
      <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
        <KeyRound className="size-4" />
        {t.admin.resetPassword}
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted">{t.admin.resetQuestion}</span>
      <Button type="submit" size="sm" variant="danger" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {t.admin.resetConfirm}
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setAsking(false)}>
        {t.common.cancel}
      </Button>
      {state.error && <Alert tone="red" className="w-full">{state.error}</Alert>}
    </form>
  );
}

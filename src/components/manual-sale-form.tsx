"use client";

import { addManualSaleAction } from "@/actions/accounting";
import { t } from "@/i18n";
import { ActionForm, Field, Input, SubmitButton } from "./form";
import { JalaliDateField } from "./jalali-date-field";

/** Record a sale made outside the app (WhatsApp / in person) so income and profit are complete. */
export function ManualSaleForm({ today }: { today: string }) {
  const A = t.accounting;
  return (
    <ActionForm action={addManualSaleAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={A.manualAmount} name="amount">
          <Input name="amount" inputMode="numeric" ltr />
        </Field>
        <Field label={A.manualCost} name="cost" hint={A.manualCostHint} optional>
          <Input name="cost" inputMode="numeric" ltr />
        </Field>
        <Field label={A.manualDate} name="soldOn" hint={A.solarDate}>
          <JalaliDateField name="soldOn" defaultIso={today} />
        </Field>
        <Field label={A.expenseNote} name="note" hint={A.manualNoteHint} optional>
          <Input name="note" />
        </Field>
      </div>
      <SubmitButton>{A.manualAdd}</SubmitButton>
    </ActionForm>
  );
}

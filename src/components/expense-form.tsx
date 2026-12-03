"use client";

import { addExpenseAction } from "@/actions/accounting";
import { t } from "@/i18n";
import { ActionForm, Field, Input, Select, SubmitButton } from "./form";
import { JalaliDateField } from "./jalali-date-field";

export function ExpenseForm({ today }: { today: string }) {
  const A = t.accounting;
  return (
    <ActionForm action={addExpenseAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={A.expenseCategory} name="category">
          <Select name="category" defaultValue="materials">
            {Object.entries(A.expenseCategories).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={A.expenseAmount} name="amount">
          <Input name="amount" inputMode="numeric" ltr />
        </Field>
        <Field label={A.expenseDate} name="spentOn" hint={A.solarDate}>
          <JalaliDateField name="spentOn" defaultIso={today} />
        </Field>
        <Field label={A.expenseNote} name="note" hint={A.expenseNoteHint} optional>
          <Input name="note" />
        </Field>
      </div>
      <SubmitButton>{A.addExpense}</SubmitButton>
    </ActionForm>
  );
}

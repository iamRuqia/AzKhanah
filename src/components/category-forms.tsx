"use client";

import { createCategoryAction, updateCategoryAction } from "@/actions/admin";
import { t } from "@/i18n";
import { ActionForm, Field, Input, Select, SubmitButton } from "./form";
import { ICON_NAMES } from "./media";

export function NewCategoryForm() {
  const A = t.admin;
  return (
    <ActionForm action={createCategoryAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={A.categoryName} name="nameFa"><Input name="nameFa" /></Field>
        <Field label={A.categorySlug} name="slug"><Input name="slug" ltr placeholder="home-decor" autoCapitalize="none" /></Field>
        <Field label={A.categoryIcon} name="icon">
          <Select name="icon" defaultValue="package">{ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</Select>
        </Field>
        <Field label={A.sortOrder} name="sortOrder" optional><Input name="sortOrder" inputMode="numeric" ltr defaultValue="50" /></Field>
      </div>
      <SubmitButton>{A.addCategory}</SubmitButton>
    </ActionForm>
  );
}

export function EditCategoryForm({ id, nameFa, icon, sortOrder }: { id: string; nameFa: string; icon: string; sortOrder: number }) {
  const A = t.admin;
  return (
    <ActionForm action={updateCategoryAction.bind(null, id)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={A.categoryName} name="nameFa"><Input name="nameFa" defaultValue={nameFa} /></Field>
        <Field label={A.categoryIcon} name="icon">
          <Select name="icon" defaultValue={icon}>{ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</Select>
        </Field>
        <Field label={A.sortOrder} name="sortOrder"><Input name="sortOrder" inputMode="numeric" ltr defaultValue={sortOrder} /></Field>
      </div>
      <SubmitButton variant="secondary" size="sm">{t.common.save}</SubmitButton>
    </ActionForm>
  );
}

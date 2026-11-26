"use client";

import { createContext, useActionState, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import clsx from "clsx";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import type { FormState } from "@/lib/form-state";
import { t } from "@/i18n";
import { Alert, Button } from "./ui";

const FormCtx = createContext<FormState>({});
export const useFormCtx = () => useContext(FormCtx);

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/** <form> wired to a server action: pending state, field errors in Dari, and input preserved on error. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  return (
    <form action={formAction} className={clsx("space-y-5", className)} noValidate>
      <FormCtx.Provider value={state}>
        {state.error && <Alert tone="red">{state.error}</Alert>}
        {state.ok && state.message && <Alert tone="green">{state.message}</Alert>}
        {children}
      </FormCtx.Provider>
    </form>
  );
}

export function SubmitButton({
  children,
  pendingText = t.common.saving,
  className,
  variant = "primary",
  size = "md",
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={className} variant={variant} size={size}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {pending ? pendingText : children}
    </Button>
  );
}

/** Label + control + hint + validation error for one field (error looked up by `name`). */
export function Field({
  label,
  name,
  hint,
  optional,
  children,
  htmlFor,
}: {
  label: string;
  name: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  const { fieldErrors } = useFormCtx();
  const error = fieldErrors?.[name];
  return (
    <div>
      <label htmlFor={htmlFor ?? name} className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        {label}
        {optional && <span className="text-xs font-normal text-faint">({t.common.optional})</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const controlBase =
  "w-full rounded-xl border bg-surface px-3.5 text-[15px] text-ink placeholder:text-faint transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:bg-sand";

export function Input({
  name,
  defaultValue,
  className,
  ltr,
  ...props
}: Omit<ComponentProps<"input">, "name"> & { name: string; ltr?: boolean }) {
  const { fieldErrors, values } = useFormCtx();
  const invalid = !!fieldErrors?.[name];
  return (
    <input
      id={name}
      name={name}
      defaultValue={values?.[name] ?? defaultValue}
      aria-invalid={invalid}
      dir={ltr ? "ltr" : undefined}
      className={clsx(controlBase, "h-12", invalid ? "border-red-400" : "border-line", ltr && "text-start", className)}
      {...props}
    />
  );
}

export function PasswordInput({ name, ...props }: Omit<ComponentProps<"input">, "name" | "type"> & { name: string }) {
  const [show, setShow] = useState(false);
  const { fieldErrors } = useFormCtx();
  const invalid = !!fieldErrors?.[name];
  return (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={show ? "text" : "password"}
        dir="ltr"
        aria-invalid={invalid}
        className={clsx(controlBase, "h-12 pe-11 text-start", invalid ? "border-red-400" : "border-line")}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
        className="absolute inset-y-0 end-0 grid w-11 place-items-center text-faint hover:text-ink"
      >
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}

export function Textarea({
  name,
  defaultValue,
  className,
  rows = 4,
  ...props
}: Omit<ComponentProps<"textarea">, "name"> & { name: string }) {
  const { fieldErrors, values } = useFormCtx();
  const invalid = !!fieldErrors?.[name];
  return (
    <textarea
      id={name}
      name={name}
      rows={rows}
      defaultValue={values?.[name] ?? defaultValue}
      aria-invalid={invalid}
      className={clsx(controlBase, "py-3 leading-7", invalid ? "border-red-400" : "border-line", className)}
      {...props}
    />
  );
}

export function Select({
  name,
  defaultValue,
  className,
  children,
  ...props
}: Omit<ComponentProps<"select">, "name"> & { name: string }) {
  const { fieldErrors, values } = useFormCtx();
  const invalid = !!fieldErrors?.[name];
  return (
    <select
      id={name}
      name={name}
      defaultValue={values?.[name] ?? defaultValue}
      aria-invalid={invalid}
      className={clsx(controlBase, "h-12", invalid ? "border-red-400" : "border-line", className)}
      {...props}
    >
      {children}
    </select>
  );
}

/** Accessible on/off switch that submits "on" when checked. */
export function Switch({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string;
  label: string;
  description?: string;
  defaultChecked?: boolean;
}) {
  const id = useId();
  const { values } = useFormCtx();
  const initial = values ? values[name] === "on" : (defaultChecked ?? false);
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </span>
      <input id={id} type="checkbox" name={name} defaultChecked={initial} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200 after:absolute after:top-0.5 after:start-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-[-1.25rem]"
      />
    </label>
  );
}

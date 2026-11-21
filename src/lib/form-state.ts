import type { z } from "zod";
import { formToObject } from "./validation";

/** Shape returned by every server action used with <ActionForm>. */
export type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  /** One-off payload shown once to the user (e.g. a generated temporary password). Never persisted client-side. */
  data?: Record<string, string>;
  fieldErrors?: Record<string, string>;
  /** Echo of what the user typed, so the form never loses input on a validation error. */
  values?: Record<string, string>;
};

const PASSWORD_FIELDS = new Set(["password", "confirm", "current"]);

export function stripSecrets(values: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(values)) if (!PASSWORD_FIELDS.has(k)) out[k] = v;
  return out;
}

export function zodFail(err: z.ZodError, formData: FormData): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!(key in fieldErrors)) fieldErrors[key] = issue.message;
  }
  return { ok: false, fieldErrors, values: stripSecrets(formToObject(formData)) };
}

export const fail = (error: string, formData?: FormData, fieldErrors?: Record<string, string>): FormState => ({
  ok: false,
  error,
  fieldErrors,
  values: formData ? stripSecrets(formToObject(formData)) : undefined,
});

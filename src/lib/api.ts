import { NextResponse } from "next/server";
import type { z } from "zod";

/** Consistent JSON envelope for the mobile API: { ok: true, data } or { ok: false, error, fieldErrors? }. */
export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json({ ok: true, data }, init);

export const err = (error: string, status = 400, fieldErrors?: Record<string, string>) =>
  NextResponse.json({ ok: false, error, fieldErrors }, { status });

export function zodErr(e: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? "_");
    if (!(k in fieldErrors)) fieldErrors[k] = i.message;
  }
  return err(Object.values(fieldErrors)[0] ?? "Invalid input", 422, fieldErrors);
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

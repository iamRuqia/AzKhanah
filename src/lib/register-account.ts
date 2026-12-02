import { db, schema } from "@/db";

/** Walks a driver error, including Drizzle's `cause`, into one searchable string. */
function errorText(e: unknown): string {
  const parts: string[] = [];
  let cur: unknown = e;
  const seen = new Set<unknown>();
  while (cur && typeof cur === "object" && !seen.has(cur)) {
    seen.add(cur);
    const o = cur as { message?: string; code?: string; constraint?: string; constraint_name?: string; cause?: unknown };
    if (o.code) parts.push(String(o.code));
    if (o.constraint) parts.push(String(o.constraint));
    if (o.constraint_name) parts.push(String(o.constraint_name));
    if (o.message) parts.push(o.message);
    cur = o.cause;
  }
  if (!parts.length) parts.push(String(e));
  return parts.join(" ");
}

export function isUniqueViolation(e: unknown, constraint: string): boolean {
  return errorText(e).includes(constraint);
}

export type CreateSellerResult = { ok: true; userId: string } | { ok: false; error: "phone_taken" };

/**
 * Inserts a seller. The phone unique index is the real guard: two requests can both
 * pass a prior "does this phone exist?" read, and the loser must be a normal
 * "number already registered" result, not an unhandled database error.
 */
export async function createSellerAccount(input: {
  name: string;
  phone: string;
  passwordHash: string;
}): Promise<CreateSellerResult> {
  try {
    const [user] = await db
      .insert(schema.users)
      .values({ name: input.name, phone: input.phone, passwordHash: input.passwordHash, role: "seller" })
      .returning({ id: schema.users.id });
    return { ok: true, userId: user.id };
  } catch (e) {
    if (isUniqueViolation(e, "users_phone_uq")) return { ok: false, error: "phone_taken" };
    throw e;
  }
}

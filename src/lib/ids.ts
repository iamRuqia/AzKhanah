import { randomBytes } from "node:crypto";

/** Unguessable public order tracking code, e.g. AK-7F3K9QXD2M (no 0/O/1/I to avoid misreading). */
export function newOrderCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return "AK-" + [...randomBytes(10)].map((b) => alphabet[b % alphabet.length]).join("");
}

import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/** Temporary password for admin-initiated resets: 12 chars, no look-alikes (0/O, 1/l/I), easy to read out or type. */
export function makeTempPassword(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

/** scrypt with a per-user random salt. Stored as `scrypt$<salt-hex>$<key-hex>`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, keyHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * A real scrypt record used when no account exists. Login must spend the same
 * work for an unknown phone as for a wrong password, or the timing gives the
 * number away.
 */
const DUMMY_HASH = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

/** Always runs one scrypt verification. Returns false when the account or the password is wrong. */
export async function passwordMatches(password: string, storedHash: string | null | undefined): Promise<boolean> {
  return verifyPassword(password, storedHash || DUMMY_HASH);
}

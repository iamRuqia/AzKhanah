/**
 * Phone-number policy — the ONLY place the country restriction is configured.
 *
 *   ALLOWED_COUNTRY_CODES   Comma-separated calling codes allowed to REGISTER and LOG IN, e.g. "93" or "93,98".
 *                           Empty / unset = every country is allowed (testing mode).
 *   DEFAULT_COUNTRY_CODE    Country assumed for numbers typed without "+" / "00" (local format such as 0700123456).
 *                           Default "93".
 *
 * Both are read from the environment on every call (no restart-time caching), so tests can change them.
 * Nothing else in the codebase may hard-code a country.
 */

const digitsOnly = (s: string) => s.replace(/\D/g, "").replace(/^0+/, "");
let warned = false;

export function defaultCountryCode(): string {
  return digitsOnly(process.env.DEFAULT_COUNTRY_CODE ?? "") || "93";
}

/** null → every country allowed. Otherwise the list of allowed calling codes (possibly empty = nobody, see below). */
export function allowedCountryCodes(): string[] | null {
  const raw = (process.env.ALLOWED_COUNTRY_CODES ?? "").trim();
  if (!raw) return null;
  const codes = raw
    .split(/[,;\s]+/)
    .map(digitsOnly)
    .filter((c) => /^\d{1,3}$/.test(c));
  // A non-empty but unreadable value (e.g. "AF") must NOT silently open registration: fail closed.
  if (codes.length === 0 && !warned) {
    warned = true;
    console.error(`ALLOWED_COUNTRY_CODES="${raw}" has no valid calling code (use digits like 93). Nobody can sign in until fixed.`);
  }
  return [...new Set(codes)];
}

/** Is this E.164 number (e.g. +93700123456) from an allowed country? */
export function isCountryAllowed(e164: string): boolean {
  const allowed = allowedCountryCodes();
  if (allowed === null) return true;
  const digits = e164.replace(/^\+/, "");
  // Calling codes are prefix-free (ITU E.164), so a plain startsWith is exact.
  return allowed.some((code) => digits.startsWith(code));
}

/** Human-readable list for messages, e.g. "+93" or "+93، +98". */
export function allowedCountriesLabel(): string {
  const allowed = allowedCountryCodes();
  return allowed && allowed.length ? allowed.map((c) => `+${c}`).join("، ") : "";
}

/**
 * National-number rules for countries the platform knows well. Countries not listed here are accepted when the
 * number is a plausible international number (E.164: 8–15 digits). This is numbering knowledge, not access policy.
 */
export const NATIONAL_RULES: Record<string, RegExp> = {
  "93": /^7\d{8}$/, // Afghanistan mobile: 7X XXX XXXX
};

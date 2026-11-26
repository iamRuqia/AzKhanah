/**
 * Phone-number policy.
 *
 *   DEFAULT_COUNTRY         ISO country (e.g. AF) assumed for numbers typed without "+" / "00"
 *                           and pre-selected in the country picker. Default AF.
 *   ALLOWED_COUNTRY_CODES   Calling codes allowed to REGISTER and LOG IN, e.g. "93". EMPTY (default) = no restriction.
 *                           Leave empty while testing; it is only filled when the platform is released.
 *
 * Read from the environment on every call. Nothing else in the codebase may hard-code a country.
 */

const digitsOnly = (s: string) => s.replace(/\D/g, "").replace(/^0+/, "");
let warned = false;

export function defaultCountry(): string {
  const c = (process.env.DEFAULT_COUNTRY ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : "AF";
}

/** null → every country allowed. Otherwise the list of allowed calling codes. */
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

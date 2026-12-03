/** Published local default. Never acceptable once DATABASE_URL points at a real server. */
export const DEFAULT_ADMIN_PASSWORD = "ChangeMe-Admin-123";

const MIN_LENGTH = 12;

/**
 * When DATABASE_URL is set, the seed must not create an admin with a missing, default, or short password.
 * Local development (no DATABASE_URL, embedded database) may keep the default.
 * Returns an error message, or null when seeding may continue.
 */
export function productionAdminPasswordProblem(env: { DATABASE_URL?: string; ADMIN_PASSWORD?: string }): string | null {
  if (!env.DATABASE_URL?.trim()) return null;
  const password = env.ADMIN_PASSWORD ?? "";
  if (!password.trim()) {
    return "Refusing to seed: ADMIN_PASSWORD is not set. A real database will not get the default admin password.";
  }
  if (password === DEFAULT_ADMIN_PASSWORD) {
    return "Refusing to seed: ADMIN_PASSWORD is the published default (ChangeMe-Admin-123). Choose a different password for this database.";
  }
  if (password.length < MIN_LENGTH) {
    return `Refusing to seed: ADMIN_PASSWORD must be at least ${MIN_LENGTH} characters when DATABASE_URL is set.`;
  }
  return null;
}

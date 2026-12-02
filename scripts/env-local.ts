import { existsSync, readFileSync } from "node:fs";

/** Reads one variable from .env.local / .env (file wins over stale shell exports). */
export function readEnvLocalKey(name: string): string {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    const match = readFileSync(file, "utf8").match(new RegExp(`^\\s*${name}\\s*=\\s*(.+)$`, "m"));
    if (!match) continue;
    let v = match[1].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    return v;
  }
  return "";
}

export function applyTestDatabaseUrlFromFile(): void {
  const fromFile = readEnvLocalKey("TEST_DATABASE_URL");
  if (fromFile) process.env.TEST_DATABASE_URL = fromFile;
}
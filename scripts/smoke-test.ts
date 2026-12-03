import "./test-env"; // FIRST: isolated temp database
import { strict as assert } from "node:assert";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "../src/db";

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  ✔ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✘ ${name}\n      ${(e as Error).message.replace(/\s+/g, " ").slice(0, 400)}`);
  }
}

async function main() {
  // ── Set up schema in the throwaway DB
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const { migrate } = process.env.DATABASE_URL
    ? await import("drizzle-orm/postgres-js/migrator")
    : await import("drizzle-orm/pglite/migrator");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await migrate(db as any, { migrationsFolder });
  console.log(`Database: ${process.env.DATABASE_URL ? "PostgreSQL via postgres-js (wire protocol)" : "embedded PGlite"}`);

  const { hashPassword, verifyPassword } = await import("../src/lib/password");
  const { toLatinDigits, normalizeText, fmtMoney } = await import("../src/lib/format");
  const { normalizePhone, fmtPhone } = await import("../src/lib/phone");
  const v = await import("../src/lib/validation");
  const { sniffImage } = await import("../src/lib/storage");
  const { slugify } = await import("../src/lib/slug");
  const { placeOrders, transitionOrder, getOrderByCode } = await import("../src/lib/orders-service");
  const { saveProductEdit } = await import("../src/lib/product-edit");
  const seller = await import("../src/data/seller");
  const catalog = await import("../src/data/catalog");

  /* ───────── Pure functions ───────── */
  console.log("\nInput handling");
  await test("phone numbers normalize (Latin & Persian digits, +93, 0093)", () => {
    for (const s of ["0700123456", "700123456", "+93700123456", "0093700123456", "۰۷۰۰۱۲۳۴۵۶", "0700 123 456"])
      assert.equal(normalizePhone(s), "+93700123456", s);
    for (const s of ["12345", "0600123456", "abc", "07001234567890"]) assert.equal(normalizePhone(s), null, s);
  });
  await test("any valid number in the world is accepted; local format follows DEFAULT_COUNTRY", () => {
    assert.equal(normalizePhone("+98 912 345 6789"), "+989123456789");
    assert.equal(normalizePhone("00989123456789"), "+989123456789");
    assert.equal(normalizePhone("+1 (415) 555-2671"), "+14155552671");
    assert.equal(normalizePhone("+93600123456"), null, "invalid prefix for its country");
    for (const [s, e] of [["+44 7911 123456", "+447911123456"], ["+91 98765 43210", "+919876543210"], ["+49 1512 3456789", "+4915123456789"], ["+971 50 123 4567", "+971501234567"], ["+81 90 1234 5678", "+819012345678"]]) assert.equal(normalizePhone(s), e, s);
    assert.equal(fmtPhone("+93700123456").replace(/\s/g, ""), "۰۷۰۰۱۲۳۴۵۶");
    assert.equal(fmtPhone("+989123456789").startsWith("+۹۸"), true);
    assert.equal(normalizePhone("+12"), null);
  });
  await test("ALLOWED_COUNTRY_CODES: empty = all countries; 93 = Afghanistan only; bad value fails closed", () => {
    const prev = process.env.ALLOWED_COUNTRY_CODES;
    const creds = (phone: string) => ({ phone, password: "secret-123" });
    const reg = (phone: string) => ({ name: "تست", phone, password: "secret-123", confirm: "secret-123" });
    try {
      delete process.env.ALLOWED_COUNTRY_CODES;
      for (const p of ["0700123456", "+989123456789", "+14155552671"]) {
        assert.equal(v.loginSchema.safeParse(creds(p)).success, true, `login ${p}`);
        assert.equal(v.registerSchema.safeParse(reg(p)).success, true, `register ${p}`);
      }
      process.env.ALLOWED_COUNTRY_CODES = "93";
      assert.equal(v.registerSchema.safeParse(reg("0700123456")).success, true);
      assert.equal(v.loginSchema.safeParse(creds("+93700123456")).success, true);
      for (const p of ["+989123456789", "+14155552671"]) {
        const r1 = v.registerSchema.safeParse(reg(p));
        assert.equal(r1.success, false, `register ${p}`);
        assert.match(r1.error!.issues[0].message, /۹۳/);
        assert.equal(v.loginSchema.safeParse(creds(p)).success, false, `login ${p}`);
      }
      process.env.ALLOWED_COUNTRY_CODES = "+93, 98";
      assert.equal(v.registerSchema.safeParse(reg("+989123456789")).success, true);
      assert.equal(v.registerSchema.safeParse(reg("+14155552671")).success, false);
      process.env.ALLOWED_COUNTRY_CODES = "AF";
      assert.equal(v.registerSchema.safeParse(reg("0700123456")).success, false, "unreadable value must block, not open");
      // checkout is NOT restricted by the policy
      process.env.ALLOWED_COUNTRY_CODES = "93";
      assert.equal(normalizePhone("+989123456789"), "+989123456789");
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_COUNTRY_CODES;
      else process.env.ALLOWED_COUNTRY_CODES = prev;
    }
  });
  await test("Persian digits become numbers in forms", () => {
    assert.equal(toLatinDigits("۲٬۵۰۰"), "2500");
    const p = v.productSchema.parse({ title: "پیراهن", price: "۲۵۰۰", stock: "۵", images: "[]" });
    assert.equal(p.price, 2500);
    assert.equal(p.stock, 5);
    assert.equal(p.stockBasis, null, "creating a product does not need a stock snapshot");
    const edited = v.productSchema.parse({ title: "پیراهن", price: "۲۵۰۰", stock: "۴", stockBasis: "۳", images: "[]" });
    assert.equal(edited.stock, 4);
    assert.equal(edited.stockBasis, 3);
  });
  await test("product validation returns Dari messages", () => {
    const r = v.productSchema.safeParse({ title: "x", price: "abc", stock: "-1" });
    assert.equal(r.success, false);
    const msgs = r.error!.issues.map((i) => i.message).join("|");
    assert.match(msgs, /قیمت/);
  });
  await test("only our own image URLs are accepted (no javascript:, no hotlinks, no other bucket files)", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    const ok = `/uploads/${id}.webp`;
    assert.equal(v.imageUrl.safeParse(ok).success, true);
    for (const bad of ["javascript:alert(1)", "https://evil.example/x.png", "data:image/png;base64,AAAA", "/uploads/../../etc/passwd", "//evil.example/a.png"])
      assert.equal(v.imageUrl.safeParse(bad).success, false, bad);
    const prev = process.env.S3_PUBLIC_URL;
    process.env.S3_PUBLIC_URL = "https://cdn.example.com/bucket/";
    try {
      assert.equal(v.imageUrl.safeParse(`https://cdn.example.com/bucket/${id}.webp`).success, true);
      for (const bad of [
        `https://cdn.example.com/bucket/evil.html`,
        `https://cdn.example.com/bucket/not-ours.png`,
        `https://cdn.example.com/bucket/folder/${id}.webp`,
        `https://cdn.example.com/bucket/${id}.webp?x=1`,
        `https://cdn.example.com/bucket/${id}.svg`,
        `https://cdn.example.com/bucket-other/${id}.webp`,
        `https://cdn.example.com/bucket/${id}.webp/extra`,
      ])
        assert.equal(v.imageUrl.safeParse(bad).success, false, bad);
    } finally {
      if (prev === undefined) delete process.env.S3_PUBLIC_URL;
      else process.env.S3_PUBLIC_URL = prev;
    }
  });
  await test("uploads are validated by magic bytes, not filename", () => {
    assert.equal(sniffImage(Buffer.from("89504e470d0a1a0a0000000d49484452", "hex"))?.ext, "png");
    assert.equal(sniffImage(Buffer.from("ffd8ffe000104a46494600010100", "hex"))?.ext, "jpg");
    assert.equal(sniffImage(Buffer.concat([Buffer.from("RIFF"), Buffer.from([1, 2, 3, 4]), Buffer.from("WEBPVP8 ")]))?.ext, "webp");
    assert.equal(sniffImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>")), null);
    assert.equal(sniffImage(Buffer.from("<html><script>alert(1)</script></html>......")), null);
  });
  await test("stored photos lose GPS and other metadata, and keep camera orientation", async () => {
    const { mkdtempSync } = await import("node:fs");
    const { readFile } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { stripImageMetadata, readOrientation } = await import("../src/lib/image-metadata");
    const { saveImage, readLocalUpload, sniffImage: sniff, ImageRejectedError } = await import("../src/lib/storage");

    const segment = (marker: number, content: Buffer) => {
      const out = Buffer.alloc(4 + content.length);
      out[0] = 0xff;
      out[1] = marker;
      out.writeUInt16BE(content.length + 2, 2);
      content.copy(out, 4);
      return out;
    };
    const tiff = Buffer.alloc(26 + "GPSDATA1234".length);
    tiff.write("II", 0, "ascii");
    tiff.writeUInt16LE(42, 2);
    tiff.writeUInt32LE(8, 4);
    tiff.writeUInt16LE(1, 8);
    tiff.writeUInt16LE(0x0112, 10);
    tiff.writeUInt16LE(3, 12);
    tiff.writeUInt32LE(1, 14);
    tiff.writeUInt16LE(6, 18);
    tiff.write("GPSDATA1234", 26, "ascii");
    const jpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      segment(0xe1, Buffer.concat([Buffer.from("Exif\0\0", "ascii"), tiff])),
      segment(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<tiff:Orientation>6</tiff:Orientation><gps:GPSLatitude>34.5</gps:GPSLatitude>', "ascii")),
      segment(0xfe, Buffer.from("SECRETLOC", "ascii")),
      segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "ascii")),
      Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0xff, 0xd9]),
    ]);
    const stripped = stripImageMetadata(jpeg);
    assert.ok(stripped);
    if (!stripped) return;
    assert.equal(sniff(stripped)?.ext, "jpg");
    assert.equal(stripped.includes(Buffer.from("GPSDATA1234")), false);
    assert.equal(stripped.includes(Buffer.from("GPSLatitude")), false);
    assert.equal(stripped.includes(Buffer.from("SECRETLOC")), false);
    assert.equal(stripped.includes(Buffer.from("JFIF")), true);
    const exifAt = stripped.indexOf(Buffer.from("Exif\0\0", "ascii"));
    assert.ok(exifAt >= 0);
    assert.equal(readOrientation(stripped.subarray(exifAt + 6)), 6);

    const chunk = (type: string, data: Buffer) => {
      const out = Buffer.alloc(12 + data.length);
      out.writeUInt32BE(data.length, 0);
      out.write(type, 4, "ascii");
      data.copy(out, 8);
      return out;
    };
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", Buffer.alloc(13)),
      chunk("eXIf", Buffer.from("GPSDATA1234", "ascii")),
      chunk("tEXt", Buffer.from("Comment\0SECRETLOC", "ascii")),
      chunk("IEND", Buffer.alloc(0)),
    ]);
    const pngOut = stripImageMetadata(png);
    assert.ok(pngOut);
    assert.equal(pngOut!.includes(Buffer.from("GPSDATA1234")), false);
    assert.equal(pngOut!.includes(Buffer.from("SECRETLOC")), false);
    assert.equal(pngOut!.includes(Buffer.from("IHDR")), true);
    assert.equal(sniff(pngOut!)?.ext, "png");

    const webpChunk = (id: string, data: Buffer) => {
      const header = Buffer.alloc(8);
      header.write(id, 0, 4, "ascii");
      header.writeUInt32LE(data.length, 4);
      return Buffer.concat([header, data, data.length & 1 ? Buffer.from([0]) : Buffer.alloc(0)]);
    };
    const vp8x = Buffer.alloc(10);
    vp8x[0] = 0b00001100;
    const exifPayload = Buffer.concat([tiff]);
    const webpBody = Buffer.concat([webpChunk("VP8X", vp8x), webpChunk("EXIF", exifPayload), webpChunk("XMP ", Buffer.from("GPSLatitude")), webpChunk("VP8 ", Buffer.from("frame-bytes"))]);
    const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), webpBody]);
    webp.writeUInt32LE(4 + webpBody.length, 4);
    const webpOut = stripImageMetadata(webp);
    assert.ok(webpOut);
    assert.equal(webpOut!.toString("ascii", 0, 4), "RIFF");
    assert.equal(webpOut!.toString("ascii", 8, 12), "WEBP");
    assert.equal(webpOut!.includes(Buffer.from("GPSDATA1234")), false);
    assert.equal(webpOut!.includes(Buffer.from("GPSLatitude")), false);
    assert.equal(webpOut!.includes(Buffer.from("frame-bytes")), true);
    assert.equal(sniff(webpOut!)?.ext, "webp");
    const flagAt = webpOut!.indexOf(Buffer.from("VP8X"));
    assert.equal(webpOut![flagAt + 8] & 0b00001100, 0b00000100, "EXIF flag stays, XMP flag is cleared");

    const prevDriver = process.env.STORAGE_DRIVER;
    const prevPath = process.env.LOCAL_STORAGE_PATH;
    process.env.STORAGE_DRIVER = "local";
    process.env.LOCAL_STORAGE_PATH = mkdtempSync(path.join(tmpdir(), "azk-exif-"));
    try {
      const url = await saveImage(jpeg, { ext: "jpg", mime: "image/jpeg" });
      const stored = await readFile(path.join(process.env.LOCAL_STORAGE_PATH, url.slice("/uploads/".length)));
      assert.equal(stored.includes(Buffer.from("GPSDATA1234")), false);
      assert.equal(stored.includes(Buffer.from("JFIF")), true);
      assert.equal(await readLocalUpload(url.slice("/uploads/".length)) !== null, true);
      const bad = Buffer.alloc(16);
      bad[0] = 0xff;
      bad[1] = 0xd8;
      bad[2] = 0xff;
      bad[3] = 0x00;
      await assert.rejects(() => saveImage(bad, { ext: "jpg", mime: "image/jpeg" }), ImageRejectedError);
    } finally {
      if (prevDriver === undefined) delete process.env.STORAGE_DRIVER;
      else process.env.STORAGE_DRIVER = prevDriver;
      if (prevPath === undefined) delete process.env.LOCAL_STORAGE_PATH;
      else process.env.LOCAL_STORAGE_PATH = prevPath;
    }
  });
  await test("Arabic letter variants normalize for consistent search", () => {
    assert.equal(normalizeText("كتاب يك"), "کتاب یک");
  });
  await test("money formats with Persian digits and AFN word", () => {
    assert.equal(fmtMoney(12500), "۱۲٬۵۰۰ افغانی");
  });
  await test("slugs: Dari names transliterate; junk gets a safe fallback", () => {
    assert.match(slugify("خیاطی گل سرخ"), /^[a-z0-9-]{3,40}$/);
    assert.match(slugify("!!"), /^shop-[0-9a-f]{6}$/);
  });
  await test("shop address is never rejected for its format: Dari, capitals, spaces and symbols are converted", () => {
    const base = { sellerName: "مریم", shopName: "گل سرخ", city: "کابل" };
    const cases: Record<string, string> = { "خیاطی گل‌ها": "khiati-glha", "My Shop!!": "my-shop", "AB": "ab", "###": "", "": "" };
    for (const [typed, expected] of Object.entries(cases)) {
      const r = v.onboardingSchema.safeParse({ ...base, slug: typed });
      assert.equal(r.success, true, `"${typed}" must be accepted`);
      assert.equal(r.data!.slug, expected);
    }
    assert.equal(v.categorySchema.safeParse({ nameFa: "لباس", slug: "لباس زنانه" }).success, true);
  });
  await test("Solar Hijri conversion matches ICU's persian calendar for every day 2000–2060, and round-trips", async () => {
    const { toJalali, toGregorian, jalaliMonthBounds, jalaliMonthOf, shiftJalaliMonth, isoToJalaliParts, jalaliPartsToIso } = await import("../src/lib/jalali");
    const fmt = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });
    let checked = 0;
    for (let t = Date.UTC(2000, 0, 1); t <= Date.UTC(2060, 11, 31); t += 86_400_000) {
      const d = new Date(t);
      const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, Number(x.value)]));
      const j = toJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      assert.deepEqual(j, [p.year, p.month, p.day], d.toISOString().slice(0, 10));
      assert.deepEqual(toGregorian(...j), [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]);
      checked++;
    }
    assert.ok(checked > 21000);
    // month bounds: 1405-08 (Aqrab) is 30 days; Hamal 31; Hoot 29/30
    const b = jalaliMonthBounds("1405-08");
    assert.equal((Date.parse(b.to) - Date.parse(b.from)) / 86_400_000, 29);
    assert.equal(jalaliMonthOf(b.from), "1405-08");
    assert.equal(jalaliMonthOf(b.to), "1405-08");
    assert.equal(shiftJalaliMonth("1405-01", -1), "1404-12");
    const parts = isoToJalaliParts(b.from);
    assert.ok(parts);
    assert.equal(jalaliPartsToIso(parts![0], parts![1], parts![2]), b.from);
    assert.equal(jalaliPartsToIso(parts![0], parts![1], 31), null);
    assert.equal(shiftJalaliMonth("1405-12", 1), "1406-01");
  });
  await test("rate limiting uses the proxy-added IP, so a faked X-Forwarded-For cannot dodge it", async () => {
    const { pickClientIp } = await import("../src/lib/client-ip");
    assert.equal(pickClientIp("6.6.6.6, 203.0.113.9", null), "203.0.113.9", "attacker-supplied first entry ignored");
    assert.equal(pickClientIp("203.0.113.9", null), "203.0.113.9");
    assert.equal(pickClientIp("6.6.6.6, 203.0.113.9, 10.0.0.1", null, 2), "203.0.113.9", "two trusted proxies");
    assert.equal(pickClientIp(null, "198.51.100.7"), "198.51.100.7");
    assert.equal(pickClientIp(null, null), "local");
    assert.equal(pickClientIp("6.6.6.6", "6.6.6.6", 0), "local", "hops=0: untrusted headers ignored");
    assert.equal(pickClientIp("a".repeat(300), null).length, 64, "length capped");
  });
  await test("rate limits live in the database and two requests at once share one count", async () => {
    const { rateLimit } = await import("../src/lib/rate-limit");
    const key = `t-${crypto.randomUUID()}`;
    assert.equal((await rateLimit(key, 2, 60_000)).ok, true);
    assert.equal((await rateLimit(key, 2, 60_000)).ok, true);
    const blocked = await rateLimit(key, 2, 60_000);
    assert.equal(blocked.ok, false);
    assert.ok(blocked.retryAfterSec >= 1);

    const parallelKey = `p-${crypto.randomUUID()}`;
    const results = await Promise.all([rateLimit(parallelKey, 1, 60_000), rateLimit(parallelKey, 1, 60_000)]);
    assert.equal(results.filter((r) => r.ok).length, 1, "a second instance must not get its own allowance");

    await db.update(schema.rateLimits).set({ resetAt: new Date(Date.now() - 1000) }).where(eq(schema.rateLimits.key, key));
    assert.equal((await rateLimit(key, 2, 60_000)).ok, true, "a finished window starts over");
    assert.equal((await db.select().from(schema.rateLimits).where(eq(schema.rateLimits.key, key)))[0].count, 1);
  });
  await test("checkout allows 8 orders an hour per phone, on the site and the API together", async () => {
    const { rateLimit, checkoutPhoneKey, CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS } = await import("../src/lib/rate-limit");
    assert.equal(CHECKOUT_PHONE_LIMIT, 8);
    const key = checkoutPhoneKey("+93790007771");
    for (let i = 0; i < CHECKOUT_PHONE_LIMIT; i++) {
      assert.equal((await rateLimit(key, CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS)).ok, true, String(i));
    }
    assert.equal((await rateLimit(key, CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS)).ok, false);
    const read = async (file: string) => (await import("node:fs/promises")).readFile(file, "utf8");
    assert.match(await read("src/app/api/v1/[...route]/route.ts"), /checkoutPhoneKey\(parsed\.data\.phone\)/);
    assert.match(await read("src/actions/orders.ts"), /checkoutPhoneKey\(parsed\.data\.phone\)/);
  });
  await test("admin temporary passwords: 12 readable chars, no look-alikes, never repeat", async () => {
    const { makeTempPassword } = await import("../src/lib/password");
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const p = makeTempPassword();
      assert.match(p, /^[a-km-zA-HJ-NP-Z2-9]{12}$/, p);
      seen.add(p);
    }
    assert.equal(seen.size, 200);
  });
  await test("passwords: scrypt hash verifies; wrong password and malformed hash fail", async () => {
    const h = await hashPassword("Secret-123");
    assert.ok(h.startsWith("scrypt$"));
    assert.equal(await verifyPassword("Secret-123", h), true);
    assert.equal(await verifyPassword("secret-123", h), false);
    assert.equal(await verifyPassword("x", "garbage"), false);
    assert.notEqual(h, await hashPassword("Secret-123"), "salted");
  });
  await test("login password check runs scrypt even when no account exists", async () => {
    const { passwordMatches } = await import("../src/lib/password");
    const h = await hashPassword("Secret-123");
    assert.equal(await passwordMatches("Secret-123", h), true);
    const missingStarted = Date.now();
    assert.equal(await passwordMatches("Secret-123", null), false);
    const missingMs = Date.now() - missingStarted;
    const wrongStarted = Date.now();
    assert.equal(await passwordMatches("nope", h), false);
    const wrongMs = Date.now() - wrongStarted;
    assert.ok(missingMs >= 10 && wrongMs >= 10, `missing ${missingMs}ms, wrong ${wrongMs}ms`);
  });
  await test("two signups with the same phone: one account is created, the other is told it is taken", async () => {
    const { createSellerAccount } = await import("../src/lib/register-account");
    const passwordHash = await hashPassword("Secret-1234");
    const phone = "+93700000991";
    const [a, b] = await Promise.all([
      createSellerAccount({ name: "یک", phone, passwordHash }),
      createSellerAccount({ name: "دو", phone, passwordHash }),
    ]);
    const results = [a, b];
    assert.equal(results.filter((r) => r.ok).length, 1);
    assert.equal(results.filter((r) => !r.ok && r.error === "phone_taken").length, 1);
    const rows = await db.select().from(schema.users).where(eq(schema.users.phone, phone));
    assert.equal(rows.length, 1);
    const again = await createSellerAccount({ name: "سه", phone, passwordHash });
    assert.equal(again.ok, false);
    if (!again.ok) assert.equal(again.error, "phone_taken");
  });

  await test("production refuses the embedded database and the published admin password", async () => {
    const { assertProductionDatabaseConfigured } = await import("../src/db");
    const { productionAdminPasswordProblem, DEFAULT_ADMIN_PASSWORD } = await import("./admin-password");
    const env = process.env as { NODE_ENV?: string; DATABASE_URL?: string };
    const prevNode = env.NODE_ENV;
    const prevUrl = env.DATABASE_URL;
    try {
      env.NODE_ENV = "production";
      delete env.DATABASE_URL;
      assert.throws(() => assertProductionDatabaseConfigured(), /DATABASE_URL is required/);
      env.DATABASE_URL = "postgres://example/azkhana";
      assert.doesNotThrow(() => assertProductionDatabaseConfigured());
      env.NODE_ENV = "development";
      delete env.DATABASE_URL;
      assert.doesNotThrow(() => assertProductionDatabaseConfigured());
    } finally {
      if (prevNode === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = prevNode;
      if (prevUrl === undefined) delete env.DATABASE_URL;
      else env.DATABASE_URL = prevUrl;
    }

    assert.equal(productionAdminPasswordProblem({}), null, "local embedded database may use the default");
    assert.equal(productionAdminPasswordProblem({ DATABASE_URL: "", ADMIN_PASSWORD: DEFAULT_ADMIN_PASSWORD }), null);
    const real = { DATABASE_URL: "postgres://example/azkhana" };
    assert.match(productionAdminPasswordProblem(real) ?? "", /not set/);
    assert.match(productionAdminPasswordProblem({ ...real, ADMIN_PASSWORD: DEFAULT_ADMIN_PASSWORD }) ?? "", /published default/);
    assert.match(productionAdminPasswordProblem({ ...real, ADMIN_PASSWORD: "short-pass" }) ?? "", /12/);
    assert.equal(productionAdminPasswordProblem({ ...real, ADMIN_PASSWORD: "a-real-secret-1" }), null);
  });

  /* ───────── Fixtures: 2 sellers, 1 shop each, a few products ───────── */
  const [cat] = await db.insert(schema.categories).values({ slug: "clothing", nameFa: "لباس", icon: "shirt" }).returning();
  const pw = await hashPassword("x");
  const mk = async (phone: string, slug: string) => {
    const [u] = await db.insert(schema.users).values({ phone, name: slug, passwordHash: pw, role: "seller" }).returning();
    const [s] = await db.insert(schema.shops).values({ ownerId: u.id, slug, name: slug, city: "کابل" }).returning();
    await db.insert(schema.shopSettings).values({ shopId: s.id, deliveryFee: 100 });
    return { u, s };
  };
  const A = await mk("+93700000101", "shop-a");
  const B = await mk("+93700000102", "shop-b");
  const prod = async (shopId: string, title: string, price: number, stock: number, cost: number | null = null) =>
    (await db.insert(schema.products).values({ shopId, categoryId: cat.id, title, price, stock, costPrice: cost }).returning())[0];
  const pA1 = await prod(A.s.id, "A1", 1000, 5, 600);
  const pA2 = await prod(A.s.id, "A2", 500, 1, 200);
  const pB1 = await prod(B.s.id, "B1", 2000, 3);
  const stock = async (id: string) => (await db.select().from(schema.products).where(eq(schema.products.id, id)))[0];
  const checkout = (items: { productId: string; quantity: number }[], extra = {}) =>
    v.checkoutSchema.parse({ name: "مشتری", phone: "0790000001", city: "کابل", address: "شهرنو، کوچهٔ ۳", items: JSON.stringify(items), ...extra });

  /* ───────── Ordering ───────── */
  console.log("\nOrdering");
  let orderA = "";
  await test("checkout validation: bad phone / empty cart / zero quantity are rejected", () => {
    assert.equal(v.checkoutSchema.safeParse({ name: "x", phone: "1", city: "کابل", address: "short", items: "[]" }).success, false);
    assert.equal(v.checkoutSchema.safeParse({ name: "مشتری", phone: "0790000001", city: "کابل", address: "شهرنو کوچه", items: JSON.stringify([{ productId: pA1.id, quantity: 0 }]) }).success, false);
    assert.equal(v.checkoutSchema.safeParse({ name: "مشتری", phone: "0790000001", city: "هرات", address: "شهرنو کوچه", items: JSON.stringify([{ productId: pA1.id, quantity: 1 }]) }).success, false, "disabled city");
  });
  await test("order uses DB prices, adds delivery fee, reserves stock, creates the seller's customer", async () => {
    const r = await placeOrders(checkout([{ productId: pA1.id, quantity: 2 }]));
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.orders.length, 1);
    assert.equal(r.orders[0].total, 2 * 1000 + 100);
    assert.match(r.orders[0].code, /^AK-[A-Z0-9]{10}$/);
    assert.equal((await stock(pA1.id)).stock, 3);
    orderA = (await getOrderByCode(r.orders[0].code))!.order.id;
    const customers = await seller.listCustomers(A.s.id);
    assert.equal(customers.length, 1);
    assert.equal(customers[0].ordersCount, 1);
  });
  await test("same customer ordering again reuses their record (no duplicates)", async () => {
    const r = await placeOrders(checkout([{ productId: pA1.id, quantity: 1 }], { name: "نام جدید" }));
    assert.ok(r.ok);
    const customers = await seller.listCustomers(A.s.id);
    assert.equal(customers.length, 1);
    assert.equal(customers[0].ordersCount, 2);
    assert.equal(customers[0].name, "نام جدید");
  });
  await test("cart spanning two shops creates one order per shop", async () => {
    const r = await placeOrders(checkout([{ productId: pA1.id, quantity: 1 }, { productId: pB1.id, quantity: 1 }]));
    assert.ok(r.ok);
    if (r.ok) assert.equal(r.orders.length, 2);
  });
  await test("not enough stock → error, and NOTHING is changed (transaction rolls back)", async () => {
    const before = { a1: (await stock(pA1.id)).stock, b1: (await stock(pB1.id)).stock };
    const r = await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }, { productId: pA2.id, quantity: 5 }]));
    assert.equal(r.ok, false);
    assert.equal((await stock(pB1.id)).stock, before.b1, "other shop's stock untouched");
    assert.equal((await stock(pA1.id)).stock, before.a1);
    const orders = await db.select().from(schema.orders).where(eq(schema.orders.shopId, B.s.id));
    assert.equal(orders.length, 1, "no extra order for shop B");
  });
  await test("race: two buyers, last item → exactly one wins, stock never negative", async () => {
    const results = await Promise.all([
      placeOrders(checkout([{ productId: pA2.id, quantity: 1 }], { phone: "0790000002" })),
      placeOrders(checkout([{ productId: pA2.id, quantity: 1 }], { phone: "0790000003" })),
    ]);
    assert.equal(results.filter((r) => r.ok).length, 1);
    assert.equal((await stock(pA2.id)).stock, 0);
  });
  await test("editing a product does not put reserved stock back, and a stale stock change is rejected", async () => {
    const p = await prod(A.s.id, "stock-edit", 800, 5);
    const placed = await placeOrders(checkout([{ productId: p.id, quantity: 2 }], { phone: "0790000099" }));
    assert.equal(placed.ok, true);
    assert.equal((await stock(p.id)).stock, 3);

    const edit = (over: { title?: string; stock: number; stockBasis: number }) =>
      saveProductEdit({
        shopId: A.s.id,
        productId: p.id,
        data: {
          categoryId: cat.id,
          title: over.title ?? "stock-edit",
          description: null,
          price: 800,
          costPrice: null,
          stock: over.stock,
          stockBasis: over.stockBasis,
          available: true,
          images: [],
        },
      });

    const renamed = await edit({ title: "stock-edit-renamed", stock: 5, stockBasis: 5 });
    assert.equal(renamed.ok, true);
    assert.equal((await stock(p.id)).stock, 3, "untouched stock field keeps the reservation");
    assert.equal((await stock(p.id)).title, "stock-edit-renamed");

    const stale = await edit({ title: "should-not-stick", stock: 9, stockBasis: 5 });
    assert.equal(stale.ok, false);
    if (!stale.ok) assert.equal(stale.error, "stock_conflict");
    assert.equal((await stock(p.id)).stock, 3);
    assert.equal((await stock(p.id)).title, "stock-edit-renamed", "rejected save rolls back the title");

    const fresh = await edit({ title: "stock-edit-renamed", stock: 4, stockBasis: 3 });
    assert.equal(fresh.ok, true);
    assert.equal((await stock(p.id)).stock, 4, "a save that saw the current stock may set a new number");

    const intruder = await saveProductEdit({
      shopId: B.s.id,
      productId: p.id,
      data: {
        categoryId: cat.id,
        title: "stolen",
        description: null,
        price: 1,
        costPrice: null,
        stock: 0,
        stockBasis: 4,
        available: false,
        images: [],
      },
    });
    assert.equal(intruder.ok, false);
    if (!intruder.ok) assert.equal(intruder.error, "not_found");
    assert.equal((await stock(p.id)).stock, 4);
    assert.equal((await stock(p.id)).title, "stock-edit-renamed");
  });
  await test("the mobile API creates and edits a product only on the caller's shop", async () => {
    const { applyProductWrite } = await import("../src/lib/product-edit");
    const img = "/uploads/123e4567-e89b-12d3-a456-426614174000.webp";
    const createdInput = v.parseProductBody({
      title: "پیراهن نو",
      description: "نخ",
      price: 2500,
      costPrice: "۱۰۰۰",
      stock: 4,
      categoryId: cat.id,
      available: true,
      images: [img],
      shopId: B.s.id,
    });
    assert.equal(createdInput.success, true);
    if (!createdInput.success) return;
    const created = await applyProductWrite({ shopId: A.s.id, data: createdInput.data });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    const mine = await seller.getMyProduct(A.s.id, created.id);
    assert.equal(mine!.product.shopId, A.s.id);
    assert.equal(mine!.product.title, "پیراهن نو");
    assert.equal(mine!.product.price, 2500);
    assert.equal(mine!.product.costPrice, 1000);
    assert.equal(mine!.product.stock, 4);
    assert.deepEqual(mine!.images, [img]);
    assert.equal(await seller.getMyProduct(B.s.id, created.id), null);

    assert.equal(v.parseProductBody({ title: "پیراهن نو", price: 2500, stock: 4, available: true, images: ["https://evil.example/x.png"] }).success, false);
    assert.equal(v.parseProductBody({ title: "پیراهن نو", price: 2500, stock: 4, available: true }).success, false, "images must be sent");

    const [inactive] = await db.insert(schema.categories).values({ slug: "inactive-cat", nameFa: "خاموش", icon: "x", active: false }).returning();
    const badCat = v.parseProductBody({ title: "پیراهن", price: 10, stock: 1, available: true, images: [], categoryId: inactive.id });
    assert.equal(badCat.success, true);
    if (!badCat.success) return;
    const blocked = await applyProductWrite({ shopId: A.s.id, data: badCat.data });
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.error, "category");

    const noBasis = v.parseProductBody({ title: "پیراهن نو", price: 2600, stock: 9, available: true, images: [img], categoryId: cat.id });
    assert.equal(noBasis.success, true);
    if (!noBasis.success) return;
    const refused = await applyProductWrite({ shopId: A.s.id, productId: created.id, data: noBasis.data });
    assert.equal(refused.ok, false);
    if (!refused.ok) assert.equal(refused.error, "stock_basis");
    assert.equal((await stock(created.id)).price, 2500);
    assert.equal((await stock(created.id)).stock, 4);

    const edited = v.parseProductBody({
      title: "پیراهن تازه",
      price: 2600,
      stock: 4,
      stockBasis: 4,
      categoryId: cat.id,
      available: false,
      images: [],
    });
    assert.equal(edited.success, true);
    if (!edited.success) return;
    const saved = await applyProductWrite({ shopId: A.s.id, productId: created.id, data: edited.data });
    assert.equal(saved.ok, true);
    if (!saved.ok) return;
    assert.deepEqual(saved.removedImages, [img]);
    const after = await seller.getMyProduct(A.s.id, created.id);
    assert.equal(after!.product.title, "پیراهن تازه");
    assert.equal(after!.product.price, 2600);
    assert.equal(after!.product.stock, 4, "same stockBasis leaves reserved units alone");
    assert.equal(after!.product.available, false);
    assert.deepEqual(after!.images, []);

    const intruder = await applyProductWrite({ shopId: B.s.id, productId: created.id, data: edited.data });
    assert.equal(intruder.ok, false);
    if (!intruder.ok) assert.equal(intruder.error, "not_found");
    assert.equal((await stock(created.id)).title, "پیراهن تازه");
  });
  await test("a product PATCH keeps omitted fields, and a missing available does not hide it", async () => {
    const { applyProductWrite } = await import("../src/lib/product-edit");
    const { mergeProductPatch } = await import("../src/lib/validation");
    const img = "/uploads/123e4567-e89b-12d3-a456-426614174001.webp";
    const createdInput = v.parseProductBody({ title: "شال", price: 800, stock: 3, images: [img], description: "پشمی", costPrice: 200, categoryId: cat.id });
    assert.equal(createdInput.success, true);
    if (!createdInput.success) return;
    assert.equal(createdInput.data.available, true, "create treats a missing available as for sale");
    const created = await applyProductWrite({ shopId: A.s.id, data: createdInput.data });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    await db.update(schema.products).set({ available: false }).where(eq(schema.products.id, created.id));

    const current = await seller.getMyProduct(A.s.id, created.id);
    assert.ok(current);
    if (!current) return;
    const parsed = v.parseProductBody(
      mergeProductPatch(
        {
          title: current.product.title,
          description: current.product.description,
          price: current.product.price,
          costPrice: current.product.costPrice,
          stock: current.product.stock,
          categoryId: current.product.categoryId,
          available: current.product.available,
          images: current.images,
        },
        { title: "شال نو" },
      ),
    );
    assert.equal(parsed.success, true);
    if (!parsed.success) return;
    assert.equal(parsed.data.available, false);
    assert.equal(parsed.data.description, "پشمی");
    assert.equal(parsed.data.costPrice, 200);
    assert.equal(parsed.data.price, 800);
    assert.equal(parsed.data.stock, 3);
    assert.equal(parsed.data.stockBasis, 3);
    assert.deepEqual(parsed.data.images, [img]);
    const saved = await applyProductWrite({ shopId: A.s.id, productId: created.id, data: parsed.data });
    assert.equal(saved.ok, true);
    const after = await seller.getMyProduct(A.s.id, created.id);
    assert.equal(after!.product.title, "شال نو");
    assert.equal(after!.product.available, false);
    assert.equal(after!.product.description, "پشمی");
    assert.deepEqual(after!.images, [img]);
    const api = await (await import("node:fs/promises")).readFile("src/app/api/v1/[...route]/route.ts", "utf8");
    assert.match(api, /mergeProductPatch\(/);
  });
  await test("unavailable, hidden-by-admin and suspended-shop products cannot be ordered", async () => {
    const p = await prod(A.s.id, "hidden", 100, 5);
    await db.update(schema.products).set({ status: "hidden" }).where(eq(schema.products.id, p.id));
    assert.equal((await placeOrders(checkout([{ productId: p.id, quantity: 1 }]))).ok, false);
    const q = await prod(A.s.id, "off", 100, 5);
    await db.update(schema.products).set({ available: false }).where(eq(schema.products.id, q.id));
    assert.equal((await placeOrders(checkout([{ productId: q.id, quantity: 1 }]))).ok, false);
    const bs = await prod(B.s.id, "bshop", 100, 5);
    await db.update(schema.shops).set({ status: "suspended" }).where(eq(schema.shops.id, B.s.id));
    assert.equal((await placeOrders(checkout([{ productId: bs.id, quantity: 1 }]))).ok, false);
    await db.update(schema.shops).set({ status: "active" }).where(eq(schema.shops.id, B.s.id));
  });
  await test("shop that stopped accepting orders blocks checkout", async () => {
    await db.update(schema.shopSettings).set({ acceptsOrders: false }).where(eq(schema.shopSettings.shopId, B.s.id));
    assert.equal((await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }]))).ok, false);
    await db.update(schema.shopSettings).set({ acceptsOrders: true }).where(eq(schema.shopSettings.shopId, B.s.id));
  });

  /* ───────── Order workflow ───────── */
  console.log("\nOrder workflow");
  await test("seller walks pending → accepted → processing → completed; sold counter updates", async () => {
    const soldBefore = (await stock(pA1.id)).soldCount;
    for (const to of ["accepted", "processing", "completed"] as const) {
      const r = await transitionOrder({ orderId: orderA, to, actor: "seller", shopId: A.s.id });
      assert.ok(r.ok, `to ${to}`);
    }
    assert.equal((await stock(pA1.id)).soldCount, soldBefore + 2);
    const o = await seller.getOrderForSeller(A.s.id, orderA);
    assert.equal(o!.order.status, "completed");
    assert.ok(o!.order.completedAt);
  });
  await test("invalid jumps are refused (pending→completed, completed→anything)", async () => {
    const r = await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }], { phone: "0790000009" }));
    assert.ok(r.ok);
    if (!r.ok) return;
    const id = (await getOrderByCode(r.orders[0].code))!.order.id;
    assert.equal((await transitionOrder({ orderId: id, to: "completed", actor: "seller", shopId: B.s.id })).ok, false);
    assert.equal((await transitionOrder({ orderId: orderA, to: "cancelled", actor: "seller", shopId: A.s.id })).ok, false);
  });
  await db.update(schema.products).set({ stock: 50 }).where(eq(schema.products.id, pB1.id)); // earlier tests consumed stock
  await test("rejecting an order returns its stock", async () => {
    const before = (await stock(pB1.id)).stock;
    const r = await placeOrders(checkout([{ productId: pB1.id, quantity: 2 }], { phone: "0790000010" }));
    assert.ok(r.ok, JSON.stringify(r));
    if (!r.ok) return;
    const id = (await getOrderByCode(r.orders[0].code))!.order.id;
    assert.equal((await stock(pB1.id)).stock, before - 2);
    assert.ok((await transitionOrder({ orderId: id, to: "rejected", actor: "seller", shopId: B.s.id, reason: "تمام شد" })).ok);
    assert.equal((await stock(pB1.id)).stock, before);
    // and a second reject must not double-restock
    assert.equal((await transitionOrder({ orderId: id, to: "rejected", actor: "seller", shopId: B.s.id })).ok, false);
    assert.equal((await stock(pB1.id)).stock, before);
  });
  await test("customer can cancel only while pending, and stock comes back", async () => {
    const before = (await stock(pB1.id)).stock;
    const r = await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }], { phone: "0790000011" }));
    assert.ok(r.ok);
    if (!r.ok) return;
    const id = (await getOrderByCode(r.orders[0].code))!.order.id;
    await transitionOrder({ orderId: id, to: "accepted", actor: "seller", shopId: B.s.id });
    assert.equal((await transitionOrder({ orderId: id, to: "cancelled", actor: "customer" })).ok, false, "not after accepted");
    const r2 = await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }], { phone: "0790000012" }));
    if (!r2.ok) throw new Error("setup");
    const id2 = (await getOrderByCode(r2.orders[0].code))!.order.id;
    const mid = (await stock(pB1.id)).stock;
    assert.ok((await transitionOrder({ orderId: id2, to: "cancelled", actor: "customer" })).ok);
    assert.equal((await stock(pB1.id)).stock, mid + 1);
    assert.ok(before >= 0);
  });
  await test("customer cannot use seller-only transitions", async () => {
    const r = await placeOrders(checkout([{ productId: pB1.id, quantity: 1 }], { phone: "0790000013" }));
    if (!r.ok) throw new Error("setup");
    const id = (await getOrderByCode(r.orders[0].code))!.order.id;
    assert.equal((await transitionOrder({ orderId: id, to: "accepted", actor: "customer" })).ok, false);
    assert.equal((await transitionOrder({ orderId: id, to: "completed", actor: "customer" })).ok, false);
  });
  await test("unanswered pending orders expire: stock returns and a reason is stored; fresh/accepted orders are untouched", async () => {
    const { releaseStaleOrders } = await import("../src/lib/orders-service");
    const p = await prod(B.s.id, "expire-me", 100, 5);
    const place = async (phone: string) => {
      const r = await placeOrders(checkout([{ productId: p.id, quantity: 1 }], { phone }));
      if (!r.ok) throw new Error("setup: " + r.error);
      return (await getOrderByCode(r.orders[0].code))!.order.id;
    };
    const stale = await place("0790000031");
    const fresh = await place("0790000032");
    const accepted = await place("0790000033");
    await transitionOrder({ orderId: accepted, to: "accepted", actor: "seller", shopId: B.s.id });
    const old = new Date(Date.now() - 72 * 3_600_000);
    await db.update(schema.orders).set({ createdAt: old }).where(inArray(schema.orders.id, [stale, accepted]));
    assert.equal((await stock(p.id)).stock, 2);

    assert.equal(await releaseStaleOrders({ shopIds: [A.s.id], force: true }), 0, "sweep scoped to another shop does nothing");
    assert.equal(await releaseStaleOrders({ shopIds: [B.s.id], force: true }), 1);

    const status = async (id: string) => (await db.select().from(schema.orders).where(eq(schema.orders.id, id)))[0];
    assert.equal((await status(stale)).status, "cancelled");
    assert.match((await status(stale)).rejectReason ?? "", /خودکار/);
    assert.equal((await status(fresh)).status, "pending", "recent order kept");
    assert.equal((await status(accepted)).status, "accepted", "old but already accepted: kept");
    assert.equal((await stock(p.id)).stock, 3, "one unit back on the shelf");
    assert.equal(await releaseStaleOrders({ shopIds: [B.s.id], force: true }), 0, "idempotent");
  });
  await test("the pending-order TTL defaults to 48h and a too-small setting is raised to 6h", async () => {
    const { pendingOrderTtlHours } = await import("../src/lib/orders-service");
    const prev = process.env.PENDING_ORDER_TTL_HOURS;
    try {
      delete process.env.PENDING_ORDER_TTL_HOURS;
      assert.equal(pendingOrderTtlHours(), 48);
      process.env.PENDING_ORDER_TTL_HOURS = "1";
      assert.equal(pendingOrderTtlHours(), 6);
      process.env.PENDING_ORDER_TTL_HOURS = "0";
      assert.equal(pendingOrderTtlHours(), 48);
      process.env.PENDING_ORDER_TTL_HOURS = "36";
      assert.equal(pendingOrderTtlHours(), 36);
    } finally {
      if (prev === undefined) delete process.env.PENDING_ORDER_TTL_HOURS;
      else process.env.PENDING_ORDER_TTL_HOURS = prev;
    }
  });
  await test("a non-forced sweep is throttled per shop, and one shop does not block another", async () => {
    const { releaseStaleOrders, clearSweepThrottle } = await import("../src/lib/orders-service");
    clearSweepThrottle();
    const [custA] = await db.insert(schema.customers).values({ shopId: A.s.id, name: "ت", phone: "+93791110001" }).returning();
    const [custB] = await db.insert(schema.customers).values({ shopId: B.s.id, name: "ت", phone: "+93791110002" }).returning();
    const pa = await prod(A.s.id, "throttle-a", 100, 4);
    const pb = await prod(B.s.id, "throttle-b", 100, 4);
    const old = new Date(Date.now() - 72 * 3_600_000);
    const hold = async (shopId: string, customerId: string, phone: string, productId: string) => {
      const [o] = await db
        .insert(schema.orders)
        .values({
          code: (await import("../src/lib/ids")).newOrderCode(),
          shopId,
          customerId,
          customerName: "ت",
          customerPhone: phone,
          deliveryCity: "کابل",
          deliveryAddress: "شهرنو، کوچهٔ ۳",
          subtotal: 100,
          deliveryFee: 0,
          total: 100,
          createdAt: old,
          updatedAt: old,
        })
        .returning();
      await db.insert(schema.orderItems).values({ orderId: o.id, productId, title: "t", unitPrice: 100, quantity: 1 });
      return o.id;
    };
    const idA = await hold(A.s.id, custA.id, custA.phone, pa.id);
    const idB = await hold(B.s.id, custB.id, custB.phone, pb.id);
    assert.equal(await releaseStaleOrders({ shopIds: [A.s.id] }), 1);
    assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.id, idA)))[0].status, "cancelled");
    const [againA] = await db
      .insert(schema.orders)
      .values({
        code: (await import("../src/lib/ids")).newOrderCode(),
        shopId: A.s.id,
        customerId: custA.id,
        customerName: "ت",
        customerPhone: custA.phone,
        deliveryCity: "کابل",
        deliveryAddress: "شهرنو، کوچهٔ ۳",
        subtotal: 100,
        deliveryFee: 0,
        total: 100,
        createdAt: old,
        updatedAt: old,
      })
      .returning();
    await db.insert(schema.orderItems).values({ orderId: againA.id, productId: pa.id, title: "t", unitPrice: 100, quantity: 1 });
    assert.equal(await releaseStaleOrders({ shopIds: [A.s.id] }), 0, "shop A is inside the one-minute window");
    assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.id, againA.id)))[0].status, "pending");
    assert.equal(await releaseStaleOrders({ shopIds: [B.s.id] }), 1, "shop B is not blocked by shop A's sweep");
    assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.id, idB)))[0].status, "cancelled");
    assert.equal((await stock(pb.id)).stock, 5);
    clearSweepThrottle();
    assert.equal(await releaseStaleOrders({ shopIds: [A.s.id] }), 1, "after the window, shop A is swept again");
    assert.equal((await stock(pa.id)).stock, 6, "both of A's units came back, and not twice");
  });
  await test("one forced unscoped sweep drains more than one batch and leaves fresh and accepted orders", async () => {
    const { releaseStaleOrders } = await import("../src/lib/orders-service");
    const { newOrderCode } = await import("../src/lib/ids");
    const pa = await prod(A.s.id, "backlog-a", 50, 10);
    const pb = await prod(B.s.id, "backlog-b", 50, 10);
    const [custA] = await db.insert(schema.customers).values({ shopId: A.s.id, name: "ب", phone: "+93791110003" }).returning();
    const [custB] = await db.insert(schema.customers).values({ shopId: B.s.id, name: "ب", phone: "+93791110004" }).returning();
    const old = new Date(Date.now() - 72 * 3_600_000);
    const insert = async (shopId: string, customerId: string, phone: string, productId: string, status: "pending" | "accepted", createdAt: Date) => {
      const [o] = await db
        .insert(schema.orders)
        .values({
          code: newOrderCode(),
          shopId,
          customerId,
          customerName: "ب",
          customerPhone: phone,
          deliveryCity: "کابل",
          deliveryAddress: "شهرنو، کوچهٔ ۳",
          status,
          subtotal: 50,
          deliveryFee: 0,
          total: 50,
          createdAt,
          updatedAt: createdAt,
        })
        .returning();
      await db.insert(schema.orderItems).values({ orderId: o.id, productId, title: "b", unitPrice: 50, unitCost: 20, quantity: 1 });
      return o.id;
    };
    const staleIds: string[] = [];
    for (let i = 0; i < 60; i++) staleIds.push(await insert(A.s.id, custA.id, custA.phone, pa.id, "pending", old));
    for (let i = 0; i < 41; i++) staleIds.push(await insert(B.s.id, custB.id, custB.phone, pb.id, "pending", old));
    const freshId = await insert(A.s.id, custA.id, custA.phone, pa.id, "pending", new Date());
    const acceptedId = await insert(B.s.id, custB.id, custB.phone, pb.id, "accepted", old);
    const n = await releaseStaleOrders({ force: true });
    assert.ok(n >= 101, `expected the backlog to drain in one run, released ${n}`);
    const rows = await db.select().from(schema.orders).where(inArray(schema.orders.id, [...staleIds, freshId, acceptedId]));
    assert.ok(rows.filter((r) => staleIds.includes(r.id)).every((r) => r.status === "cancelled"));
    assert.equal(rows.find((r) => r.id === freshId)!.status, "pending");
    assert.equal(rows.find((r) => r.id === acceptedId)!.status, "accepted");
    assert.equal((await stock(pa.id)).stock, 10 + 60);
    assert.equal((await stock(pb.id)).stock, 10 + 41);
  });
  await test("two sweeps at once restore each order's stock only once", async () => {
    const { releaseStaleOrders } = await import("../src/lib/orders-service");
    const { newOrderCode } = await import("../src/lib/ids");
    const p = await prod(B.s.id, "sweep-race", 100, 3);
    const [cust] = await db.insert(schema.customers).values({ shopId: B.s.id, name: "ر", phone: "+93791110005" }).returning();
    const old = new Date(Date.now() - 72 * 3_600_000);
    const [o] = await db
      .insert(schema.orders)
      .values({
        code: newOrderCode(),
        shopId: B.s.id,
        customerId: cust.id,
        customerName: "ر",
        customerPhone: cust.phone,
        deliveryCity: "کابل",
        deliveryAddress: "شهرنو، کوچهٔ ۳",
        subtotal: 200,
        deliveryFee: 0,
        total: 200,
        createdAt: old,
        updatedAt: old,
      })
      .returning();
    await db.insert(schema.orderItems).values({ orderId: o.id, productId: p.id, title: "r", unitPrice: 100, quantity: 2 });
    const [a, b] = await Promise.all([
      releaseStaleOrders({ shopIds: [B.s.id], force: true }),
      releaseStaleOrders({ shopIds: [B.s.id], force: true }),
    ]);
    assert.equal(a + b, 1);
    assert.equal((await stock(p.id)).stock, 5, "stock is original 3 + qty 2, not + 4");
    assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.id, o.id)))[0].status, "cancelled");
  });
  await test("the cron route rejects a missing or wrong secret and releases stock with the right one", async () => {
    const { GET, POST } = await import("../src/app/api/cron/release-stale/route");
    const { newOrderCode } = await import("../src/lib/ids");
    const prev = process.env.CRON_SECRET;
    const p = await prod(A.s.id, "cron-stock", 80, 2);
    const [cust] = await db.insert(schema.customers).values({ shopId: A.s.id, name: "ک", phone: "+93791110006" }).returning();
    const old = new Date(Date.now() - 72 * 3_600_000);
    const [o] = await db
      .insert(schema.orders)
      .values({
        code: newOrderCode(),
        shopId: A.s.id,
        customerId: cust.id,
        customerName: "ک",
        customerPhone: cust.phone,
        deliveryCity: "کابل",
        deliveryAddress: "شهرنو، کوچهٔ ۳",
        subtotal: 80,
        deliveryFee: 0,
        total: 80,
        createdAt: old,
        updatedAt: old,
      })
      .returning();
    await db.insert(schema.orderItems).values({ orderId: o.id, productId: p.id, title: "c", unitPrice: 80, quantity: 1 });
    const call = (method: "GET" | "POST", secret: string | null, header?: string) => {
      const headers = header === undefined ? undefined : { authorization: header };
      const req = new Request("http://local/api/cron/release-stale", { method, headers });
      return method === "GET" ? GET(req) : POST(req);
    };
    try {
      delete process.env.CRON_SECRET;
      assert.equal((await call("GET", null)).status, 503);
      process.env.CRON_SECRET = "cron-test-secret";
      assert.equal((await call("GET", "cron-test-secret")).status, 401);
      assert.equal((await call("POST", "cron-test-secret", "Bearer wrong-secret")).status, 401);
      assert.equal((await call("GET", "cron-test-secret", "Bearer cron-test-secret-long")).status, 401);
      const res = await call("POST", "cron-test-secret", "Bearer cron-test-secret");
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.ok(body.data.released >= 1);
      assert.equal((await stock(p.id)).stock, 3);
      assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.id, o.id)))[0].status, "cancelled");
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });
  await test("opening the seller order list sweeps that shop's expired order", async () => {
    const { sweepShop, clearSweepThrottle } = await import("../src/lib/orders-service");
    const { newOrderCode } = await import("../src/lib/ids");
    clearSweepThrottle();
    const p = await prod(A.s.id, "api-sweep", 70, 1);
    const [cust] = await db.insert(schema.customers).values({ shopId: A.s.id, name: "س", phone: "+93791110007" }).returning();
    const old = new Date(Date.now() - 72 * 3_600_000);
    const [o] = await db
      .insert(schema.orders)
      .values({
        code: newOrderCode(),
        shopId: A.s.id,
        customerId: cust.id,
        customerName: "س",
        customerPhone: cust.phone,
        deliveryCity: "کابل",
        deliveryAddress: "شهرنو، کوچهٔ ۳",
        subtotal: 70,
        deliveryFee: 0,
        total: 70,
        createdAt: old,
        updatedAt: old,
      })
      .returning();
    await db.insert(schema.orderItems).values({ orderId: o.id, productId: p.id, title: "s", unitPrice: 70, quantity: 1 });
    assert.equal(await sweepShop(A.s.id), 1);
    const listed = await seller.listOrders(A.s.id);
    assert.equal(listed.find((row) => row.id === o.id)?.status, "cancelled");
    assert.equal((await stock(p.id)).stock, 2);
    const api = await (await import("node:fs/promises")).readFile("src/app/api/v1/[...route]/route.ts", "utf8");
    assert.match(api, /await sweepShop\(shop\.id\)/);
    const layout = await (await import("node:fs/promises")).readFile("src/app/dashboard/layout.tsx", "utf8");
    assert.match(layout, /sweepShop\(shop\.id\)/);
  });
  await test("a stale order holding the LAST item no longer blocks a new buyer", async () => {
    const p = await prod(B.s.id, "last-unit", 100, 1);
    const first = await placeOrders(checkout([{ productId: p.id, quantity: 1 }], { phone: "0790000041" }));
    assert.ok(first.ok);
    assert.equal((await stock(p.id)).stock, 0);
    const second = await placeOrders(checkout([{ productId: p.id, quantity: 1 }], { phone: "0790000042" }));
    assert.equal(second.ok, false, "genuinely sold out while the first order is fresh");
    if (!first.ok) return;
    const id = (await getOrderByCode(first.orders[0].code))!.order.id;
    await db.update(schema.orders).set({ createdAt: new Date(Date.now() - 72 * 3_600_000) }).where(eq(schema.orders.id, id));
    const third = await placeOrders(checkout([{ productId: p.id, quantity: 1 }], { phone: "0790000043" }));
    assert.ok(third.ok, "stale hold released, new buyer succeeds");
    assert.equal((await stock(p.id)).stock, 0);
  });
  await test("the public order view hides the seller's cost and internal ids", async () => {
    const { toPublicOrder } = await import("../src/lib/orders-service");
    const r = await placeOrders(checkout([{ productId: pA1.id, quantity: 1 }], { phone: "0790000077", note: "نزدیک مسجد" }));
    assert.ok(r.ok);
    if (!r.ok) return;
    const full = await getOrderByCode(r.orders[0].code);
    assert.ok(full);
    if (!full) return;
    assert.equal(full.items[0].unitCost, 600, "the seller record still stores cost");
    const pub = toPublicOrder(full);
    assert.equal(pub.order.code, r.orders[0].code);
    assert.equal(pub.order.customerName, "مشتری");
    assert.equal(pub.order.note, "نزدیک مسجد");
    assert.equal(pub.order.subtotal, 1000);
    assert.equal(pub.items[0].title, "A1");
    assert.equal(pub.items[0].unitPrice, 1000);
    assert.equal(pub.items[0].quantity, 1);
    assert.equal("unitCost" in pub.items[0], false);
    assert.equal("productId" in pub.items[0], false);
    assert.equal("id" in pub.items[0], false);
    assert.equal(typeof pub.order.customerPhone, "string");
    for (const key of ["id", "customerId", "shopId"] as const) assert.equal(key in pub.order, false, key);
    assert.equal(pub.shop.slug, "shop-a");
    assert.ok("whatsapp" in pub.shop && "phone" in pub.shop);
    const api = await (await import("node:fs/promises")).readFile("src/app/api/v1/[...route]/route.ts", "utf8");
    assert.match(api, /ok\(toPublicOrder\(o\)\)/);
  });
  await test("tracking codes: malformed or unknown codes return nothing", async () => {
    assert.equal(await getOrderByCode("AK-AAAAAAAAAA"), null);
    assert.equal(await getOrderByCode("' OR 1=1 --"), null);
    assert.equal(await getOrderByCode("../../etc"), null);
  });

  /* ───────── Seller isolation (the most important security property) ───────── */
  console.log("\nSeller data isolation");
  await test("seller B cannot read or change seller A's order", async () => {
    assert.equal(await seller.getOrderForSeller(B.s.id, orderA), null);
    const r = await transitionOrder({ orderId: orderA, to: "cancelled", actor: "seller", shopId: B.s.id });
    assert.equal(r.ok, false);
    const ordersB = await seller.listOrders(B.s.id);
    assert.ok(ordersB.every((o) => o.id !== orderA));
  });
  await test("seller B cannot read A's products", async () => {
    assert.equal(await seller.getMyProduct(B.s.id, pA1.id), null);
    const list = await seller.listMyProducts(B.s.id);
    assert.ok(list.every((p) => p.id !== pA1.id && p.id !== pA2.id));
  });
  await test("seller B cannot read A's customers", async () => {
    const [cA] = await seller.listCustomers(A.s.id);
    assert.equal(await seller.getCustomerForSeller(B.s.id, cA.id), null);
    assert.ok((await seller.listCustomers(B.s.id)).every((c) => c.id !== cA.id));
  });
  await test("dashboard & finance numbers only include the seller's own shop", async () => {
    const sa = await seller.getDashboardStats(A.s.id);
    const sb = await seller.getDashboardStats(B.s.id);
    assert.ok(sa.totalOrders > 0 && sb.totalOrders > 0);
    const allOrders = await db.select().from(schema.orders);
    assert.equal(sa.totalOrders + sb.totalOrders, allOrders.length);
  });

  /* ───────── Accounting ───────── */
  console.log("\nAccounting");
  await test("revenue ≠ profit: profit = revenue − cost of goods − expenses", async () => {
    const { kabulDate } = await import("../src/lib/dates");
    const today = kabulDate();
    await db.insert(schema.expenses).values([
      { shopId: A.s.id, category: "materials", amount: 300, spentOn: today },
      { shopId: B.s.id, category: "other", amount: 9999, spentOn: today },
    ]);
    const s = await seller.getFinanceSummary(A.s.id, today, today);
    // Completed order: 2 × A1 @1000 (cost 600) + delivery 100 → income 2100, COGS 1200, expenses 300
    assert.equal(s.income, 2100);
    assert.equal(s.cogs, 1200);
    assert.equal(s.expenseTotal, 300);
    assert.equal(s.profit, 2100 - 1200 - 300);
    assert.equal(s.expenses.length, 1, "B's expense not included");
    const stats = await seller.getDashboardStats(A.s.id);
    assert.equal(stats.estimatedProfit, s.profit);
  });
  await test("manual (WhatsApp / in-person) sales count in income, cost, profit and the dashboard; isolated per shop", async () => {
    const { kabulDate } = await import("../src/lib/dates");
    const today = kabulDate();
    const a0 = await seller.getFinanceSummary(A.s.id, today, today);
    const b0 = await seller.getFinanceSummary(B.s.id, today, today);
    const d0 = await seller.getDashboardStats(A.s.id);

    await db.insert(schema.manualSales).values({ shopId: A.s.id, amount: 500, cost: 200, soldOn: today, note: "واتساپ" });

    const a1 = await seller.getFinanceSummary(A.s.id, today, today);
    assert.equal(a1.income, a0.income + 500);
    assert.equal(a1.cogs, a0.cogs + 200);
    assert.equal(a1.profit, a0.profit + 300);
    assert.equal(a1.manualIncome, 500);
    assert.equal(a1.orderIncome, a0.orderIncome, "order income unchanged");
    assert.equal(a1.manualSales.length, 1);

    const b1 = await seller.getFinanceSummary(B.s.id, today, today);
    assert.equal(b1.income, b0.income, "other shop unaffected");
    assert.equal(b1.profit, b0.profit);
    assert.equal(b1.manualSales.length, 0);

    const d1 = await seller.getDashboardStats(A.s.id);
    assert.equal(d1.revenue, d0.revenue + 500);
    assert.equal(d1.estimatedProfit, d0.estimatedProfit + 300);
    assert.equal(d1.todaySales, d0.todaySales + 500);
    assert.equal(d1.week[6].total, d0.week[6].total + 500, "today's bar in the 7-day chart includes it");

    await assert.rejects(() => db.insert(schema.manualSales).values({ shopId: A.s.id, amount: 0, soldOn: today }));
    await assert.rejects(() => db.insert(schema.manualSales).values({ shopId: A.s.id, amount: 10, cost: -1, soldOn: today }));
    const v = await import("../src/lib/validation");
    assert.equal(v.manualSaleSchema.parse({ amount: "۱۲۵۰", cost: "", soldOn: today }).amount, 1250);
    assert.equal(v.manualSaleSchema.parse({ amount: "۱۲۵۰", cost: "", soldOn: today }).cost, null);
    assert.equal(v.manualSaleSchema.safeParse({ amount: "0", soldOn: today }).success, false);
  });
  await test("expense amounts must be positive (DB constraint)", async () => {
    await assert.rejects(() => db.insert(schema.expenses).values({ shopId: A.s.id, category: "other", amount: 0, spentOn: "2026-01-01" }));
  });

  /* ───────── Public catalog ───────── */
  console.log("\nMarketplace");
  await test("search (Dari), category, price filters and sorting work", async () => {
    await db.insert(schema.products).values({ shopId: A.s.id, categoryId: cat.id, title: "پیراهن گلدوزی", price: 3000, stock: 4 });
    const byText = await catalog.listProducts({ q: "پیراهن" });
    assert.equal(byText.items.length, 1);
    assert.equal((await catalog.listProducts({ q: "پ%" })).items.length, 0, "% is escaped, not a wildcard");
    assert.ok((await catalog.listProducts({ category: "clothing" })).items.length >= 2);
    assert.equal((await catalog.listProducts({ category: "nope" })).items.length, 0);
    const asc = (await catalog.listProducts({ sort: "price_asc" })).items.map((i) => i.price);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    assert.ok((await catalog.listProducts({ min: 2500 })).items.every((i) => i.price >= 2500));
  });
  await test("moderated products and suspended shops vanish from the public catalog", async () => {
    const p = await prod(A.s.id, "moderate-me", 100, 1);
    assert.ok(await catalog.getProductDetail(p.id));
    await db.update(schema.products).set({ status: "hidden" }).where(eq(schema.products.id, p.id));
    assert.equal(await catalog.getProductDetail(p.id), null);
    assert.ok((await catalog.listProducts({ q: "moderate-me" })).items.length === 0);
    await db.update(schema.shops).set({ status: "suspended" }).where(eq(schema.shops.id, A.s.id));
    assert.equal(await catalog.getShopBySlug("shop-a"), null);
    assert.ok((await catalog.listProducts({})).items.every((i) => i.shopId !== A.s.id));
    await db.update(schema.shops).set({ status: "active" }).where(eq(schema.shops.id, A.s.id));
  });
  await test("product views ignore crawlers and count one person only once", async () => {
    const { isBotUserAgent, recordProductView } = await import("../src/lib/product-views");
    const browser = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
    assert.equal(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), true);
    assert.equal(isBotUserAgent(browser), false);
    assert.equal(isBotUserAgent(""), true);
    const p = await prod(A.s.id, "view-me", 100, 3);
    assert.equal(await recordProductView(p.id, "Googlebot/2.1", "203.0.113.5"), false);
    assert.equal((await stock(p.id)).viewCount, 0);
    assert.equal(await recordProductView(p.id, browser, "203.0.113.8"), true);
    assert.equal((await stock(p.id)).viewCount, 1);
    assert.equal(await recordProductView(p.id, browser, "203.0.113.8"), false);
    assert.equal((await stock(p.id)).viewCount, 1, "same visitor does not inflate popular");
    assert.equal(await recordProductView(p.id, browser, "203.0.113.9"), true);
    assert.equal((await stock(p.id)).viewCount, 2);
  });
  await test("a stored image is kept while any product, shop, avatar, or order still uses it", async () => {
    const { mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { saveImage, deleteImage, readLocalUpload } = await import("../src/lib/storage");
    const prevDriver = process.env.STORAGE_DRIVER;
    const prevPath = process.env.LOCAL_STORAGE_PATH;
    process.env.STORAGE_DRIVER = "local";
    process.env.LOCAL_STORAGE_PATH = mkdtempSync(path.join(tmpdir(), "azk-img-"));
    try {
      const jpeg = Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
      ]);
      const url = await saveImage(jpeg, { ext: "jpg", mime: "image/jpeg" });
      const name = url.slice("/uploads/".length);
      const owned = await prod(B.s.id, "photo-owner", 100, 1);
      await db.insert(schema.productImages).values({ productId: owned.id, url, position: 0 });
      await deleteImage(url);
      assert.ok(await readLocalUpload(name), "another seller's product still uses the file");

      await db.delete(schema.productImages).where(eq(schema.productImages.url, url));
      await db.update(schema.shops).set({ logoUrl: url }).where(eq(schema.shops.id, A.s.id));
      await deleteImage(url);
      assert.ok(await readLocalUpload(name), "shop logo still uses the file");

      await db.update(schema.shops).set({ logoUrl: null, coverUrl: url }).where(eq(schema.shops.id, A.s.id));
      await deleteImage(url);
      assert.ok(await readLocalUpload(name), "shop cover still uses the file");

      await db.update(schema.shops).set({ coverUrl: null }).where(eq(schema.shops.id, A.s.id));
      await db.update(schema.users).set({ avatarUrl: url }).where(eq(schema.users.id, A.u.id));
      await deleteImage(url);
      assert.ok(await readLocalUpload(name), "avatar still uses the file");

      await db.update(schema.users).set({ avatarUrl: null }).where(eq(schema.users.id, A.u.id));
      await db.update(schema.orderItems).set({ imageUrl: url }).where(eq(schema.orderItems.orderId, orderA));
      await deleteImage(url);
      assert.ok(await readLocalUpload(name), "an order snapshot still uses the file");

      await db.update(schema.orderItems).set({ imageUrl: null }).where(eq(schema.orderItems.imageUrl, url));
      await deleteImage(url);
      assert.equal(await readLocalUpload(name), null, "unreferenced file is removed");
    } finally {
      if (prevDriver === undefined) delete process.env.STORAGE_DRIVER;
      else process.env.STORAGE_DRIVER = prevDriver;
      if (prevPath === undefined) delete process.env.LOCAL_STORAGE_PATH;
      else process.env.LOCAL_STORAGE_PATH = prevPath;
    }
  });
  await test("deleting a product keeps order history intact", async () => {
    const p = await prod(B.s.id, "to-delete", 100, 5);
    const r = await placeOrders(checkout([{ productId: p.id, quantity: 1 }], { phone: "0790000020" }));
    if (!r.ok) throw new Error("setup");
    await db.delete(schema.products).where(eq(schema.products.id, p.id));
    const o = await getOrderByCode(r.orders[0].code);
    assert.equal(o!.items[0].title, "to-delete");
    assert.equal(o!.items[0].productId, null);
  });

  console.log(`\n${failed === 0 ? "✅" : "❌"}  ${passed} passed, ${failed} failed\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

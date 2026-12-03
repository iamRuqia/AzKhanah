import "./env";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/db";
import { hashPassword } from "../src/lib/password";
import { normalizePhone } from "../src/lib/phone";
import { newOrderCode } from "../src/lib/ids";
import { productionAdminPasswordProblem } from "./admin-password";

const withDemo = process.argv.includes("--demo");

// Demo data (fake sellers with a well-known password) must never land in a real database by accident.
if (withDemo && process.env.DATABASE_URL && process.env.ALLOW_DEMO_SEED !== "1") {
  console.error("✘ Refusing to seed DEMO data: DATABASE_URL points at a real PostgreSQL server.");
  console.error("  If you really want demo data there (e.g. a throwaway staging DB), re-run with ALLOW_DEMO_SEED=1.");
  process.exit(1);
}

const adminPasswordProblem = productionAdminPasswordProblem({
  DATABASE_URL: process.env.DATABASE_URL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
});
if (adminPasswordProblem) {
  console.error(`✘ ${adminPasswordProblem}`);
  console.error("  Set ADMIN_PASSWORD to a unique password of at least 12 characters, then run db:seed again.");
  process.exit(1);
}

const CATEGORIES = [
  { slug: "clothing", nameFa: "لباس و خیاطی", icon: "shirt", sortOrder: 1, active: true },
  { slug: "handicrafts", nameFa: "صنایع دستی", icon: "palette", sortOrder: 2, active: true },
  { slug: "jewelry", nameFa: "زیورآلات و اکسسوری", icon: "gem", sortOrder: 3, active: true },
  { slug: "knit-embroidery", nameFa: "بافتنی و گلدوزی", icon: "scissors", sortOrder: 4, active: true },
  { slug: "home-decor", nameFa: "لوازم خانه و دکور", icon: "house", sortOrder: 5, active: true },
  { slug: "kids", nameFa: "لوازم کودکان", icon: "baby", sortOrder: 6, active: true },
  { slug: "beauty", nameFa: "زیبایی و مراقبت", icon: "sparkles", sortOrder: 7, active: true },
  // Food is a future phase: seeded but disabled; an admin can switch it on from the panel.
  { slug: "food", nameFa: "شیرینی و غذای خانگی", icon: "cake-slice", sortOrder: 8, active: false },
  { slug: "other", nameFa: "دیگر", icon: "package", sortOrder: 99, active: true },
];

async function seedCore() {
  for (const c of CATEGORIES) {
    await db
      .insert(schema.categories)
      .values(c)
      .onConflictDoUpdate({ target: schema.categories.slug, set: { nameFa: c.nameFa, icon: c.icon, sortOrder: c.sortOrder } });
  }
  console.log(`✔ ${CATEGORIES.length} categories`);

  const phone = normalizePhone(process.env.ADMIN_PHONE || "0700000000")!;
  // Reaching this line with a real DATABASE_URL means productionAdminPasswordProblem already passed.
  const password = process.env.ADMIN_PASSWORD || "ChangeMe-Admin-123";
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.phone, phone));
  if (!existing) {
    await db.insert(schema.users).values({ phone, name: "مدیر از خانه", role: "admin", passwordHash: await hashPassword(password) });
    console.log(`✔ admin created → phone ${phone.replace("+93", "0")}  (change the password in production!)`);
  } else {
    console.log("• admin already exists");
  }
}

/* ───── Demo data (only with --demo) ───── */
function art(file: string, from: string, to: string, emoji: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="330" cy="90" r="130" fill="#fff" opacity=".13"/><circle cx="60" cy="470" r="150" fill="#fff" opacity=".1"/><text x="200" y="285" font-size="150" text-anchor="middle">${emoji}</text></svg>`;
  const dir = path.join(process.cwd(), "public", "demo");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${file}.svg`), svg);
  return `/demo/${file}.svg`;
}

async function seedDemo() {
  const [dup] = await db.select().from(schema.shops).where(eq(schema.shops.slug, "golsorkh"));
  if (dup) return console.log("• demo data already present");

  const cats = Object.fromEntries((await db.select().from(schema.categories)).map((c) => [c.slug, c.id]));
  const pw = await hashPassword("Demo-1234");

  const sellers = [
    {
      phone: "+93700000001", name: "مریم احمدی", slug: "golsorkh", shop: "خیاطی گل‌سرخ", area: "شهرنو",
      desc: "لباس‌های دست‌دوز زنانه و کودکانه با گلدوزی سنتی. سفارش خاص هم می‌گیریم.",
      cover: art("cover-golsorkh", "#1e7f4d", "#165036", "🌹"), logo: art("logo-golsorkh", "#f6b73c", "#ee9a14", "🌹"),
      products: [
        ["پیراهن گلدوزی‌شده، رنگ سبز", 2500, 1500, 8, "clothing", "#2c9a60", "#165036", "👗", "پیراهن زنانه با گلدوزی دست، پارچهٔ نخی خوب. اندازه‌های S تا XL."],
        ["لباس کودکانه، سه‌ تکه", 1400, 800, 12, "kids", "#f6b73c", "#d17a0a", "🧒", "ست سه‌تکهٔ کودکانه برای سن ۲ تا ۶ سال."],
        ["چادری دست‌دوز", 1900, 1100, 5, "clothing", "#82cfa0", "#1e7f4d", "🧕", "چادری سبک و راحت، دوخت مرتب."],
      ],
    },
    {
      phone: "+93700000002", name: "زهرا کریمی", slug: "honar", shop: "صنایع دستی هنر", area: "کارته‌سه",
      desc: "جانماز، ظروف سفالی و کیف‌های خامه‌دوزی؛ همه دست‌ساز و اصیل افغانی.",
      cover: art("cover-honar", "#d17a0a", "#7a4306", "🏺"), logo: art("logo-honar", "#1e7f4d", "#123f2c", "🏺"),
      products: [
        ["جانماز دست‌دوز", 1800, 1000, 6, "handicrafts", "#2c9a60", "#123f2c", "🕌", "جانماز نرم و سبک با نقش سنتی."],
        ["ظرف سفالی دست‌ساز", 700, 350, 15, "home-decor", "#f6b73c", "#a9630a", "🏺", "ظرف سفالی مناسب برای دکور یا استفادهٔ روزمره."],
        ["کیف خامه‌دوزی", 1200, 650, 9, "handicrafts", "#fed998", "#cf7a0b", "👜", "کیف دستی با خامه‌دوزی رنگارنگ."],
      ],
    },
    {
      phone: "+93700000003", name: "فاطمه نوری", slug: "negin", shop: "زیورآلات نگین", area: "خیرخانه",
      desc: "زیورآلات نقره و سنگ‌های طبیعی، طراحی و ساخت خانگی.",
      cover: art("cover-negin", "#4fb47c", "#196541", "💎"), logo: art("logo-negin", "#f6b73c", "#cf7a0b", "💎"),
      products: [
        ["گوشوارهٔ نقره با سنگ فیروزه", 1200, 600, 10, "jewelry", "#b2e4c4", "#2c9a60", "💍", "گوشوارهٔ نقره‌ٔ اصل با سنگ فیروزه."],
        ["گردنبند لاجورد", 2200, 1300, 4, "jewelry", "#82cfa0", "#165036", "📿", "گردنبند با سنگ لاجورد بدخشان."],
        ["دستبند سنگی", 900, 400, 20, "jewelry", "#ffeccb", "#ee9a14", "✨", "دستبند سنگ‌های رنگی، اندازهٔ قابل تنظیم."],
        ["کلاه بافتنی زمستانی", 600, 300, 14, "knit-embroidery", "#effaf3", "#4fb47c", "🧶", "کلاه گرم و نرم با نخ پشمی."],
      ],
    },
  ];

  let k = 0;
  const firstShop: { id: string; products: { id: string; title: string; price: number; cost: number | null }[] } = { id: "", products: [] };

  for (const s of sellers) {
    const [u] = await db.insert(schema.users).values({ phone: s.phone, name: s.name, role: "seller", passwordHash: pw }).returning();
    await db.insert(schema.sellerProfiles).values({ userId: u.id, city: "کابل", neighborhood: s.area });
    const [shop] = await db
      .insert(schema.shops)
      .values({ ownerId: u.id, slug: s.slug, name: s.shop, description: s.desc, city: "کابل", area: s.area, logoUrl: s.logo, coverUrl: s.cover, whatsapp: s.phone })
      .returning();
    await db.insert(schema.shopSettings).values({ shopId: shop.id, deliveryFee: 100, deliveryAreas: "کابل — شهرنو، کارته‌سه، خیرخانه", paymentNote: "پرداخت هنگام تحویل" });

    const created: typeof firstShop.products = [];
    for (const [title, price, cost, stock, cat, c1, c2, emoji, description] of s.products) {
      const [p] = await db
        .insert(schema.products)
        .values({
          shopId: shop.id, categoryId: cats[cat as string], title: title as string, description: description as string,
          price: price as number, costPrice: cost as number, stock: stock as number,
          soldCount: Math.floor(Math.random() * 12), viewCount: Math.floor(Math.random() * 120),
          createdAt: new Date(Date.now() - (k++) * 3_600_000 * 5),
        })
        .returning();
      await db.insert(schema.productImages).values({ productId: p.id, url: art(`p-${s.slug}-${created.length}`, c1 as string, c2 as string, emoji as string), position: 0 });
      created.push({ id: p.id, title: p.title, price: p.price, cost: p.costPrice });
    }
    if (!firstShop.id) Object.assign(firstShop, { id: shop.id, products: created });
  }

  // Orders + expenses for the first shop so dashboards have something to show
  const buyers = [
    ["نجیبه رحیمی", "+93790000011", "کارته‌چهار، سرک سوم"],
    ["سمیه حیدری", "+93790000012", "ده‌افغانان، نزدیک مسجد"],
    ["حمیرا صدیقی", "+93790000013", "تایمنی، کوچهٔ ۴"],
  ];
  const statuses = ["completed", "completed", "completed", "completed", "processing", "accepted", "pending", "pending", "cancelled"] as const;
  for (let i = 0; i < statuses.length; i++) {
    const [name, phone, address] = buyers[i % buyers.length];
    let [cust] = await db.select().from(schema.customers).where(sql`${schema.customers.shopId} = ${firstShop.id} and ${schema.customers.phone} = ${phone}`);
    if (!cust) [cust] = await db.insert(schema.customers).values({ shopId: firstShop.id, name, phone }).returning();
    const prod = firstShop.products[i % firstShop.products.length];
    const qty = 1 + (i % 2);
    const when = new Date(Date.now() - i * 20 * 3_600_000);
    const status = statuses[i];
    const [o] = await db
      .insert(schema.orders)
      .values({
        code: newOrderCode(), shopId: firstShop.id, customerId: cust.id, customerName: name, customerPhone: phone,
        deliveryCity: "کابل", deliveryAddress: address, status, subtotal: prod.price * qty, deliveryFee: 100,
        total: prod.price * qty + 100, createdAt: when, updatedAt: when, completedAt: status === "completed" ? when : null,
      })
      .returning();
    await db.insert(schema.orderItems).values({ orderId: o.id, productId: prod.id, title: prod.title, unitPrice: prod.price, unitCost: prod.cost, quantity: qty });
  }
  const today = new Date();
  const iso = (d: number) => new Date(today.getTime() - d * 86_400_000).toISOString().slice(0, 10);
  await db.insert(schema.expenses).values([
    { shopId: firstShop.id, category: "materials", amount: 3200, note: "خرید پارچه و نخ", spentOn: iso(1) },
    { shopId: firstShop.id, category: "packaging", amount: 450, note: "بسته‌بندی", spentOn: iso(0) },
    { shopId: firstShop.id, category: "transport", amount: 300, note: "کرایهٔ تحویل", spentOn: iso(2) },
  ]);
  console.log("✔ demo: 3 sellers (0700000001..3, password Demo-1234), products, orders, expenses");
}

async function main() {
  await seedCore();
  if (withDemo) await seedDemo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (db as any).$client?.close?.(); // clean shutdown of the embedded engine
  process.exit(0);
}
main().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});

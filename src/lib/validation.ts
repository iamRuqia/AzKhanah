import { z } from "zod";
import { fill, t } from "@/i18n";
import { isEnabledCity } from "@/config/cities";
import { allowedCountriesLabel, isCountryAllowed } from "@/config/phone";
import { cleanSlug } from "./slug";
import { isTrustedImageUrl } from "./storage";
import { normalizeText, toFaDigits, toLatinDigits } from "./format";
import { normalizePhone } from "./phone";

/* ───── Field building blocks ───── */
const clean = (v: string) => normalizeText(v);

export const text = (min: number, max: number, minMsg: string = t.v.required, maxMsg: string = t.v.nameLong) =>
  z.string({ error: t.v.required }).transform(clean).pipe(z.string().min(min, minMsg).max(max, maxMsg));

export const optionalText = (max: number, maxMsg: string = t.v.descLong) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? clean(v) : ""))
    .pipe(z.string().max(max, maxMsg))
    .transform((v) => v || null);

export const phone = z
  .string({ error: t.v.required })
  .refine((v) => normalizePhone(v) !== null, t.v.phone)
  .transform((v) => normalizePhone(v)!);

/** Phone used to REGISTER or LOG IN: valid number AND from a country allowed by ALLOWED_COUNTRY_CODES (empty = all). */
export const authPhone = phone.refine(isCountryAllowed, {
  error: () => fill(t.v.phoneCountry, { codes: toFaDigits(allowedCountriesLabel()) }),
});

export const optionalPhone = z
  .string()
  .optional()
  .transform((v) => (v ?? "").trim())
  .refine((v) => v === "" || normalizePhone(v) !== null, t.v.phone)
  .transform((v) => (v ? normalizePhone(v)! : null));

export const intField = (min: number, max: number, msg: string, maxMsg: string = msg) =>
  z
    .string({ error: msg })
    .transform((v) => toLatinDigits(v).trim())
    .refine((v) => /^\d{1,12}$/.test(v), msg)
    .transform(Number)
    .pipe(z.number().int().min(min, msg).max(max, maxMsg));

export const optionalInt = (min: number, max: number, msg: string) =>
  z
    .string()
    .optional()
    .transform((v) => toLatinDigits(v ?? "").trim())
    .refine((v) => v === "" || /^\d{1,12}$/.test(v), msg)
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (v >= min && v <= max), msg);

export const imageUrl = z.string().refine(isTrustedImageUrl, t.v.image);
export const optionalImage = z
  .string()
  .optional()
  .transform((v) => (v ?? "").trim())
  .refine((v) => v === "" || isTrustedImageUrl(v), t.v.image)
  .transform((v) => v || null);

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true" || v === "1");

const uuid = z.string().uuid(t.v.notFound);

/** Hidden input carrying a JSON array of image URLs → string[] */
const imageList = (max: number) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      try {
        const arr = JSON.parse(v || "[]");
        return Array.isArray(arr) ? arr.map(String) : [];
      } catch {
        ctx.issues.push({ code: "custom", message: t.v.image, input: v });
        return z.NEVER;
      }
    })
    .pipe(z.array(imageUrl).max(max, t.v.image));

/* ───── Schemas ───── */
export const loginSchema = z.object({
  phone: authPhone,
  password: z.string({ error: t.v.required }).min(1, t.v.required).max(200),
});

export const registerSchema = z
  .object({
    name: text(2, 60, t.v.nameShort),
    phone: authPhone,
    password: z.string({ error: t.v.required }).min(8, t.v.passwordShort).max(100, t.v.passwordLong),
    confirm: z.string({ error: t.v.required }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: t.v.passwordMismatch });

/** Shop address: whatever the person types is converted, never rejected (the action fixes short/reserved ones). */
export const slugField = z
  .string()
  .optional()
  .transform((v) => cleanSlug(v ?? ""));

export const onboardingSchema = z.object({
  sellerName: text(2, 60, t.v.nameShort),
  shopName: text(2, 60, t.v.nameShort),
  slug: slugField,
  description: optionalText(600),
  city: z.string().refine(isEnabledCity, t.v.cityInvalid),
  neighborhood: optionalText(60),
  whatsapp: optionalPhone,
  avatarUrl: optionalImage,
  logoUrl: optionalImage,
  coverUrl: optionalImage,
});

export const shopSettingsSchema = z.object({
  shopName: text(2, 60, t.v.nameShort),
  description: optionalText(600),
  city: z.string().refine(isEnabledCity, t.v.cityInvalid),
  neighborhood: optionalText(60),
  whatsapp: optionalPhone,
  logoUrl: optionalImage,
  coverUrl: optionalImage,
  acceptsOrders: checkbox,
  deliveryAreas: optionalText(300),
  deliveryFee: optionalInt(0, 100000, t.v.amount),
  paymentNote: optionalText(300),
});

export const productSchema = z.object({
  title: text(2, 100, t.v.nameShort, t.v.nameLong),
  description: optionalText(2000),
  price: intField(1, 100_000_000, t.v.price, t.v.priceMax),
  costPrice: optionalInt(0, 100_000_000, t.v.price),
  stock: intField(0, 100000, t.v.stock),
  /** Stock shown on the edit form. Absent on create. See saveProductEdit. */
  stockBasis: optionalInt(0, 100000, t.v.stock),
  categoryId: z
    .string()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || uuid.safeParse(v).success, t.v.required),
  available: checkbox,
  images: imageList(6),
});

export const checkoutSchema = z.object({
  name: text(2, 60, t.v.nameShort),
  phone,
  city: z.string().refine(isEnabledCity, t.v.cityInvalid),
  address: text(5, 300, t.v.address, t.v.descLong),
  note: optionalText(300),
  items: z
    .string()
    .transform((v, ctx) => {
      try {
        return JSON.parse(v);
      } catch {
        ctx.issues.push({ code: "custom", message: t.v.cartEmpty, input: v });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(z.object({ productId: uuid, quantity: z.number().int().min(1, t.v.quantity).max(100, t.v.quantity) }))
        .min(1, t.v.cartEmpty)
        .max(60, t.v.cartEmpty),
    ),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const expenseSchema = z.object({
  category: z.enum(["materials", "packaging", "transport", "tools", "rent_utilities", "marketing", "wages", "other"], {
    error: t.v.required,
  }),
  amount: intField(1, 1_000_000_000, t.v.amount),
  spentOn: z
    .string({ error: t.v.date })
    .regex(/^\d{4}-\d{2}-\d{2}$/, t.v.date)
    .refine((v) => !Number.isNaN(Date.parse(v)), t.v.date),
  note: optionalText(200),
});

export const manualSaleSchema = z.object({
  amount: intField(1, 1_000_000_000, t.v.amount),
  cost: optionalInt(0, 1_000_000_000, t.v.amount),
  soldOn: z
    .string({ error: t.v.date })
    .regex(/^\d{4}-\d{2}-\d{2}$/, t.v.date)
    .refine((v) => !Number.isNaN(Date.parse(v)), t.v.date),
  note: optionalText(200),
});

export const reportSchema = z.object({
  productId: uuid,
  reason: text(2, 80),
  details: optionalText(500),
  contact: optionalText(60),
});

export const categorySchema = z.object({
  nameFa: text(2, 40, t.v.nameShort),
  slug: z
    .string()
    .optional()
    .transform((v) => cleanSlug(v ?? "").slice(0, 30)),
  icon: z.string().default("package"),
  sortOrder: optionalInt(0, 999, t.v.required),
});

export const passwordChangeSchema = z
  .object({
    current: z.string({ error: t.v.required }).min(1, t.v.required),
    password: z.string({ error: t.v.required }).min(8, t.v.passwordShort).max(100, t.v.passwordLong),
    confirm: z.string({ error: t.v.required }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: t.v.passwordMismatch });

/* ───── Helpers ───── */
export const formToObject = (fd: FormData): Record<string, string> => {
  const o: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) o[k] = v;
  return o;
};

const jsonScalar = (v: unknown): string => {
  if (typeof v === "string") return v;
  if (typeof v === "boolean") return v ? "true" : "";
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return "";
};

export type ProductPatchCurrent = {
  title: string;
  description: string | null;
  price: number;
  costPrice: number | null;
  stock: number;
  categoryId: string | null;
  available: boolean;
  images: string[];
};

/**
 * PATCH body laid over the product as it is now. Omitted fields, including `available`, stay.
 * Omitted `stockBasis` means "I last saw the stock that is in the database".
 */
export function mergeProductPatch(current: ProductPatchCurrent, body: Record<string, unknown>): Record<string, unknown> {
  return {
    title: body.title !== undefined ? body.title : current.title,
    description: body.description !== undefined ? body.description : (current.description ?? ""),
    price: body.price !== undefined ? body.price : current.price,
    costPrice: body.costPrice !== undefined ? body.costPrice : (current.costPrice ?? ""),
    stock: body.stock !== undefined ? body.stock : current.stock,
    stockBasis: body.stockBasis !== undefined ? body.stockBasis : current.stock,
    categoryId: body.categoryId !== undefined ? body.categoryId : (current.categoryId ?? ""),
    available: body.available !== undefined ? body.available : current.available,
    images: body.images !== undefined ? body.images : current.images,
  };
}

/**
 * Mobile JSON for the same product rules as the web form.
 * Numbers and Persian-digit strings are both accepted. `images` must be the full list on create.
 * A missing `available` means the product is for sale (the web checkbox sends the field only when checked).
 * `shopId` in the body is ignored; the caller supplies the shop.
 */
export function parseProductBody(body: Record<string, unknown>) {
  const images = Array.isArray(body.images) ? JSON.stringify(body.images.map((item) => (typeof item === "string" ? item : ""))) : "{";
  return productSchema.safeParse({
    title: jsonScalar(body.title),
    description: jsonScalar(body.description),
    price: jsonScalar(body.price),
    costPrice: jsonScalar(body.costPrice),
    stock: jsonScalar(body.stock),
    stockBasis: body.stockBasis === undefined ? "" : jsonScalar(body.stockBasis),
    categoryId: jsonScalar(body.categoryId),
    available: body.available === undefined ? "true" : jsonScalar(body.available),
    images,
  });
}

export const isUuid = (v: string) => uuid.safeParse(v).success;

/** Escape % _ \ so user text can be used safely inside ILIKE patterns. */
export const likeEscape = (s: string) => s.replace(/[\\%_]/g, (m) => "\\" + m);

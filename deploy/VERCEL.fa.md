# Vercel — از خانه بالا بیاید (tick بدون Node)

هاست tick فقط PHP/استاتیک دارد؛ **نسخهٔ واقعی** اینجاست: **Vercel + Neon**.  
`tick.company` اصلی دست نمی‌خورد؛ فقط **`azkhana.tick.company`** را به Vercel وصل می‌کنی.

---

## الف) یک بار — Vercel

1. برو [vercel.com](https://vercel.com) → ورود با **GitHub**
2. **Add New… → Project** → ریپو **`iamRuqia/AzKhanah`**
3. Framework: **Next.js** (خودش تشخیص می‌دهد)
4. **Environment Variables** → از لپ‌تاپ کپی کن (خط‌به‌خط، بدون `#`):
   ```
   C:\Users\ELITE\az-khana\deploy\vercel-env.txt
   ```
   (با دستور `powershell -File scripts/generate-vercel-env.ps1` ساخته می‌شود.)
5. **Deploy** بزن. چند دقیقه صبر کن تا سبز شود.
6. یک آدرس موقت می‌گیری مثل `az-khanah-xxx.vercel.app` — همان را باز کن و `/login` را تست کن.

**عکس محصول:** روی Vercel بدون **Cloudflare R2** (یا S3) آپلود کار نمی‌کند. بقیهٔ سایت (بازار، ورود، سفارش بدون عکس جدید) کار می‌کند تا R2 را اضافه کنی.

---

## ب) دامنه `azkhana.tick.company`

1. Vercel → پروژه → **Settings → Domains** → Add: `azkhana.tick.company`
2. Vercel یک **CNAME** می‌دهد (مثلاً `cname.vercel-dns.com`)
3. cPanel → **Zone Editor** یا **DNS** برای `tick.company`:
   - Type: **CNAME**
   - Name: **`azkhana`**
   - Target: همان چیزی که Vercel گفت
   - TTL: پیش‌فرض
4. ۵–۳۰ دقیقه صبر کن → در Vercel دامنه **Valid**
5. Vercel → **Environment Variables** → `NEXT_PUBLIC_SITE_URL` = `https://azkhana.tick.company` → **Redeploy**

---

## ج) دیتابیس

مهاجرت و seed را از لپ‌تاپ قبلاً زدی. هر بار migration جدید در گیت:

```powershell
$env:DATABASE_URL = "…unpooled…"
npm run db:migrate
```

---

## اگر بعداً عکس خواستی (R2)

در Vercel همان متغیرهای `STORAGE_DRIVER=s3` و `S3_*` از `.env.example` را بگذار و **Redeploy**.
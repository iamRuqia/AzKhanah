# دیپلوی روی tick.company — فقط کارهای تو در cPanel

همهٔ کارهای ممکن روی لپ‌تاپ انجام شده است:

- مهاجرت دیتابیس Neon (`npm run db:migrate`) ✔
- دسته‌ها + ادمین (`npm run db:seed`) ✔
- ساخت تولید (`npm run build`) بدون خطا ✔

ادمین: شمارهٔ `ADMIN_PHONE` در `.env.local` (الان `0700000000`) و همان رمزی که آنجا گذاشته‌ای.

> **یادآوری:** در `.env.local` شاخهٔ Neon با برچسب `dev` است. اگر می‌خواهی سایت زنده جدا از محیط توسعه باشد، بعداً در Neon یک شاخهٔ production بساز و فقط در cPanel آدرس‌های جدید را بگذار. برای شروع می‌توانی همین دیتابیس فعلی را استفاده کنی.

---

## قدم ۰ — فایل متغیرهای cPanel (روی لپ‌تاپ، یک بار)

در PowerShell از ریشهٔ پروژه:

```powershell
cd C:\Users\ELITE\az-khana
powershell -File scripts/generate-cpanel-env.ps1 -Domain "دامنه-واقعی-تو" -CpanelUser "نام-کاربری-cPanel"
```

فایل `deploy/tick-cpanel.env` ساخته می‌شود. محتوایش را در cPanel کپی می‌کنی (این فایل داخل گیت نیست).

`دامنه-واقعی-تو`: برای tick **زیردامنه** بزن تا `tick.company` عوض نشود، مثلاً `azkhana.tick.company` (بدون `https://` هم می‌توانی بدهی).

پیش‌فرض آماده: `deploy/tick-cpanel.env` برای **`https://azkhana.tick.company`** و کاربر **ticcompa**.

---

## قدم ۱ — پوشهٔ عکس‌ها

در **File Manager**:

1. مسیر: `/home/نام‌کاربری/az-khana-storage/uploads`
2. **بیرون از `public_html`** بساز.
3. Permission: `755`.

---

## قدم ۲ — اپ Node.js

1. **Setup Node.js App** (یا معادل در tick)
2. **Node 20 یا 22**
3. **Application root:** مثلاً `/home/نام‌کاربری/az-khana`
4. **Deploy از Git:** `https://github.com/iamRuqia/AzKhanah.git` — شاخه **`main`**
5. **Environment variables:** هر خط از `deploy/tick-cpanel.env` را اضافه کن (یا Import اگر دارد).

**مهم:** `NEXT_PUBLIC_SITE_URL` باید دقیقاً همان آدرس HTTPS سایت باشد.

---

## قدم ۳ — نصب و اجرا (Terminal cPanel)

```bash
cd ~/az-khana
npm ci
npm run build
```

در همان صفحهٔ Node.js:

- **Application mode / start:** `npm start`
- **Restart** اپ

SSL را برای دامنه روشن کن (AutoSSL / Let's Encrypt).

---

## قدم ۴ — تست

1. `https://دامنه/` باز شود
2. `https://دامنه/login` — ورود ادمین
3. از `/admin/categories` دسته‌ها را ببین
4. یک عکس آپلود کن؛ آدرس باید `https://دامنه/uploads/...` باشد

---

## بعد از هر آپدیت کد از GitHub

```bash
cd ~/az-khana
git pull
npm run db:migrate
npm ci
npm run build
```

بعد اپ Node را **Restart** کن.

---

## اگر مشکل بود

| علامت | کار |
|--------|-----|
| 502 | لاگ اپ Node در cPanel را ببین |
| لینک‌ها localhost | `NEXT_PUBLIC_SITE_URL` را درست کن و دوباره `npm run build` |
| عکس نمی‌آید | پوشهٔ `az-khana-storage/uploads` و `LOCAL_STORAGE_PATH` |

پشتیبانی tick: بگو «دامنه باید به اپ Node با `npm start` پراکسی شود و `/uploads` هم به همان برود.»
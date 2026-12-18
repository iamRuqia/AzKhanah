# آپلود ZIP در File Manager — چه کار می‌کند و چه کار نمی‌کند

## مهم

**از خانه** یک برنامهٔ **Node.js + PostgreSQL** است (فروشگاه، ورود، سفارش، عکس، داشبورد).

فایل ZIP مثل وردپرس **کل سایت را بالا نمی‌آورد**. روی هاست فقط PHP/فایل استاتیک بدون Node اجرا می‌شود.

| با ZIP در File Manager | بدون Node |
| --- | --- |
| یک **صفحهٔ خوش‌آمد موقت** با لوگو | ✔ |
| بازار، ورود، ثبت‌نام، سفارش، آپلود عکس | ✘ |

برای **نسخهٔ واقعی**: Node روی tick (تیکت) **یا** Vercel + DNS.

---

## کجا آپلود کنی (تا tick.company اصلی عوض نشود)

**نه** داخل `public_html` دامنهٔ اصلی.

مسیر زیردامنهٔ `azkhana.tick.company` است، معمولاً:

`/home/ticcompa/azkhana.tick.company`

---

## قدم‌ها (یک بار)

1. روی لپ‌تاپ فایل را بردار:
   `C:\Users\ELITE\az-khana\deploy\azkhana-static-placeholder.zip`
2. cPanel → **File Manager**
3. برو به پوشه **`azkhana.tick.company`** (کنار `public_html`)
4. **Upload** → همان ZIP
5. روی ZIP راست‌کلیک → **Extract**
6. مطمئن شو **`index.html`** داخل همان پوشه است (نه داخل زیرپوشهٔ اضافه)
7. باز کن: `https://azkhana.tick.company`

اگر بعد از Extract همه چیز داخل پوشهٔ `static-public-html` رفت، محتوا را یک سطح بالا ببر تا `index.html` کنارش `brand/` باشد.
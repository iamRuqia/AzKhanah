# فقط تو در cPanel — من از اینجا نمی‌توانم کلیک کنم

وضعیت الان (۱۸ دسامبر): `https://azkhana.tick.company` → **404** یعنی DNS و SSL خوب است، **اپ Node هنوز وصل نشده**.

---

## A) Setup Node.js App (یک بار)

1. cPanel → جستجو: **Setup Node.js App** (یا Application Manager)
2. **Create Application**
   - Node: **20** یا **22**
   - **Application root:** `az-khana` (مسیر کامل: `/home/ticcompa/az-khana`)
   - **Application URL:** `azkhana.tick.company`
   - **Application startup file / mode:** `npm start`
3. **Add Environment Variable** — هر خط از فایل روی لپ‌تاپ:
   `C:\Users\ELITE\az-khana\deploy\tick-cpanel.env`
4. **Run NPM Install** یا بعداً Terminal (قدم B)

اگر **Git** در همان صفحه هست:
- Repository: `https://github.com/iamRuqia/AzKhanah.git`
- Branch: `main`
- Clone into `az-khana`

اگر Git نیست: **Terminal** →  
`git clone https://github.com/iamRuqia/AzKhanah.git ~/az-khana`

---

## B) Terminal (کپی–پیست)

```bash
mkdir -p ~/az-khana-storage/uploads
chmod 755 ~/az-khana-storage ~/az-khana-storage/uploads
cd ~/az-khana
bash deploy/cpanel-terminal.sh
```

بعد در صفحه Node.js اپ → **Restart**.

---

## C) تست

https://azkhana.tick.company/login — شماره `0700000000`

`tick.company` اصلی را باز نکن برای تست؛ فقط زیردامنه.
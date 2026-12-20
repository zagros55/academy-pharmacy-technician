# آکادمی آموزش تکنسین داروخانه (Pharmacy Technician Education Academy)

پلتفرم جامع آموزشی و فروشگاهی تکنسین داروخانه با طراحی شیشه‌ای (Glassmorphism) و پشتیبانی کامل از زبان فارسی (RTL)، متصل به پایگاه داده PostgreSQL و ربات تلگرام `@Packigmedicalbot` با پرداخت Telegram Stars (`XTR`).

## ساختار پروژه

- `server.ts`: سرور Express شامل APIهای احراز هویت، دوره‌ها، دانلود فایل‌های محافظت‌شده، آزمون آنلاین، پنل مدیریت و Webhook ربات تلگرام
- `bot/index.ts`: اسکریپت مستقل اجرای ربات تلگرام `@Packigmedicalbot` در حالت Long-Polling
- `src/server/telegram-bot.ts`: منطق پردازش Deep Linking (`order_<orderCode>`)، صدور فاکتور `XTR`، اعتبارسنجی `pre_checkout_query` و ثبت تراکنش در `successful_payment`
- `src/db/schema.ts`: ساختار کامل جداول PostgreSQL با Drizzle ORM
- `src/pages/*`: صفحات ده‌گانه وب‌سایت (صفحه اصلی، داروشناسی، نسخه‌خوانی، مهارت تکنسین، فروشگاه، جزئیات دوره، درباره و تماس، ورود و ثبت‌نام، پنل دانشجو، پنل مدیریت)
- `public/*`: آیکون‌ها و فایل‌های اپلیکیشن وب پیشرونده (PWA) قابل نصب بدون نیاز به Google Play
- `android-app/`: سورس بسیار سبک اپلیکیشن اندروید (WebView خالص، پشتیبانی از اندروید ۵.۰ به بالا / `minSdk 21`، بدون Google Play Services و بدون کتابخانه‌های اضافی)
- `.github/workflows/build-apk.yml`: گردش‌کار خودکار GitHub Actions برای ساخت فایل نصبی `app-release.apk`

## اپلیکیشن موبایل سبک (بدون نیاز به Google Play)

۱. **نصب مستقیم وب‌اپلیکیشن (PWA)**:
   روی دکمه «نصب اپلیکیشن» در نوار بالای سایت کلیک کنید تا آکادمی روی صفحه اصلی اندروید و آیفون نصب شود و در حالت آفلاین نیز صفحه راهنما و محتوای کش‌شده در دسترس باشد.

۲. **ساخت و دانلود فایل APK اندروید (اندروید ۵.۰ به بالا)**:
   - پروژه پس از Push شدن در مخزن GitHub به‌صورت خودکار توسط GitHub Actions بیلد می‌شود (یا از تب **Actions -> Build Lightweight Android APK -> Run workflow** اجرا کنید).
   - فایل نصبی `app-release.apk` را از بخش **Artifacts** همان صفحه با نام `pharmacy-academy-lite-apk` دانلود و مستقیماً روی گوشی نصب کنید.
   - برای تغییر دامنه پیش‌فرض وب‌سایت درون اپلیکیشن، مقدار `academy_url` را در `android-app/app/src/main/res/values/strings.xml` ویرایش کنید.
   - جزئیات تکمیلی در فایل `android-app/README-ANDROID.md` قرار دارد.

## نصب و راه‌اندازی محلی

1. نصب وابستگی‌ها:
   ```bash
   npm install
   ```
2. کپی فایل نمونه تنظیمات محیطی و تکمیل مقادیر:
   ```bash
   cp .env.example .env
   ```
   متغیرهای ضروری:
   - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`
   - `TELEGRAM_BOT_TOKEN`: توکن ربات `@Packigmedicalbot` از `@BotFather`
   - `TELEGRAM_WEBHOOK_SECRET`: کلید مخفی تأیید هدر وب‌هوک تلگرام
   - `APP_URL`: دامنه HTTPS فعال سرور
3. همگام‌سازی جداول پایگاه داده:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts --force
   ```
4. اجرای محیط توسعه:
   ```bash
   npm run dev
   ```

## فعال‌سازی ربات تلگرام (@Packigmedicalbot)

- **روش Webhook (پیشنهادی برای سرور و Cloud Run)**:
  پس از تنظیم `TELEGRAM_BOT_TOKEN` و `APP_URL` با پروتکل `https://`، وارد پنل مدیریت -> تب «ربات تلگرام و تنظیمات» شوید و روی دکمه **ثبت خودکار Webhook** کلیک کنید.
- **روش Polling (برای سرور بدون HTTPS عمومی)**:
  مقدار `TELEGRAM_USE_POLLING="true"` را در `.env` قرار دهید یا دستور `npm run bot` را اجرا کنید.

## راهنمای انتشار روی هاست و اتصال دامنه

1. بیلد نسخه نهایی فرانت‌اند:
   ```bash
   npm run build
   ```
2. اجرای سرور تولید:
   ```bash
   npm run start
   ```
3. روی سرور لینوکسی یا Cloud Run، پورت `3000` را پشت Nginx یا Reverse Proxy دارای گواهی SSL (HTTPS) قرار دهید و دامنه اصلی را در `APP_URL` ثبت کنید.
4. در پنل مدیریت DNS دامنه خود، رکورد `A` یا `CNAME` را به سرور متصل کرده و پس از فعال شدن HTTPS، Webhook ربات تلگرام را روی `https://yourdomain.com/api/telegram/webhook` تنظیم نمایید.

## نکات امنیتی GitHub

- فایل‌های `.env` و کلیدهای محرمانه (`TELEGRAM_BOT_TOKEN`, `SESSION_SECRET`, رمز عبور پایگاه داده) هرگز نباید در مخزن GitHub قرار گیرند.
- قبل از Push به GitHub از وجود `.env` در `.gitignore` مطمئن شوید و مقادیر حساس را صرفاً در بخش Secrets/Environment Variables هاست یا AI Studio ثبت کنید.

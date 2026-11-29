# نامه‌های روز مادر 🌸

وب‌اپلیکیشن نمایش نامه‌های دست‌نویس دانش‌آموزان برای مادران با لینک اختصاصی و پنل مدیریت مدرسه (ساخته‌شده با TanStack Start، React و Supabase).

## راه‌اندازی محلی

1. متغیرهای محیطی فایل `.env` را تکمیل کنید (بر اساس `.env.example`):
   - `SUPABASE_URL` و `VITE_SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY` و `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (کلید جدید Secret از داشبورد Supabase)
   - `ADMIN_PASSWORD` (رمز عبور پنل مدیر `/admin`)
   - `SESSION_SECRET` (یک رشته تصادفی حداقل ۳۲ کاراکتری)
2. نصب وابستگی‌ها:
   ```bash
   npm install
   # یا
   bun install
   ```
3. اجرای پروژه در حالت توسعه:
   ```bash
   npm run dev
   ```
4. ساخت نسخه نهایی (Build):
   ```bash
   npm run build
   ```

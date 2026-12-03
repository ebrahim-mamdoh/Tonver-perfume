# Tonver Perfume — React + Vite + Supabase (Monorepo)

## التشغيل

```powershell
npm install
```
```powershell
npm run dev
```
- المتجر: http://localhost:5173
- لوحة التحكم: http://localhost:5173/admin

للنشر (Production):
```powershell
npm run build
```
الناتج في `apps/web/dist/`.

**النشر على Vercel:** Import the repo → **Root Directory = `apps/web`** → Framework: Vite.
**النشر على Netlify:** Base directory = `apps/web`، Build command = `npm run build`، Publish = `dist`.
(ملفات الـ routing جاهزة: `apps/web/public/_redirects` و `apps/web/vercel.json`)

## هيكل المشروع (Monorepo — npm workspaces)

```
package.json                 ← الروت: workspaces + سكربتات dev/build
apps/
  web/                       ← تطبيق React (المتجر + لوحة التحكم)
    index.html, vite.config.js, .env.example
    public/assets/           ← اللوجو، الصور، أيقونات الدفع
    src/
      main.jsx, App.jsx      ← نقطة البداية والـ routes
      config.js              ← اسم المتجر، العملة، السوشيال، الـ collections
      lib/
        data.js              ← طبقة البيانات (محلي أو Supabase)
        demoProducts.js      ← منتجات تجريبية
        i18n.js              ← كل نصوص المتجر (إنجليزي/عربي)
        hooks.js             ← hooks مشتركة (animation, body lock, ...)
      store/                 ← المتجر
        StoreLayout.jsx      ← الهيكل العام (هيدر / فوتر / سلة)
        Header.jsx, Footer.jsx, Overlays.jsx
        Collection.jsx       ← المنتجات + الفلاتر + الترتيب + الصفحات
        ProductCard.jsx, nav.js
      admin/                 ← لوحة التحكم (بتتحمل بس لما تفتح /admin)
        Admin.jsx, Dashboard.jsx, ProductForm.jsx
      styles/store.css, admin.css
supabase/
  schema.sql                 ← جداول وصلاحيات Supabase
  seed.sql                   ← (اختياري) منتجات تجريبية
```

## الروابط
| الرابط | الصفحة |
|---|---|
| `/` | كل المنتجات |
| `/collections/for-him` | للرجال |
| `/collections/for-her` | للنساء |
| `/collections/bundles` | الباكدجات |
| `/collections/unisex` | للجنسين |
| `/admin` | لوحة التحكم |

---

## وضعين للتشغيل

**1) وضع محلي (الحالي):** مفيش ملف `apps/web/.env.local` → اللوحة شغالة والتعديلات بتتحفظ في المتصفح بتاعك بس (للتجربة).

**2) وضع Supabase:** أول ما تحط المفاتيح في `.env.local` وتعيد تشغيل `npm run dev`، المتجر واللوحة بيشتغلوا على قاعدة البيانات.

## ربط Supabase (على اللاب التاني)

1. اعمل مشروع على https://supabase.com
2. **SQL Editor → New query** → الصق `supabase/schema.sql`
   - غيّر `admin@example.com` في آخر الملف لإيميلك، وبعدين **Run**.
3. (اختياري) شغّل `supabase/seed.sql` للمنتجات التجريبية.
4. **Authentication → Users → Add user** بنفس الإيميل + كلمة سر (Auto Confirm).
5. **Authentication → Sign In / Providers** → اقفل **Allow new users to sign up**.
6. انسخ `apps/web/.env.example` لملف جديد `apps/web/.env.local` واملاه من **Project Settings → API**:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   ⚠️ **ماتحطش أبداً** الـ `service_role` key.
7. أعد تشغيل `npm run dev` وافتح `/admin` → سجّل دخول.

> على Netlify/Vercel: ضيف نفس المتغيرين في إعدادات **Environment Variables** للمشروع.

### نقل المنتجات من الوضع المحلي
1. قبل الربط: اللوحة → **المزيد → تصدير JSON**
2. بعد الربط وتسجيل الدخول: **المزيد → استيراد JSON** (الصور المرفوعة محلياً بتترفع تلقائياً على Supabase Storage)

### الأمان
- الزوار يشوفوا المنتجات المنشورة بس.
- الإضافة/التعديل/الحذف/رفع الصور مسموحة بس للإيميلات اللي في جدول `admins`:
  ```sql
  insert into public.admins (email) values ('other@email.com');
  ```

---

## تغيير الـ Assets
| عايز تغيّر | فين |
|---|---|
| اللوجو | `apps/web/public/assets/logo.svg` |
| المنتجات والصور | من `/admin` |
| اسم البراند / العملة / السوشيال | `apps/web/src/config.js` |
| نصوص المتجر وشريط الإعلان | `apps/web/src/lib/i18n.js` |
| لينكات المنيو | `apps/web/src/store/nav.js` |
| الألوان والخطوط | `:root` في `apps/web/src/styles/store.css` |
| أيقونات الدفع | `apps/web/public/assets/icons/` |

## ملاحظات
- زرار Check out والنشرة البريدية لسه مش مربوطين بدفع/إيميل حقيقي.

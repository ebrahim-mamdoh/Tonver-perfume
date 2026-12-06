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
| اللوجو | `apps/web/public/assets/logo.webp` (+ `logo-240.webp` للهيدر) |
| المنتجات والصور | من `/admin` |
| اسم البراند / العملة / السوشيال | `apps/web/src/config.js` |
| نصوص المتجر وشريط الإعلان | `apps/web/src/lib/i18n.js` |
| لينكات المنيو | `apps/web/src/store/nav.js` |
| الألوان والخطوط | `:root` في `apps/web/src/styles/store.css` |
| أيقونات الدفع | `apps/web/public/assets/icons/` |

## SEO / GEO / AEO / السرعة

`npm run build` بيعمل 3 خطوات:
1. يبني التطبيق.
2. يبني نسخة للسيرفر (`src/entry-server.jsx`).
3. يشغّل `scripts/prerender.mjs`، اللي بيحوّل كل صفحة لـ HTML جاهز فيه المحتوى والأسعار.

اللي بيطلع من الخطوة التالتة:

| الملف | فايدته |
|---|---|
| `dist/**/*.html` | كل صفحة (الرئيسية، المجموعات، كل منتج، الصفحات) جاهزة بالمحتوى + title + description + canonical + Open Graph + JSON-LD |
| `sitemap.xml` | كل الروابط والصور لجوجل |
| `robots.txt` | مسموح لمحركات البحث ومساعدين الذكاء الاصطناعي (ChatGPT, Claude, Perplexity, Gemini) — والـ `/admin` ممنوع |
| `llms.txt` | ملخص نصي للبراند والمنتجات والأسعار والسياسات والأسئلة الشائعة للـ AI |
| `app.html` | صفحة فاضية لأي رابط تاني (لوحة التحكم، منتج اتضاف بعد آخر نشر) |

- **البيانات المنظمة (JSON-LD):**
  - على كل الصفحات: `OnlineStore` و`WebSite`.
  - صفحات المنتجات: `Product` (سعر، توفر، شحن، استرجاع، تقييمات لو موجودة).
  - الصفحة الرئيسية: `FAQPage` (من قسم "أسئلة شائعة").
  - كمان: `BreadcrumbList` و`CollectionPage` و`AboutPage`/`ContactPage`.
- **أسئلة شائعة:** موجودة في `src/lib/siteContent.js` (`faq`). آخر سؤال ("إيه عطور تونفر المتاحة؟") بيتولّد لوحده من المنتجات.
- **روابط المنتجات:** بقت `/products/3-cognac-spice`. الروابط القديمة (`/products/3`) لسه شغالة وبتتحوّل للجديدة.

### ⚠️ بعد ما تعدّل منتجات من لوحة التحكم
الزوار بيشوفوا التعديل فورًا. لكن نسخة الـ HTML اللي جوجل والواتساب بيقروها بتتحدّث مع **كل نشر جديد**. عشان تحدّثها:
- اعمل أي push على `main`، أو
- من Vercel: **Deployments → آخر نشر → ⋯ → Redeploy**.

### صورة المشاركة (OG)
| الصفحة | الصورة |
|---|---|
| الرئيسية والمجموعات | `public/assets/og/tonver-og.jpg` (1200×630) |
| كل منتج | `public/assets/og/products/<id>-<slug>.jpg`، مثال: `3-cognac-spice.jpg` |

لو المنتج ملوش صورة في `og/products`، صورته العادية هي اللي بتظهر.

### بانرات الرئيسية
- كل بانر بيظهر بأبعاد صورته كاملة، من غير قص.
- على الموبايل بتظهر نسخة متقصوصة بإيد عشان كل الإزايز تبان:
  - `public/assets/home/<name>-sm.webp` للشاشات العالية الدقة.
  - `-sm-740.webp` نسخة أخف لباقي الموبايلات.
- أبعاد كل صورة متسجلة في `BUNDLED` في `src/store/Home.jsx`. لو غيّرت صورة من دول، حدّث الأبعاد هناك.
- بانر Drop صورته الأصلية طولية، فعلى الكمبيوتر بيستخدم `drop-wide.webp` (نفس الصورة متلفّة بالعرض) عشان يملا عرض الشاشة زي باقي البانرات.
- لو حطيت صورة بانر من لوحة التحكم، بتتعرض 16:9 على الكمبيوتر و 4:5 على الموبايل.

### دومين خاص
لو ربطت دومين (مثلاً `tonver.com`)، ضيف في Vercel → Environment Variables:
```
SITE_URL=https://tonver.com
```
وبعدين اعمل Redeploy. من غيره بيتاخد دومين الـ production من Vercel تلقائيًا.

### صور المنتجات
| الصور | المصدر | النسخ الأصغر |
|---|---|---|
| المنتجات اللي جوه `public/assets/products/` | الريبو | ليها نسخ أصغر (`-360` / `-480` / `-800`)، والموبايل بيحمّل الأصغر |
| الصور المرفوعة من اللوحة | Supabase | بتتصغّر لـ 1200px وقت الرفع |

## ملاحظات
- زرار Check out والنشرة البريدية لسه مش مربوطين بدفع/إيميل حقيقي.

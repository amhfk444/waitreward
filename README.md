# ⏱ WaitReward — نظام مكافآت الانتظار الذكي

> حوّل وقت انتظار مناديب التوصيل إلى مكافآت + تعليقات Google Maps تلقائية

---

## 🏗 هيكل المشروع

```
waitreward/
├── database/
│   └── schema.sql          ← قاعدة البيانات الكاملة (PostgreSQL)
├── backend/
│   ├── server.js            ← نقطة البداية
│   ├── db.js                ← اتصال قاعدة البيانات
│   ├── middleware/
│   │   └── auth.js          ← JWT authentication
│   └── routes/
│       ├── auth.js          ← تسجيل دخول/مناديب/مطاعم
│       ├── sessions.js      ← جلسات الانتظار (الجوهر)
│       ├── reviews.js       ← توليد تعليق Maps بالذكاء الاصطناعي
│       ├── drivers.js       ← بيانات المناديب
│       ├── restaurants.js   ← بيانات المطاعم
│       ├── redemptions.js   ← صرف النقاط
│       └── admin.js         ← لوحة الإدارة
└── frontend/
    └── src/
        ├── App.jsx           ← الراوتر الرئيسي
        ├── App.css           ← التصميم الكامل
        ├── hooks/
        │   └── useWaitTimer.js  ← المؤقت الذكي
        ├── utils/
        │   └── api.js        ← Axios instance
        └── pages/
            ├── LoginPage.jsx
            ├── DriverDashboard.jsx
            ├── RestaurantDashboard.jsx
            ├── ReviewPage.jsx
            ├── LeaderboardPage.jsx
            └── AdminDashboard.jsx
```

---

## 🚀 خطوات التشغيل

### 1. إعداد قاعدة البيانات

**خيار أ: Supabase (مجاني وسريع)**
1. افتح [supabase.com](https://supabase.com) وأنشئ مشروع جديد
2. افتح SQL Editor والصق محتوى `database/schema.sql` ثم Run
3. انسخ DATABASE_URL من Settings → Database

**خيار ب: PostgreSQL محلي**
```bash
createdb waitreward
psql waitreward < database/schema.sql
```

### 2. تشغيل الباك إند

```bash
cd backend
cp .env.example .env
# عدّل .env وأضف DATABASE_URL و ANTHROPIC_API_KEY
npm install
npm run dev
```

### 3. تشغيل الفرونت إند

```bash
cd frontend
npm install
npm start
```

الموقع يفتح على: `http://localhost:3000`

---

## 🔑 بيانات تجريبية جاهزة

| الدور | رقم الهاتف |
|-------|-----------|
| مندوب | 0501111111 |
| مطعم  | 0122345678 |

---

## 💰 نموذج الربح

| المصدر | المبلغ |
|--------|--------|
| باقة أساسية / شهر | 149 ريال |
| باقة احترافية / شهر | 299 ريال |
| باقة مؤسسية / شهر | 599 ريال |
| نقاط إضافية | 50 هللة / 100 نقطة |

---

## ⚙️ API Endpoints الرئيسية

```
POST /api/auth/driver/register   ← تسجيل مندوب
POST /api/auth/driver/login      ← دخول مندوب
POST /api/auth/restaurant/login  ← دخول مطعم

POST /api/sessions/start         ← بدء الانتظار
GET  /api/sessions/active        ← الجلسة الحالية
POST /api/sessions/:id/complete  ← إنهاء + نقاط

POST /api/reviews/generate       ← توليد تعليق AI
POST /api/reviews/:id/publish    ← تأكيد النشر (+50 نقطة)

GET  /api/drivers/me/stats       ← إحصائيات المندوب
POST /api/redemptions            ← صرف النقاط
GET  /api/admin/stats            ← إحصائيات الإدارة
```

---

## 🛠 التقنيات المستخدمة

- **Frontend**: React 18 + React Router
- **Backend**: Node.js + Express
- **Database**: PostgreSQL (Supabase)
- **AI**: Claude claude-sonnet-4-20250514 لتوليد التعليقات
- **Auth**: JWT

---

## 📱 للنشر على الإنترنت

**Backend**: Railway / Render / Heroku
```bash
# Railway
railway login && railway init && railway up
```

**Frontend**: Vercel / Netlify
```bash
cd frontend && npm run build
# ارفع مجلد build
```

# TOLA Textile — to'qimachilik kompaniyasi sayti (demo-versiya)

[![CI](https://github.com/jasur-abdulxaev/Top---Style-Tola/actions/workflows/ci.yml/badge.svg)](https://github.com/jasur-abdulxaev/Top---Style-Tola/actions/workflows/ci.yml)

Tijoriy taklif (prays-list) bo'yicha sayt: ulgurji katalog, 3 til (oʻzbek, rus, ingliz), kunduzgi/tungi rejim, SEO + AI-qidiruv (GEO), arizalar Telegram-botga, admin-panel.
Kompaniya nomi, manzil, narxlar va sertifikatlar — **namunaviy ma'lumotlar** (buyurtmachining haqiqiy ma'lumotlari bilan almashtiriladi).

## Docker orqali ishga tushirish (tavsiya etiladi)

Docker Desktop o'rnatilgan bo'lsa, sayt fonda doimiy ishlaydi (kompyuter qayta yoqilganda ham o'zi ko'tariladi):

Birinchi marta `.env` yarating va unda `ADMIN_PASSWORD` hamda `SESSION_SECRET` ni to'ldiring
(konteyner production rejimida ishlaydi va ularsiz ishga tushmaydi):

```bash
copy .env.example .env
```


```bash
docker compose up -d --build
```

Sayt: **http://localhost:3000**. Koddagi o'zgarishlardan keyin shu buyruqni qayta bering — konteyner yangilanadi.
Arizalar va admin-paneldagi tahrirlar `tola-data` Docker tomida saqlanadi, qayta qurilganda yo'qolmaydi.
Sozlamalar `.env` faylidan olinadi.

```bash
docker compose logs -f
```

```bash
docker compose down
```

## Kompyuterda ishga tushirish (Windows / macOS / Linux)

**Windows'da eng oson yo'l:** loyiha papkasidagi `ishga-tushirish.bat` faylini ikki marta bosing — u Node.js borligini tekshiradi,
birinchi marta kutubxonalarni o'rnatadi, serverni ishga tushiradi va brauzerda saytni ochadi.

Qo'lda:

1. **Node.js 26 LTS** (yoki kamida 22) o'rnating: https://nodejs.org (o'rnatishda hamma narsani standart qoldiring).
2. Loyihani yuklab oling (`git clone https://github.com/jasur-abdulxaev/Top---Style-Tola.git` yoki GitHub'dan ZIP) va loyiha papkasida terminal oching (Windows: papkada bo'sh joyga o'ng tugma → «Открыть в терминале»).
3. Buyruqlar:

```bash
npm install
```

```bash
npm start
```

4. Brauzerda oching: **http://localhost:3000** — sayt (oʻzbekcha `/uz`, ruscha `/ru`, inglizcha `/en`), **http://localhost:3000/admin** — admin-panel (lokal ishlab chiqish rejimida standart parol `admin123`; production'da ishlamaydi).

Kod o'zgarganda avtomatik qayta yuklash uchun `npm start` o'rniga `npm run dev`.

Sozlamalar (parol, Telegram, analitika): `.env.example` faylidan nusxa olib `.env` deb nomlang va to'ldiring.
Windows'da:

```bash
copy .env.example .env
```

## TZ (prays-list) bo'yicha nima qilingan

| Bosqich | Saytda |
|---|---|
| **1. Sayt ishlab chiqish** | Brendga mos unikal dizayn, telefon/planshetga moslashuvchan · katalog filtrlari: kategoriya, **mato, tarkib, zichlik, o'lcham, rang** · rasm galereyali mahsulot kartochkalari · ariza va **ulgurji so'rov** formasi · **3 til: o'zbekcha (asosiy), ruscha va inglizcha** · **kunduzgi / tungi rejim** · admin-panel (arizalar + mahsulotlar) · Google Analytics va Yandex.Metrika (`.env` da ID) |
| **2. SEO** | Har bir sahifada title/description, `hreflang`, canonical, Open Graph · **Schema.org**: Organization/LocalBusiness, Product, FAQPage, BreadcrumbList · `/sitemap.xml` (uz + ru + en, alternate havolalar bilan) · `/robots.txt` · **8 ta kategoriya sahifasi** (`/uz/catalog/bedding` …): o'z title/description/H1, uch tilda SEO-matn, ItemList belgilash; eski `?category=` havolalari 301 bilan yo'naltiriladi |
| **3. AI-qidiruv (GEO)** | `/llms.txt` — neyrotarmoqlar uchun kompaniya faktlari (ishlab chiqarish, min. buyurtma, muddat, sertifikatlar, mahsulotlar) · robots.txt'da GPTBot, ClaudeBot, PerplexityBot, Google-Extended, YandexBot uchun aniq ruxsat · «Savol — javob» bloki + FAQPage belgilash |
| **4. Telegram-bot** | Saytdagi har bir ariza darhol menejer/guruhga keladi · **«Принято / В работе / Закрыто»** tugmalari saytdagi statusni o'zgartiradi · **30 daqiqa** javobsiz qolgan ariza haqida eslatma · **kunlik hisobot** (soati `.env` da) · Google-jadvalga yozish (Apps Script webhook) · admin-paneldan CSV eksport |

## Tillar va dizayn

- **Tillar:** **oʻzbekcha** (asosiy, `/uz`), **ruscha** (`/ru`) va **inglizcha** (`/en`). `/` brauzer tiliga qarab
  yoʻnaltiradi (rus → `/ru`, ingliz → `/en`, qolganlari → `/uz`). Har bir sahifada `hreflang` uchala til uchun va
  `x-default` (→ `/uz`). Matnlar: `src/locales/{uz,ru,en}.json`; kategoriyalar, SEO-matnlar va mahsulotlar — `{ uz, ru, en }`
  (admin-panelda uchala nom majburiy). Testlar inglizcha sahifalarda kirill yoki oʻzbekcha soʻz qolmaganini va har bir
  kategoriya/mahsulotda uchala til borligini tekshiradi.
- **Kunduzgi / tungi rejim:** sarlavhadagi oy/quyosh tugmasi. Birinchi kirishda tizim sozlamasiga
  (`prefers-color-scheme`) moslashadi, tanlov `localStorage` da saqlanadi. Mavzu sahifa chizilishidan oldin
  qo'llanadi — oq «miltillash» bo'lmaydi.
- **Uslub:** premium muharrirlik uslubi. Palitra: deep navy `#182B32`, silk gold `#C8A66B`, ivory `#F3EFE5`,
  burgundy `#873F43`, charcoal `#242424`, white. Shriftlar: Cormorant Garamond (sarlavhalar) + Manrope
  (navigatsiya, matn, interfeys) — `public/fonts` da lokal.
- **Animatsiyalar (kinematik qatlam, `public/js/motion.js`):** GSAP + ScrollTrigger + Lenis, `public/vendor`
  da lokal (CDN yoʻq, litsenziyalar — `public/vendor/LICENSES.md`, yangilash — `npm run vendor`):
  silliq aylantirish (faqat sichqoncha/tachpad), sarlavha soʻzlarining niqob ostidan chiqishi, rasmlarning
  «toʻquv» ochilishi (tanda iplari navbat bilan tortiladi), iqtibos soʻzlarining aylantirish bilan boʻyalishi,
  ishlab chiqarish bosqichlari boʻylab oltin ip, raqamlar sanalishi, kategoriya rasmlarining parallaksi,
  yuguruvchi qatorning aylantirish tezligiga javobi, asosiy tugmalarning kursorga tortilishi.
  Kutubxona yuklanmasa yoki `prefers-reduced-motion` yoqilgan boʻlsa — oddiy CSS-animatsiyalar / statik koʻrinish.
- **Hamkorlik boʻlimi (bosh sahifa oxiri):** manzil, telefon, email, Telegram, Instagram, Google Maps (bo'limga
  yaqinlashganda o'zi yuklanadi — sahifa ochilishini sekinlashtirmaydi) va yoʻnalish tanlanadigan hamkorlik soʻrovi formasi
  (`type: partner`, `segment`: retail / horeca / brand / export) — Telegram, Google-jadval, CSV va admin-panelda koʻrinadi.
- **Milliy ruh (me'yorida):** atlas/adrasdagi **abr (ikat)** naqshi — bo'lim ajratgichlari va futer chegarasida;
  **suzani** gul-rozetkasi — logotip, favicon, iqtibos bloki va fonda sekin aylanuvchi bezak; **paxta guli** —
  ikonkalar (ishlab chiqarish bosqichlari, HoReCa ro'yxati, yuguruvchi qator). Naqshlar SVG (`public/img/orn/`),
  CSS mask orqali ranglanadi — kunduzgi va tungi rejimda avtomatik moslashadi.

## Telegram-botni ulash (5 daqiqa)

1. Telegram'da **@BotFather** → `/newbot` → bot tokenini oling.
2. `.env` ga yozing: `TELEGRAM_BOT_TOKEN=...` va saytni qayta ishga tushiring (`npm start`).
3. Botga (yoki bot qo'shilgan ishchi guruhga) `/start` yozing — bot **chat ID** ni yuboradi.
4. `.env` ga `TELEGRAM_CHAT_ID=...` yozing va qayta ishga tushiring. Endi saytdagi arizalar shu chatga keladi.
   Botdagi `/report` buyrug'i hisobotni hoziroq yuboradi.

Bot long polling orqali ishlaydi — lokal kompyuterda ham ishlaydi, ochiq domen kerak emas.

## Google-jadvalni ulash (ixtiyoriy)

1. Yangi Google-jadval → «Расширения» → «Apps Script», quyidagi kodni joylang:

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(['ID','Sana','Status','Turi','Yoʻnalish','Ism','Telefon','Kompaniya','Mahsulot','Hajm','Izoh','Til','Sahifa']);
  sh.appendRow([d.id, d.createdAt, d.status, d.type, d.segment, d.name, d.phone, d.company, d.product, d.quantity, d.message, d.lang, d.page]);
  return ContentService.createTextOutput('ok');
}
```

2. «Начать развертывание» → «Веб-приложение», kirish: «Все» → URL'ni `.env` dagi `GOOGLE_SHEETS_WEBHOOK_URL` ga yozing.

## Loyiha tuzilishi

```
src/
  server.js, app.js        Express server, xavfsizlik headerlari
  routes/site.js           sahifalar (/uz, /ru, /en), sitemap, robots, llms.txt
  routes/api.js            POST /api/leads — ariza qabul qilish (validatsiya, honeypot, rate limit)
  routes/admin.js          admin-panel: arizalar, statuslar, CSV, mahsulotlar CRUD
  services/telegram.js     Telegram-bot (tugmalar, eslatma, kunlik hisobot)
  services/sheets.js       Google-jadval
  seo.js                   Schema.org, sitemap, robots, llms.txt
  locales/{uz,ru,en}.json  sayt matnlari
views/                     EJS shablonlar (server-render — SEO uchun)
public/                    CSS, JS, rasmlar (public/img)
data/seed/                 boshlang'ich katalog; ish vaqtida data/*.json yaratiladi
scripts/fetch-images.mjs   rasmlarni Pexels'dan qayta yuklash (npm run images)
scripts/export-static.mjs  serversiz statik nusxa dist/ (npm run export)
test/                      testlar (npm test)
```

## Rasmlar

Barcha fotolar — **Pexels** (bepul litsenziya, tijoriy foydalanish mumkin: https://www.pexels.com/license/), ro'yxati `scripts/fetch-images.mjs` da.
Haqiqiy sayt uchun buyurtmachining o'z mahsulot fotolari bilan almashtiring: faylni `public/img` ga qo'ying va admin-panelda mahsulotga belgilang.

## Production'ga chiqarishdan oldin

- `.env`: `NODE_ENV=production`, kamida 12 belgili `ADMIN_PASSWORD` va kamida 32 belgili tasodifiy `SESSION_SECRET`
  (`openssl rand -hex 32`), `SITE_URL=https://domen.uz`. Repozitoriy ochiq: koddagi va `.env.example` dagi namunaviy
  qiymatlar (`admin123`, `change-me` …) hammaga ma'lum, shuning uchun production'da server ularni qabul qilmaydi.
- Hosting **Node.js**ni qo'llab-quvvatlashi kerak (cPanel'da «Setup Node.js App» yoki VPS + PM2/Docker + Caddy/Nginx, HTTPS). Shared hostingda Node.js bo'lmasa — oldindan tekshiring.
- Demo'da ma'lumotlar JSON fayllarda (`data/`). Ko'p arizalar va bir nechta menejer uchun — PostgreSQL/SQLite'ga o'tkazish (store interfeysi o'zgarmaydi).
- Admin-panelga rasm yuklash, kategoriyalar SEO-matnlarini kengaytirish, haqiqiy kontaktlar va xarita koordinatalari (`src/site.js`).
- Search Console va Yandex.Webmaster'ga `sitemap.xml` ni qo'shish.

## Buyruqlar

| Buyruq | Vazifasi |
|---|---|
| `npm start` | saytni ishga tushirish |
| `npm run dev` | o'zgarishlarda avtomatik qayta yuklash |
| `npm test` | testlar (sahifalar, SEO-fayllar, arizalar, admin, Telegram-bot, production sozlamalari) |
| `npm run images` | rasmlarni qayta yuklash |
| `npm run export` | statik nusxa `dist/` ga |

## CI

Har bir push va pull request'da GitHub Actions (`.github/workflows/ci.yml`) testlarni Node 22, 24 va 26 da ishga tushiradi,
statik eksport va Docker obrazi yig'ilishini tekshiradi. Kutubxonalar yangilanishini Dependabot haftasiga bir kuzatadi.

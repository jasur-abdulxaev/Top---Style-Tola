# Holat va keyingi qadamlar (2026-12-20)

## Qilingan
- Sayt TZ bo'yicha tayyor: katalog + filtrlar, mahsulot sahifalari, ariza/ulgurji forma, admin-panel,
  SEO (Schema.org, sitemap, robots), GEO (llms.txt, AI-botlarga ruxsat), Telegram-bot (statuslar,
  30 daqiqa eslatma, kunlik hisobot), Google Sheets webhook.
- Faqat 2 til: o'zbekcha (asosiy, `/uz`) va ruscha (`/ru`). O'zbekcha matnlar qayta ko'rib chiqilgan.
- Kunduzgi/tungi rejim: tizim sozlamasi asosida yoqiladi, tanlov saqlanadi.
- Editorial dizayn + animatsiyalar + milliy naqshlar: abr (ikat), suzani, paxta guli.
- 8 ta kategoriya SEO-sahifasi (`/uz/catalog/bedding` …), ikki tilda SEO-matn, ItemList.
- Windows uchun `ishga-tushirish.bat` (bir bosishda ishga tushirish).
- Testlar: `npm test` 13/13; brauzer E2E (rejim, til, filtr, forma, admin, mobil menyu) o'tgan.
- Preview (claude.ai artifact) oxirgi versiyaga yangilangan.

## Keyingi qadamlar
1. Lokal ishga tushirish (D disk): foydalanuvchi Claude desktop → Settings → Claude Code → Remote Control'da
   papka qo'shadi → klon, `npm install`, `npm start`. Yoki `ishga-tushirish.bat`.
2. Figma / frontend-design plaginlari ulansa — dizaynni Figma'da ko'rib chiqish.
3. Buyurtmachidan haqiqiy ma'lumotlar: nom, kontaktlar, narxlar, sertifikatlar, mahsulot fotolari.
4. Production: domen, hosting (Node.js), `.env` (kuchli parol/secret, Telegram token, GA/YM ID),
   ma'lumotlarni PostgreSQL/SQLite'ga o'tkazish, admin'ga rasm yuklash.
5. Milliy naqshlar bo'yicha fikr-mulohaza: kuchaytirish/kamaytirish.

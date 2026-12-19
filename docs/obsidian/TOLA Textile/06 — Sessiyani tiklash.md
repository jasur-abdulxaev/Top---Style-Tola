# Sessiyani tiklash — TOLA Textile

Yangi sessiyada avval shuni o'qing, keyin oxirgi `Kunlik/` eslatma va repodagi `docs/HOLAT.md`.

## Holat (2026-12-19)
- TZ'ning 4 bosqichi kodda tayyor; testlar 12/12, brauzer E2E o'tgan.
- 2 til (uz/ru), kunduzgi/tungi rejim, animatsiyalar, milliy naqshlar — `main` da.
- Preview yangilangan. Lokal server foydalanuvchi kompyuterida hali ishga tushirilmagan.

## Kod xaritasi
- `src/routes/site.js` — sahifalar, sitemap, robots, llms.txt · `src/seo.js` — Schema.org
- `src/services/telegram.js` — bot (statuslar, 30 daq eslatma, kunlik hisobot) · `sheets.js`
- `src/routes/admin.js` — admin-panel · `src/locales/{uz,ru}.json` — matnlar
- `views/` — EJS · `public/css/site.css`, `public/js/site.js` · `public/img/orn/` — milliy naqsh SVG
- `scripts/export-static.mjs` — preview uchun statik nusxa · `ishga-tushirish.bat` — Windows

## Keyingi qadamlar
1. D diskda ishga tushirish: Claude desktop → Settings → Claude Code → Remote Control'da papka qo'shish
   (yoki foydalanuvchi o'zi `ishga-tushirish.bat`).
2. Figma / frontend-design plaginlari ulansa — dizayn sharhi.
3. Buyurtmachidan haqiqiy ma'lumotlar (kontakt, narx, sertifikat, foto).
4. Production: domen, Node.js hosting, `.env`, PostgreSQL/SQLite, admin'da rasm yuklash.
5. Milliy naqshlar bo'yicha foydalanuvchi fikri.

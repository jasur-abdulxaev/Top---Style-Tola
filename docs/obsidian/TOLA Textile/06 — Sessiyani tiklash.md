# Sessiyani tiklash — TOLA Textile

Yangi sessiyada avval shuni o'qing, keyin oxirgi `Kunlik/` eslatma va repodagi `docs/HOLAT.md`.

## Holat (2026-12-20)
- TZ'ning 4 bosqichi kodda tayyor; testlar 12/12, brauzer E2E o'tgan.
- 2 til (uz/ru), kunduzgi/tungi rejim, animatsiyalar, milliy naqshlar — `main` da.
- 8 ta kategoriya SEO-sahifasi (uz/ru) qo'shildi, testlar 13/13.
- Preview yangilangan. Lokal nusxa: `D:\Development\Top-Style-Tola`, Docker'da ishlaydi (konteyner `tola-textile`, port 3000).
- Navbar: oldingi (oddiy) ko'rinish — A/B/C variantlar foydalanuvchiga yoqmadi (kod git tarixida: 0f5c136 va undan oldin).
- Ish tartibi: foydalanuvchi ruxsat so'ramaslikni so'radi — o'zgarish → test → push → lokal nusxani yangilash → `docker compose up -d --build`.

## Kod xaritasi
- `src/routes/site.js` — sahifalar, sitemap, robots, llms.txt · `src/seo.js` — Schema.org
- `src/services/telegram.js` — bot (statuslar, 30 daq eslatma, kunlik hisobot) · `sheets.js`
- `src/routes/admin.js` — admin-panel · `src/locales/{uz,ru}.json` — matnlar
- `views/` — EJS · `public/css/site.css`, `public/js/site.js` · `public/img/orn/` — milliy naqsh SVG
- `scripts/export-static.mjs` — preview uchun statik nusxa · `ishga-tushirish.bat` — Windows · `Dockerfile`, `docker-compose.yml`

## Keyingi qadamlar
0. **Davom etish (2026-12-20 kechki holat):** audit tuzatishlari `main` da (testlar 17/17). Qolgan:
   onlayn koʻrinish (artifact) eksport + yangilash; D diskdagi nusxa: fetch → id + diff koʻrsatish → `git merge --ff-only <sha>`,
   soʻng `docker compose exec site rm /data/products.json` (yangi seed matnlari uchun) va `docker compose up -d --build`; Notion.
1. Lokal nusxani yangilash: commit id bo'yicha `git merge --ff-only <sha>`, keyin `docker compose up -d --build`.
2. Figma / frontend-design plaginlari ulansa — dizayn sharhi.
3. Buyurtmachidan haqiqiy ma'lumotlar (kontakt, narx, sertifikat, foto).
4. Production: domen, Node.js hosting, `.env`, PostgreSQL/SQLite, admin'da rasm yuklash.
5. Milliy naqshlar bo'yicha foydalanuvchi fikri.

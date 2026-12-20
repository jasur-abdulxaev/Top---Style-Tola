# Sessiyani tiklash — TOLA Textile

Yangi sessiyada avval shuni o'qing, keyin oxirgi `Kunlik/` eslatma va repodagi `docs/HOLAT.md`.

## Holat (2026-12-20, kun oxiri)
- TZ'ning 4 bosqichi kodda tayyor; 3 til (uz/ru/en), kunduzgi/tungi rejim, GSAP/Lenis animatsiyalar, milliy naqshlar.
- Oxirgi commit `c8141a0` (main). Lokal nusxa `D:\Development\Top-Style-Tola` shu commitda, Docker `tola-textile`, port 3000.
- Testlar 20/20; E2E, CSP, axe, 72 sahifa audit — toza. Lighthouse mobil: 98 / 92 / 100, a11y/SEO 100.
- Ish tartibi: ruxsat soʻramasdan — oʻzgarish → test → push → lokal `git merge --ff-only <sha>` → `docker compose up -d --build`
  (seed oʻzgarsa: `docker compose exec -T site sh -c 'rm -f /data/products.json'` + `docker compose restart site`).

## Kod xaritasi
- `src/routes/site.js` — sahifalar, sitemap, robots, llms.txt · `src/seo.js` — Schema.org
- `src/services/telegram.js` — bot (statuslar, 30 daq eslatma, kunlik hisobot) · `sheets.js`
- `src/routes/admin.js` — admin-panel · `src/locales/{uz,ru,en}.json` — matnlar
- `views/` — EJS · `public/css/site.css`, `public/js/site.js` (katalog: joyida kategoriya almashinuvi), `public/js/motion.js` (GSAP/Lenis) · `public/img/orn/` — milliy naqsh SVG
- `scripts/export-static.mjs` — preview uchun statik nusxa · `ishga-tushirish.bat` — Windows · `Dockerfile`, `docker-compose.yml`

## Keyingi qadamlar
1. **Foydalanuvchi haqiqiy maʼlumot beradi** (kompaniya nomi, manzil, telefon, email, Telegram/Instagram, narxlar,
   sertifikatlar, iloji boʻlsa oʻz fotolari) — namunaviy maʼlumotlarni almashtirish, `src/site.js` dagi `geo` koordinatalari ham.
2. Google Maps xaritasini foydalanuvchi kompyuterida koʻrish (bu muhitdan google.com yopiq).
3. Artifact (statik nusxa) yangilanmagan boʻlsa — `npm run export` → dist (72 sahifa) → artifact.
4. Production: domen, hosting, `.env`, admin'da rasm yuklash; maxfiylik matnini yurist koʻrishi.
5. Ixtiyoriy: `fonts.css` ni inline qilish (render-blocking ~150 ms), `img/orn/*.svg` ga versiya.

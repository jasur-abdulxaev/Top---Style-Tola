# Sessiyani tiklash — TOLA Textile

Yangi sessiyada avval shuni o'qing, keyin oxirgi `Kunlik/` eslatma va repodagi `docs/HOLAT.md`.

## Holat (2026-12-21)
- TZ'ning 4 bosqichi kodda tayyor; 3 til (uz/ru/en), kunduzgi/tungi rejim, GSAP/Lenis animatsiyalar, milliy naqshlar.
- **Repo ochiq (public)** — foydalanuvchi soʻrovi bilan; tarix sirlar uchun tekshirilgan (faqat namunalar). Secret scanning,
  push protection, Dependabot alerts yoqilgan. Production namunaviy/qisqa parol va secret'ni qabul qilmaydi.
- CI: GitHub Actions (`.github/workflows/ci.yml`) — Node 22/24 testlar, statik eksport, Docker build. Dependabot haftalik.
- Lokal nusxa `D:\Development\Top-Style-Tola` = origin/main, Docker `tola-textile`, port 3000.
- Express 5.3, EJS 7, Node 26 (Docker). Testlar 24/24; E2E, CSP, axe, 72 sahifa audit — toza. Lighthouse mobil: 98 / 92 / 100, a11y/SEO 100.
- Demo: https://top-style-tola.vercel.app (Vercel, statik eksport, noindex; main push → avtomatik deploy).
- Artifact 72 sahifali eksport bilan yangilangan (2026-12-21).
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
3. Dependabot major PR'lari bajarildi (Express 5, EJS 7, Node 26). Yangi PR'lar — changelog, testlar, keyin merge.
   kodni moslashtirish, testlar + E2E, keyin merge. Artifact — kod oʻzgarganda `npm run export` → dist → artifact.
4. Production: domen, hosting, `.env`, admin'da rasm yuklash; maxfiylik matnini yurist koʻrishi.
5. Ixtiyoriy: `fonts.css` ni inline qilish (render-blocking ~150 ms), `img/orn/*.svg` ga versiya.

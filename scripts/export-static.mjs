// Статическая копия сайта в dist/ (для показа без сервера: хостинг-превью, демонстрация клиенту).
// Формы в статике заявки не отправляют — для этого нужен запущенный сервер.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { catalogMeta } from '../src/i18n.js';
import { db, initStore } from '../src/store.js';

const out = path.join(config.root, 'dist');
await initStore();
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}`;

const routes = [];
for (const l of config.languages) {
  routes.push([`/${l}`, l === config.defaultLang ? 'index.html' : `${l}.html`], [`/${l}/catalog`, `${l}-catalog.html`]);
  for (const k of Object.keys(catalogMeta.categories)) routes.push([`/${l}/catalog/${k}`, `${l}-catalog-${k}.html`]);
  for (const p of db.products.all().filter((x) => x.active)) routes.push([`/${l}/product/${p.slug}`, `${l}-product-${p.slug}.html`]);
  routes.push([`/${l}/privacy`, `${l}-privacy.html`]);
}

await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
for (const [route, file] of routes) {
  const res = await fetch(base + route, { headers: { 'x-static-export': '1' } });
  if (!res.ok) throw new Error(`${route}: HTTP ${res.status}`);
  await fs.writeFile(path.join(out, file), await res.text());
}
await fs.cp(path.join(config.root, 'public'), out, { recursive: true });

// 404.html: хостинги (Vercel, Netlify, GitHub Pages) отдают его на любой несуществующий адрес.
// Ссылки в экспорте относительные, а 404 открывается на любой глубине — поэтому <base href="/">.
const nf = await fetch(`${base}/uz/__export-404`, { headers: { 'x-static-export': '1' } });
if (nf.status !== 404) throw new Error(`404-страница: HTTP ${nf.status}`);
await fs.writeFile(path.join(out, '404.html'), (await nf.text()).replace('<head>', '<head>\n<base href="/">'));

// Описание для поиска в превью (claude.ai): только для стартовой страницы
const idx = path.join(out, 'index.html');
const meta = '<meta name="claude:search" content="Демо-сайт текстильной компании из Узбекистана: оптовый каталог постельного белья, полотенец, тканей и трикотажа с фильтрами по ткани, составу, плотности, размеру и цвету. Три языка (узбекский, русский, английский), светлая и тёмная тема, форма оптовой заявки, блок вопросов и ответов. Премиальный редакционный стиль: Cormorant Garamond и Manrope, тёмно-синий, шёлковое золото, слоновая кость и бордо, крупные фото хлопка, кинематографичные анимации при прокрутке (GSAP); корпоративный B2B-сайт производителя.">';
await fs.writeFile(idx, (await fs.readFile(idx, 'utf8')).replace('</title>', `</title>\n${meta}`));
server.close();
console.log(`dist/: ${routes.length} страниц`);

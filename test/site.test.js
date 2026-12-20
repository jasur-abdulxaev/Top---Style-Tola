import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

process.env.DATA_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'tola-test-'));
process.env.ADMIN_PASSWORD = 'test-pass';
process.env.TELEGRAM_BOT_TOKEN = '';
process.env.GOOGLE_SHEETS_WEBHOOK_URL = '';

const { createApp } = await import('../src/app.js');
const { initStore, db } = await import('../src/store.js');

let server; let base;
before(async () => {
  await initStore();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const get = (p, opts) => fetch(base + p, { redirect: 'manual', ...opts });

test('главная на двух языках (uz, ru) с hreflang и Schema.org', async () => {
  for (const l of ['uz', 'ru']) {
    const res = await get(`/${l}`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, new RegExp(`<html lang="${l}">`));
    assert.match(html, /hreflang="uz"/);
    assert.match(html, /"@type":"FAQPage"/);
  }
});

test('корень редиректит на язык браузера, иначе на узбекский', async () => {
  const ru = await get('/', { headers: { 'accept-language': 'ru-RU,ru;q=0.9' } });
  assert.equal(ru.status, 302);
  assert.equal(ru.headers.get('location'), '/ru');
  const other = await get('/', { headers: { 'accept-language': 'en-US' } });
  assert.equal(other.headers.get('location'), '/uz');
});

test('английской версии нет', async () => {
  assert.equal((await get('/en')).status, 404);
  const html = await (await get('/uz')).text();
  assert.doesNotMatch(html, /hreflang="en"/);
  assert.match(html, /hreflang="x-default" href="[^"]*\/uz"/);
});

test('каталог и карточка товара', async () => {
  const cat = await (await get('/ru/catalog')).text();
  assert.equal((cat.match(/class="card"/g) || []).length, db.products.all().filter((p) => p.active).length);
  const p = db.products.all()[0];
  const res = await get(`/uz/product/${p.slug}`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /"@type":"Product"/);
  assert.ok(html.includes(p.name.uz.replace(/'/g, '&#39;')));
});

test('страницы категорий: свой title/h1/текст, только товары категории, 301 со старых ссылок', async () => {
  const { catalogMeta } = await import('../src/i18n.js');
  for (const l of ['uz', 'ru']) {
    for (const [k, c] of Object.entries(catalogMeta.categories)) {
      const res = await get(`/${l}/catalog/${k}`);
      assert.equal(res.status, 200, `${l}/${k}`);
      const html = await res.text();
      assert.ok(html.includes(`<title>${c.seo[l].title.replace(/'/g, '&#39;')}</title>`), `title ${l}/${k}`);
      assert.match(html, new RegExp(`<link rel="canonical" href="[^"]+/${l}/catalog/${k}">`));
      assert.match(html, /"@type":"ItemList"/);
      const cards = [...html.matchAll(/data-category="([a-z]+)"/g)].map((m) => m[1]);
      assert.ok(cards.length > 0 && cards.every((x) => x === k), `only ${k}`);
    }
  }
  const old = await get('/uz/catalog?category=towels');
  assert.equal(old.status, 301);
  assert.equal(old.headers.get('location'), '/uz/catalog/towels');
  assert.equal((await get('/uz/catalog/unknown')).status, 404);
  const sitemap = await (await get('/sitemap.xml')).text();
  assert.match(sitemap, /\/ru\/catalog\/bedding</);
});

test('404 для неизвестного товара и языка', async () => {
  assert.equal((await get('/ru/product/nope')).status, 404);
  assert.equal((await get('/de')).status, 404);
});

test('sitemap, robots, llms.txt', async () => {
  const sm = await (await get('/sitemap.xml')).text();
  assert.match(sm, /<urlset/);
  assert.match(sm, /hreflang="x-default"/);
  const robots = await (await get('/robots.txt')).text();
  assert.match(robots, /User-agent: GPTBot/);
  assert.match(robots, /Disallow: \/admin/);
  const llms = await (await get('/llms.txt')).text();
  assert.match(llms, /^# TOLA Textile/);
});

test('заявка: валидация и сохранение', async () => {
  const post = (body) => get('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await post({ name: 'A', phone: '1' })).status, 400);
  const res = await post({ name: 'Иван', phone: '+998 90 123-45-67', product: 'Сатин', lang: 'ru' });
  assert.equal(res.status, 201);
  const lead = db.leads.all().at(-1);
  assert.equal(lead.status, 'new');
  assert.equal(lead.name, 'Иван');
});

test('animatsiya qatlami: lokal GSAP/Lenis, motion.js, litsenziyalar', async () => {
  const html = await (await get('/uz')).text();
  for (const f of ['/vendor/gsap.min.js', '/vendor/ScrollTrigger.min.js', '/vendor/lenis.min.js', '/js/motion.js']) {
    assert.match(html, new RegExp(f.replace(/[./]/g, (c) => `\\${c}`) + '\\?v='));
    assert.equal((await get(f)).status, 200);
  }
  assert.doesNotMatch(html, /cdn\.|unpkg|jsdelivr/);
  assert.equal((await get('/vendor/LICENSES.md')).status, 200);
});

test('hamkorlik: kontaktlar, xarita, segmentli soʻrov', async () => {
  for (const lang of ['uz', 'ru']) {
    const res = await get(`/${lang}`);
    const html = await res.text();
    assert.match(html, /instagram\.com\/tola_textile_demo/);
    assert.match(html, /mailto:/);
    assert.match(html, /data-map-load/);
    assert.match(html, /name="segment" value="horeca"/);
    assert.match(html, /name="type" value="partner"/);
    assert.match(res.headers.get('content-security-policy'), /frame-src https:\/\/www\.google\.com/);
  }
  const post = (body) => get('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await post({ type: 'partner', segment: 'horeca', name: 'Dilnoza', phone: '+998901234567', lang: 'uz' })).status, 201);
  let lead = db.leads.all().at(-1);
  assert.equal(lead.type, 'partner');
  assert.equal(lead.segment, 'horeca');
  assert.equal((await post({ type: 'hack', segment: '<b>', name: 'Ali', phone: '+998901234568' })).status, 201);
  lead = db.leads.all().at(-1);
  assert.equal(lead.type, 'request');
  assert.equal(lead.segment, '');
});

test('админка: без входа редирект, с паролем — доступ, смена статуса', async () => {
  assert.equal((await get('/admin')).status, 302);
  const bad = await get('/admin/login', { method: 'POST', body: new URLSearchParams({ password: 'x' }) });
  assert.equal(bad.status, 401);
  const login = await get('/admin/login', { method: 'POST', body: new URLSearchParams({ password: 'test-pass' }) });
  assert.equal(login.status, 302);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const page = await get('/admin', { headers: { cookie } });
  assert.equal(page.status, 200);
  const lead = db.leads.all().at(-1);
  await get(`/admin/leads/${lead.id}/status`, { method: 'POST', headers: { cookie }, body: new URLSearchParams({ status: 'in_work' }) });
  assert.equal(db.leads.byId(lead.id).status, 'in_work');
  const csrf = await get(`/admin/leads/${lead.id}/status`, { method: 'POST', headers: { cookie, origin: 'https://evil.example' }, body: new URLSearchParams({ status: 'closed' }) });
  assert.equal(csrf.status, 403);
});

test('тексты: склонение единиц (ru), подписи размеров, узбекская орфография', async () => {
  const { plural } = await import('../src/i18n.js');
  const f = ['комплект', 'комплекта', 'комплектов'];
  assert.deepEqual([1, 2, 5, 11, 21, 22, 50, 101, 112].map((n) => plural(n, f)),
    ['комплект', 'комплекта', 'комплектов', 'комплектов', 'комплект', 'комплекта', 'комплектов', 'комплект', 'комплектов']);

  const ru = await (await get('/ru/catalog/bedding')).text();
  assert.match(ru, /Мин\. заказ: 50 комплектов/);
  assert.doesNotMatch(ru, /\d комплект</);
  assert.match(ru, /1,5-спальный/);

  const uz = await (await get('/uz/product/satin-premium-bedding-set')).text();
  assert.match(uz, /toʻplami/);
  assert.match(uz, /1,5 kishilik/);
  assert.doesNotMatch(uz.replace(/<script[\s\S]*?<\/script>/g, ''), /[oOgG]'[a-z]/, 'в узбекском тексте — ʻ, а не апостроф');
});

test('скорость: сжатие, адаптивные фото, версии статики, локальные шрифты', async () => {
  const res = await get('/uz', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(res.headers.get('content-encoding'), 'gzip');
  const html = await (await get('/uz/catalog')).text();
  assert.match(html, /srcset="\/img\/w\/[\w-]+-480\.webp 480w/);
  assert.match(html, /href="\/css\/site\.css\?v=[0-9a-f]{8}"/);
  assert.doesNotMatch(html, /fonts\.googleapis\.com/);
  assert.equal((await get('/fonts/manrope-latin-498cf8.woff2')).status, 200);
});

test('безопасность: CSP с nonce, CSV без формул, X-Forwarded-For не обходит лимит', async () => {
  const res = await get('/ru');
  const csp = res.headers.get('content-security-policy');
  const nonce = csp.match(/'nonce-([^']+)'/)[1];
  assert.match(csp, /object-src 'none'/);
  assert.match(await res.text(), new RegExp(`<script nonce="${nonce.replace(/[+/=]/g, '\\$&')}">`));

  const login = await get('/admin/login', { method: 'POST', body: new URLSearchParams({ password: 'test-pass' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const post = (body, ip) => get('/api/leads', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body),
  });
  await post({ name: '=HYPERLINK("http://evil")', phone: '+998901112233' }, '10.0.0.1');
  const csv = await (await get('/admin/leads.csv', { headers: { cookie } })).text();
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/evil""\)"/);

  let limited = false;
  for (let i = 0; i < 12 && !limited; i += 1) {
    limited = (await post({ name: 'Bot', phone: '+998901112233' }, `10.0.1.${i}`)).status === 429;
  }
  assert.ok(limited, 'подмена X-Forwarded-For не должна сбрасывать лимит');
});

test('политика конфиденциальности на двух языках, ссылка у формы, в sitemap', async () => {
  for (const [l, title] of [['uz', 'Maxfiylik siyosati'], ['ru', 'Политика конфиденциальности']]) {
    const res = await get(`/${l}/privacy`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), new RegExp(`<h1>${title}</h1>`));
    assert.match(await (await get(`/${l}`)).text(), new RegExp(`href="/${l}/privacy">${title}</a>`));
  }
  const sm = await (await get('/sitemap.xml')).text();
  assert.match(sm, /\/uz\/privacy<\/loc>/);
  assert.match(await (await get('/uz')).text(), /og-tola\.jpg/);
});

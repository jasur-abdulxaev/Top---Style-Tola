import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from '../config.js';
import { catalogMeta, formatPrice, translator } from '../i18n.js';
import { checkPassword, clearSession, isAuthed, requireAdmin, setSession } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { LEAD_TYPES, SEGMENTS } from '../services/lead-meta.js';
import { setLeadStatus, STATUS_LABELS, STATUSES } from '../services/leads.js';
import { telegram } from '../services/telegram.js';
import { db } from '../store.js';

export const admin = express.Router();
admin.use(express.urlencoded({ extended: false, limit: '64kb' }));
// Express 5: без тела запроса req.body === undefined — формы ниже читают поля напрямую
admin.use((req, res, next) => { req.body ??= {}; next(); });

// Защита от CSRF: POST принимаем только с того же origin (+ cookie SameSite=Strict)
admin.use((req, res, next) => {
  if (req.method !== 'POST') return next();
  const origin = req.get('origin');
  if (origin && new URL(origin).host !== req.get('host')) return res.status(403).send('Forbidden');
  return next();
});

const t = translator('ru');
const view = (res, name, extra) => res.render(`admin/${name}`, {
  t, catalogMeta, STATUSES, STATUS_LABELS, SEGMENTS, fmt: (n) => formatPrice(n, 'ru'),
  integrations: { telegram: telegram.enabled, telegramToken: Boolean(config.telegram.token), sheets: Boolean(config.sheetsWebhookUrl) },
  ...extra,
});

admin.get('/login', (req, res) => (isAuthed(req) ? res.redirect('/admin') : view(res, 'login', { error: null })));
admin.post('/login', rateLimit({ windowMs: 15 * 60_000, max: 20 }), (req, res) => {
  if (!checkPassword(req.body.password || '')) {
    res.status(401);
    return view(res, 'login', { error: 'Неверный пароль' });
  }
  setSession(res);
  return res.redirect('/admin');
});
admin.post('/logout', (req, res) => { clearSession(res); res.redirect('/admin/login'); });

admin.use(requireAdmin);

admin.get('/', (req, res) => {
  const status = STATUSES.includes(String(req.query.status)) ? req.query.status : '';
  const q = String(req.query.q || '').trim().toLowerCase();
  const all = db.leads.all();
  const leads = all
    .filter((l) => !status || l.status === status)
    .filter((l) => !q || [l.name, l.phone, l.company, l.product].join(' ').toLowerCase().includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((l) => l.status === s).length]));
  view(res, 'leads', { leads, status, q, counts, total: all.length, section: 'leads' });
});

admin.post('/leads/:id/status', async (req, res) => {
  await setLeadStatus(req.params.id, req.body.status, 'admin');
  res.redirect(req.get('referer')?.includes('/admin') ? req.get('referer') : '/admin');
});

admin.get('/leads.csv', (req, res) => {
  const cols = ['number', 'createdAt', 'status', 'type', 'segment', 'name', 'phone', 'company', 'product', 'quantity', 'message', 'lang', 'page'];
  // Значения, начинающиеся с = + - @, Excel выполняет как формулу — экранируем апострофом
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.join(';'), ...db.leads.all().map((l) => cols.map((c) => cell(c === 'status' ? STATUS_LABELS[l.status] : c === 'type' ? LEAD_TYPES[l.type] : c === 'segment' ? SEGMENTS[l.segment] : l[c])).join(';'))].join('\r\n');
  res.attachment('leads.csv').type('text/csv; charset=utf-8').send(`\ufeff${csv}`);
});

admin.get('/products', (req, res) => {
  view(res, 'products', { products: db.products.all(), section: 'products' });
});

const imageLibrary = () => fs.readdirSync(path.join(config.root, 'public', 'img')).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80);

admin.get('/products/new', (req, res) => view(res, 'product-form', { p: null, images: imageLibrary(), section: 'products', error: null }));
admin.get('/products/:id', (req, res, next) => {
  const p = db.products.byId(req.params.id);
  if (!p) return next();
  return view(res, 'product-form', { p, images: imageLibrary(), section: 'products', error: null });
});

function productFromForm(b) {
  const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);
  const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const num = (v) => (v === '' || v == null ? null : Math.max(0, Number(v)));
  const name = { uz: b.name_uz?.trim(), ru: b.name_ru?.trim(), en: b.name_en?.trim() };
  return {
    slug: slugify(b.slug || (name.uz || '').replace(/[ʻʼ'‘’`]/g, '')),
    category: catalogMeta.categories[b.category] ? b.category : 'bedding',
    name,
    desc: { uz: b.desc_uz?.trim(), ru: b.desc_ru?.trim(), en: b.desc_en?.trim() },
    fabric: catalogMeta.fabrics[b.fabric] ? b.fabric : 'satin',
    composition: catalogMeta.compositions[b.composition] ? b.composition : 'cotton100',
    density: num(b.density), width: num(b.width),
    sizes: list(b.sizes),
    colors: arr(b.colors).filter((c) => catalogMeta.colors[c]),
    images: arr(b.images).filter((i) => imageLibrary().includes(i)),
    unit: catalogMeta.units[b.unit] ? b.unit : 'pcs',
    minOrder: num(b.minOrder) ?? 1, priceFrom: num(b.priceFrom) ?? 0,
    featured: b.featured === 'on', active: b.active === 'on',
    updatedAt: new Date().toISOString(),
  };
}

admin.post('/products/save', async (req, res) => {
  const data = productFromForm(req.body);
  const id = req.body.id;
  const fail = (error) => {
    res.status(400);
    return view(res, 'product-form', { p: { ...data, id }, images: imageLibrary(), section: 'products', error });
  };
  if (!data.name.uz || !data.name.ru || !data.name.en || !data.slug) return fail('Укажите название на узбекском, русском и английском и адрес страницы');
  if (!data.images.length) return fail('Выберите хотя бы одно фото');
  if (db.products.all().some((p) => p.slug === data.slug && p.id !== id)) return fail('Такой адрес страницы уже занят');
  if (id && db.products.byId(id)) await db.products.update(id, data);
  else await db.products.insert({ id: `p${Date.now().toString(36)}`, ...data });
  return res.redirect('/admin/products');
});

admin.post('/products/:id/delete', async (req, res) => {
  await db.products.remove(req.params.id);
  res.redirect('/admin/products');
});

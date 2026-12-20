import crypto from 'node:crypto';
import { config } from '../config.js';
import { db } from '../store.js';
import { appendLeadToSheet } from './sheets.js';
import { telegram } from './telegram.js';
import { LEAD_TYPES, SEGMENTS } from './lead-meta.js';

export { LEAD_TYPES, SEGMENTS };

export const STATUSES = ['new', 'accepted', 'in_work', 'closed'];
export const STATUS_LABELS = { new: 'Новая', accepted: 'Принято', in_work: 'В работе', closed: 'Закрыто' };

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Валидация входящей заявки. Возвращает { data } или { error }. */
export function validateLead(body = {}) {
  const data = {
    type: Object.hasOwn(LEAD_TYPES, body.type) ? body.type : 'request',
    segment: Object.hasOwn(SEGMENTS, body.segment) ? body.segment : '',
    name: clean(body.name, 80),
    phone: clean(body.phone, 32),
    company: clean(body.company, 120),
    product: clean(body.product, 160),
    quantity: clean(body.quantity, 80),
    message: clean(body.message, 1000),
    lang: config.languages.includes(body.lang) ? body.lang : config.defaultLang,
    page: clean(body.page, 200),
  };
  const digits = data.phone.replace(/\D/g, '');
  if (data.name.length < 2) return { error: 'name' };
  if (digits.length < 7 || digits.length > 15) return { error: 'phone' };
  return { data };
}

export async function createLead(data) {
  const now = new Date().toISOString();
  const lead = await db.leads.insert({
    id: crypto.randomUUID(),
    number: db.leads.all().length + 1,
    createdAt: now,
    ...data,
    status: 'new',
    history: [{ status: 'new', at: now, by: 'site' }],
    tg: null,
    remindedAt: null,
  });

  // Интеграции не должны ломать приём заявки: ошибки логируем, заявка уже сохранена.
  await Promise.allSettled([
    telegram.notifyNewLead(lead).catch((e) => console.error('[telegram] notify failed:', e.message)),
    appendLeadToSheet(lead).catch((e) => console.error('[sheets] append failed:', e.message)),
  ]);
  return lead;
}

export async function setLeadStatus(id, status, by) {
  if (!STATUSES.includes(status)) return null;
  const lead = await db.leads.update(id, (l) => ({
    status,
    history: [...(l.history || []), { status, at: new Date().toISOString(), by }],
  }));
  if (lead && by !== 'telegram') {
    await telegram.syncLeadMessage(lead).catch((e) => console.error('[telegram] sync failed:', e.message));
  }
  return lead;
}

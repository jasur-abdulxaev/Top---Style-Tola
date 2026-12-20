import { config } from '../config.js';

/** Отправка заявки в Google-таблицу через веб-приложение Apps Script (см. README). */
export async function appendLeadToSheet(lead) {
  if (!config.sheetsWebhookUrl) return;
  const res = await fetch(config.sheetsWebhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: lead.id, createdAt: lead.createdAt, status: lead.status, type: lead.type, segment: lead.segment || '',
      name: lead.name, phone: lead.phone, company: lead.company, product: lead.product,
      quantity: lead.quantity, message: lead.message, lang: lead.lang, page: lead.page,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Sheets webhook HTTP ${res.status}`);
}

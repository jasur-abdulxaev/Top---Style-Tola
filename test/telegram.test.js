import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

process.env.DATA_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'tola-tg-'));
process.env.TELEGRAM_BOT_TOKEN = 'TEST:TOKEN';
process.env.TELEGRAM_CHAT_ID = '-100500';
process.env.REMINDER_MINUTES = '30';

// Подмена Telegram Bot API
const calls = [];
globalThis.fetch = async (url, init) => {
  const method = String(url).split('/').pop();
  const body = JSON.parse(init.body);
  calls.push({ method, body });
  const result = method === 'sendMessage' ? { message_id: 77, chat: { id: -100500 } } : true;
  return new Response(JSON.stringify({ ok: true, result }), { headers: { 'content-type': 'application/json' } });
};

const { initStore, db } = await import('../src/store.js');
const { createLead } = await import('../src/services/leads.js');
const { telegram } = await import('../src/services/telegram.js');
await initStore();

test('новая заявка уходит в Telegram с кнопками статусов', async () => {
  const lead = await createLead({ type: 'request', name: 'Тест <b>', phone: '+998901234567', company: '', product: 'Сатин', quantity: '100', message: '', lang: 'ru', page: '/ru' });
  const msg = calls.find((c) => c.method === 'sendMessage');
  assert.equal(msg.body.chat_id, '-100500');
  assert.match(msg.body.text, /Заявка №1/);
  assert.match(msg.body.text, /Тест &lt;b&gt;/); // HTML экранирован
  assert.equal(msg.body.reply_markup.inline_keyboard[0].length, 3);
  assert.deepEqual(db.leads.byId(lead.id).tg, { chatId: -100500, messageId: 77 });
});

test('кнопка «В работе» меняет статус и обновляет сообщение', async () => {
  const lead = db.leads.all()[0];
  calls.length = 0;
  await telegram.handleUpdate({ callback_query: { id: 'q1', data: `st:${lead.id}:in_work`, from: { first_name: 'Менеджер', username: 'mgr' } } });
  assert.equal(db.leads.byId(lead.id).status, 'in_work');
  assert.match(db.leads.byId(lead.id).history.at(-1).by, /telegram: Менеджер @mgr/);
  assert.ok(calls.some((c) => c.method === 'editMessageText' && /В работе/.test(c.body.text)));
  assert.ok(calls.some((c) => c.method === 'answerCallbackQuery'));
});

test('напоминание о заявке без ответа — один раз', async () => {
  const old = await createLead({ type: 'request', name: 'Старая', phone: '+998901112233', company: '', product: '', quantity: '', message: '', lang: 'uz', page: '/uz' });
  await db.leads.update(old.id, { createdAt: new Date(Date.now() - 31 * 60_000).toISOString() });
  calls.length = 0;
  await telegram.tick();
  await telegram.tick();
  const reminders = calls.filter((c) => c.method === 'sendMessage' && /без ответа/.test(c.body.text));
  assert.equal(reminders.length, 1);
});

test('/start отвечает ID чата', async () => {
  calls.length = 0;
  await telegram.handleUpdate({ message: { text: '/start', chat: { id: 12345 } } });
  assert.match(calls[0].body.text, /12345/);
});

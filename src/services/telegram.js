import { config } from '../config.js';
import { db } from '../store.js';
import { LEAD_TYPES, SEGMENTS } from './lead-meta.js';

/**
 * Telegram-бот для заявок (без внешних библиотек, Bot API через fetch).
 * - новая заявка → сообщение менеджеру/в группу с кнопками статусов;
 * - кнопки «Принято / В работе / Закрыто» меняют статус заявки на сайте;
 * - напоминание о заявке без ответа через REMINDER_MINUTES;
 * - ежедневный отчёт в DAILY_REPORT_HOUR по Ташкенту;
 * - /start, /id — бот отвечает ID чата (для настройки TELEGRAM_CHAT_ID), /report — отчёт сейчас.
 * Локально работает через long polling — публичный адрес не нужен.
 */
const { token, chatId, reminderMinutes, dailyReportHour } = config.telegram;
const STATUS = {
  new: '🆕 Новая',
  accepted: '✅ Принято',
  in_work: '🛠 В работе',
  closed: '✔️ Закрыто',
};

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

async function api(method, payload, timeoutMs = 15_000) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`${method}: ${json.description || res.status}`);
  return json.result;
}

function leadText(lead) {
  const rows = [
    `<b>Заявка №${lead.number}</b> · ${LEAD_TYPES[lead.type] || LEAD_TYPES.request}`,
    `Статус: <b>${STATUS[lead.status]}</b>`,
    '',
    `👤 ${esc(lead.name)}${lead.company ? ` · ${esc(lead.company)}` : ''}`,
    `📞 <a href="tel:${esc(lead.phone.replace(/[^\d+]/g, ''))}">${esc(lead.phone)}</a>`,
    lead.segment ? `🤝 ${SEGMENTS[lead.segment] || esc(lead.segment)}` : null,
    lead.product ? `📦 ${esc(lead.product)}` : null,
    lead.quantity ? `🔢 ${esc(lead.quantity)}` : null,
    lead.message ? `💬 ${esc(lead.message)}` : null,
    '',
    `🌐 ${lead.lang.toUpperCase()} · ${esc(lead.page || '/')}`,
    `🕒 ${new Date(lead.createdAt).toLocaleString('ru-RU', { timeZone: config.timezone })}`,
  ];
  return rows.filter((r) => r !== null).join('\n');
}

const keyboard = (lead) => ({
  inline_keyboard: [[
    { text: lead.status === 'accepted' ? '• Принято' : 'Принято', callback_data: `st:${lead.id}:accepted` },
    { text: lead.status === 'in_work' ? '• В работе' : 'В работе', callback_data: `st:${lead.id}:in_work` },
    { text: lead.status === 'closed' ? '• Закрыто' : 'Закрыто', callback_data: `st:${lead.id}:closed` },
  ]],
});

const tashkentNow = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
};
const tashkentDate = (iso) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone }).format(new Date(iso));

function dailyReportText() {
  const { date } = tashkentNow();
  const today = db.leads.all().filter((l) => tashkentDate(l.createdAt) === date);
  const by = (s) => today.filter((l) => l.status === s).length;
  const open = db.leads.all().filter((l) => l.status === 'new').length;
  return [
    `<b>📊 Отчёт за ${date}</b>`,
    `Пришло заявок: <b>${today.length}</b>`,
    `Обработано (принято/в работе/закрыто): <b>${today.length - by('new')}</b>`,
    `  ✅ ${by('accepted')} · 🛠 ${by('in_work')} · ✔️ ${by('closed')}`,
    `Без ответа всего: <b>${open}</b>`,
  ].join('\n');
}

class TelegramService {
  enabled = Boolean(token && chatId);
  offset = 0;
  running = false;
  lastReportDate = null;

  async notifyNewLead(lead) {
    if (!this.enabled) return;
    const msg = await api('sendMessage', {
      chat_id: chatId, text: leadText(lead), parse_mode: 'HTML', reply_markup: keyboard(lead),
      link_preview_options: { is_disabled: true },
    });
    await db.leads.update(lead.id, { tg: { chatId: msg.chat.id, messageId: msg.message_id } });
  }

  /** Обновить сообщение в Telegram, если статус изменили в админ-панели */
  async syncLeadMessage(lead) {
    if (!this.enabled || !lead.tg) return;
    await api('editMessageText', {
      chat_id: lead.tg.chatId, message_id: lead.tg.messageId, text: leadText(lead), parse_mode: 'HTML',
      reply_markup: keyboard(lead), link_preview_options: { is_disabled: true },
    }).catch((e) => { if (!/not modified/.test(e.message)) throw e; });
  }

  async handleUpdate(u) {
    if (u.callback_query) {
      const q = u.callback_query;
      const [, id, status] = (q.data || '').split(':');
      const { setLeadStatus } = await import('./leads.js');
      const who = [q.from.first_name, q.from.username && `@${q.from.username}`].filter(Boolean).join(' ');
      const lead = await setLeadStatus(id, status, 'telegram');
      if (lead) {
        lead.history.at(-1).by = `telegram: ${who}`;
        await db.leads.save();
        await this.syncLeadMessage(lead);
      }
      await api('answerCallbackQuery', { callback_query_id: q.id, text: lead ? STATUS[status] : 'Заявка не найдена' });
      return;
    }
    const m = u.message;
    if (!m?.text) return;
    if (/^\/(start|id)\b/.test(m.text)) {
      await api('sendMessage', {
        chat_id: m.chat.id, parse_mode: 'HTML',
        text: `ID этого чата: <code>${m.chat.id}</code>\nУкажите его в .env как TELEGRAM_CHAT_ID и перезапустите сайт.`,
      });
    } else if (/^\/report\b/.test(m.text) && String(m.chat.id) === String(chatId)) {
      await api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: dailyReportText() });
    }
  }

  async poll() {
    while (this.running) {
      try {
        const updates = await api('getUpdates', { offset: this.offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 35_000);
        for (const u of updates) {
          this.offset = u.update_id + 1;
          await this.handleUpdate(u).catch((e) => console.error('[telegram] update failed:', e.message));
        }
      } catch (e) {
        if (this.running) {
          console.error('[telegram] polling error:', e.message);
          await new Promise((r) => setTimeout(r, 5000));
        }
      }
    }
  }

  async tick() {
    // Напоминания о заявках без ответа
    const limit = Date.now() - reminderMinutes * 60_000;
    for (const lead of db.leads.all()) {
      if (lead.status !== 'new' || lead.remindedAt || Date.parse(lead.createdAt) > limit) continue;
      await api('sendMessage', {
        chat_id: chatId, parse_mode: 'HTML',
        text: `⏰ Заявка №${lead.number} (${esc(lead.name)}, ${esc(lead.phone)}) без ответа больше ${reminderMinutes} мин.`,
        reply_parameters: lead.tg ? { message_id: lead.tg.messageId, allow_sending_without_reply: true } : undefined,
      });
      await db.leads.update(lead.id, { remindedAt: new Date().toISOString() });
    }
    // Ежедневный отчёт
    const { date, hour } = tashkentNow();
    if (hour === dailyReportHour && this.lastReportDate !== date) {
      this.lastReportDate = date;
      await api('sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: dailyReportText() });
    }
  }

  start() {
    if (!token) {
      console.log('[telegram] TELEGRAM_BOT_TOKEN не задан — заявки сохраняются только на сайте');
      return;
    }
    this.running = true;
    this.poll();
    if (!chatId) {
      console.log('[telegram] TELEGRAM_CHAT_ID не задан — напишите боту /start, он пришлёт ID чата');
      return;
    }
    this.timer = setInterval(() => this.tick().catch((e) => console.error('[telegram] tick failed:', e.message)), 60_000);
    this.timer.unref();
    console.log('[telegram] бот запущен, заявки уходят в чат', chatId);
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
  }
}

export const telegram = new TelegramService();

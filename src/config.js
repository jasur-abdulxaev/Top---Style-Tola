import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Node 22+: читает .env без внешних зависимостей
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* .env не обязателен */ }

const env = process.env;
const int = (v, d) => (Number.isFinite(Number.parseInt(v, 10)) ? Number.parseInt(v, 10) : d);

export const config = {
  root,
  port: int(env.PORT, 3000),
  // На Vercel адрес берётся из VERCEL_PROJECT_PRODUCTION_URL: нужен для og:image и canonical в превью ссылок
  siteUrl: (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/+$/, ''),
  isProd: env.NODE_ENV === 'production',
  // Число прокси перед приложением (Caddy, Cloudflare). 0 — прямой доступ: X-Forwarded-For не доверяем.
  trustProxy: int(env.TRUST_PROXY, 0),
  adminPassword: env.ADMIN_PASSWORD || 'admin123',
  sessionSecret: env.SESSION_SECRET || 'dev-only-secret-change-me',
  telegram: {
    token: env.TELEGRAM_BOT_TOKEN || '',
    chatId: env.TELEGRAM_CHAT_ID || '',
    reminderMinutes: int(env.REMINDER_MINUTES, 30),
    dailyReportHour: int(env.DAILY_REPORT_HOUR, 19),
  },
  sheetsWebhookUrl: env.GOOGLE_SHEETS_WEBHOOK_URL || '',
  gaId: env.GA_ID || '',
  ymId: env.YM_ID || '',
  dataDir: env.DATA_DIR || path.join(root, 'data'),
  languages: ['uz', 'ru', 'en'],
  defaultLang: 'uz',
  timezone: 'Asia/Tashkent',
};

// Репозиторий публичный: пароли-заглушки из кода и .env.example известны всем, в production их не пускаем.
const KNOWN_PLACEHOLDERS = new Set(['admin123', 'change-me', 'dev-only-secret-change-me', 'replace-with-random-64-chars']);

export function productionConfigErrors(c) {
  const errors = [];
  if (KNOWN_PLACEHOLDERS.has(c.adminPassword) || c.adminPassword.length < 12) {
    errors.push('ADMIN_PASSWORD: не короче 12 символов и не значение из примера');
  }
  if (KNOWN_PLACEHOLDERS.has(c.sessionSecret) || c.sessionSecret.length < 32) {
    errors.push('SESSION_SECRET: случайная строка не короче 32 символов (openssl rand -hex 32)');
  }
  return errors;
}

if (config.isProd) {
  const errors = productionConfigErrors(config);
  if (errors.length) throw new Error(`Production: исправьте .env —\n  ${errors.join('\n  ')}`);
}

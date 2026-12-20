import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Node 20.12+: читает .env без внешних зависимостей
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* .env не обязателен */ }

const env = process.env;
const int = (v, d) => (Number.isFinite(Number.parseInt(v, 10)) ? Number.parseInt(v, 10) : d);

export const config = {
  root,
  port: int(env.PORT, 3000),
  siteUrl: (env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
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

if (config.isProd && (config.adminPassword === 'admin123' || config.sessionSecret.startsWith('dev-only'))) {
  throw new Error('В production задайте ADMIN_PASSWORD и SESSION_SECRET в .env');
}

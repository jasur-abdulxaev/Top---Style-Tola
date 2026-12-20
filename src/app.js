import crypto from 'node:crypto';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import { config } from './config.js';
import { admin } from './routes/admin.js';
import { api } from './routes/api.js';
import { notFound, pages } from './routes/site.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(config.root, 'views'));
  if (config.trustProxy > 0) app.set('trust proxy', config.trustProxy);

  const analytics = [config.gaId && 'https://www.googletagmanager.com https://www.google-analytics.com',
    config.ymId && 'https://mc.yandex.ru https://mc.yandex.com'].filter(Boolean).join(' ');
  app.use((req, res, next) => {
    // Одноразовый nonce для inline-скриптов (тема до отрисовки, тексты формы, аналитика)
    res.locals.nonce = crypto.randomBytes(16).toString('base64');
    res.set('Content-Security-Policy', [
      "default-src 'self'",
      `script-src 'self' 'nonce-${res.locals.nonce}' ${analytics}`.trim(),
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: ${analytics}`.trim(),
      "font-src 'self'",
      `connect-src 'self' ${analytics}`.trim(),
      // Google Maps — только во фрейме, загружается по клику в блоке «Hamkorlik»
      "frame-src https://www.google.com",
      "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
    ].join('; '));
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  });

  app.use(compression());
  // Файлы с ?v=<хеш> и шрифты не меняются — кешируем на год; остальное — на 30 дней (только production)
  app.use(express.static(path.join(config.root, 'public'), {
    maxAge: config.isProd ? '30d' : 0,
    setHeaders: (res, file) => {
      if (config.isProd && (res.req.query.v || file.includes(`${path.sep}fonts${path.sep}`))) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));
  app.get('/healthz', (req, res) => res.json({ ok: true }));
  app.use('/api', api);
  app.use('/admin', admin);
  app.use(pages);
  app.use(notFound);
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error(err);
    res.status(500).send('Internal Server Error');
  });
  return app;
}

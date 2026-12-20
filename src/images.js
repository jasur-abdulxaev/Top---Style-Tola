import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

// Адаптивные копии фото готовит scripts/optimize-images.mjs (public/img/w/manifest.json).
let manifest = {};
try {
  manifest = JSON.parse(fs.readFileSync(path.join(config.root, 'public', 'img', 'w', 'manifest.json'), 'utf8'));
} catch { /* копий нет — отдаём оригиналы */ }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * <img> с srcset/sizes. href — функция ссылок страницы (учитывает статический экспорт).
 * opts: sizes, alt, cls, lazy (по умолчанию true), priority, attrs (строка доп. атрибутов)
 */
/** Версия статического файла по содержимому: /css/site.css?v=1a2b3c4d (сброс кеша после деплоя) */
const versions = new Map();
export function assetVersion(file) {
  if (!versions.has(file) || !config.isProd) {
    try {
      const buf = fs.readFileSync(path.join(config.root, 'public', file));
      versions.set(file, crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8));
    } catch { versions.set(file, '0'); }
  }
  return `${file}?v=${versions.get(file)}`;
}

export function imgTag(href, file, { sizes = '100vw', alt = '', cls = '', lazy = true, priority = false, attrs = '' } = {}) {
  const m = manifest[file];
  const parts = [];
  if (m) {
    const base = file.replace(/\.\w+$/, '');
    const url = (w) => href(`/img/w/${base}-${w}.webp`) + (m.v ? `?v=${m.v}` : '');
    const mid = m.widths.filter((w) => w <= 960).at(-1) || m.widths[0];
    parts.push(`src="${url(mid)}"`, `srcset="${m.widths.map((w) => `${url(w)} ${w}w`).join(', ')}"`, `sizes="${sizes}"`,
      `width="${m.w}"`, `height="${m.h}"`);
  } else {
    parts.push(`src="${href(`/img/${file}`)}"`);
  }
  parts.push(`alt="${esc(alt)}"`);
  if (cls) parts.push(`class="${cls}"`);
  if (priority) parts.push('fetchpriority="high"');
  else if (lazy) parts.push('loading="lazy"');
  parts.push('decoding="async"');
  return `<img ${parts.join(' ')}${attrs ? ` ${attrs}` : ''}>`;
}

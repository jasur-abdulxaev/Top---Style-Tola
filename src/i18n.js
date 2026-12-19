import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const dicts = Object.fromEntries(
  config.languages.map((l) => [
    l,
    JSON.parse(fs.readFileSync(path.join(config.root, 'src', 'locales', `${l}.json`), 'utf8')),
  ]),
);

export const catalogMeta = JSON.parse(
  fs.readFileSync(path.join(config.root, 'data', 'seed', 'catalog-meta.json'), 'utf8'),
);

const get = (obj, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

export function translator(lang) {
  const d = dicts[lang] || dicts[config.defaultLang];
  const fallback = dicts[config.defaultLang];
  const t = (key, vars) => {
    let s = get(d, key) ?? get(fallback, key) ?? key;
    if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    return s;
  };
  /** Берёт значение из объекта вида { ru, uz, en } */
  t.pick = (obj) => (obj && typeof obj === 'object' ? obj[lang] || obj[config.defaultLang] || '' : obj || '');
  t.meta = (group, key) => t.pick(catalogMeta[group]?.[key]?.name) || key;
  return t;
}

export const formatPrice = (n, lang) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n).replace(/,/g, ' ');

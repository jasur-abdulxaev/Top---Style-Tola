import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const dicts = Object.fromEntries(
  config.languages.map((l) => [
    l,
    JSON.parse(fs.readFileSync(path.join(config.root, 'src', 'locales', `${l}.json`), 'utf8')),
  ]),
);

/** Til nomlari oʻz tilida: { uz: 'Oʻzbekcha', ru: 'Русский', en: 'English' } */
export const langNames = Object.fromEntries(config.languages.map((l) => [l, dicts[l].langName]));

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
  /** Берёт значение из объекта вида { uz, ru, en } */
  t.pick = (obj) => (obj && typeof obj === 'object' ? obj[lang] || obj[config.defaultLang] || '' : obj || '');
  t.meta = (group, key) => t.pick(catalogMeta[group]?.[key]?.name) || key;
  /** Подпись размера: «1,5-спальный», «Yevro»; неизвестный ключ выводится как есть (30×50, S, Ne 30/1) */
  t.size = (key) => t.pick(catalogMeta.sizes?.[key]?.name) || key;
  /** Единица после числа: в русском — по правилам склонения (50 комплектов) */
  t.unitN = (n, unit) => {
    const forms = catalogMeta.units?.[unit]?.forms?.[lang];
    if (!forms) return t.meta('units', unit);
    return forms.length === 2 ? forms[Number(n) === 1 ? 0 : 1] : plural(n, forms); // en: [one, many], ru: [one, few, many]
  };
  /** Перечисление внутри предложения: первое слово с заглавной, остальные строчные */
  t.list = (group, keys) => keys.map((k, i) => {
    const s = t.meta(group, k);
    return i ? s.charAt(0).toLocaleLowerCase(lang) + s.slice(1) : s;
  }).join(', ');
  return t;
}

/** Русское склонение после числа: [один, два-четыре, много] */
export const plural = (n, [one, few, many]) => {
  const a = Math.abs(n) % 100; const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
};

// uz/ru: 290 000; en: 290,000
export const formatPrice = (n, lang) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(n).replace(/\u00a0|\u202f/g, ' ');

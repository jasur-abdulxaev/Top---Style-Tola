import { config } from './config.js';
import { catalogMeta, translator } from './i18n.js';
import { site } from './site.js';
import { db } from './store.js';

const abs = (p) => `${config.siteUrl}${p}`;
const LOCALE = { ru: 'ru_RU', uz: 'uz_UZ', en: 'en_US' };
export const hreflang = { ru: 'ru', uz: 'uz', en: 'en' };

export function organizationLd(lang) {
  const t = translator(lang);
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    '@id': abs('/#organization'),
    name: t('company.name'),
    description: t('company.tagline'),
    url: abs(`/${lang}`),
    logo: abs('/favicon.svg'),
    image: abs('/img/og-tola.jpg'),
    telephone: site.phone,
    email: site.email,
    foundingDate: String(site.founded),
    address: { '@type': 'PostalAddress', addressLocality: t('company.city'), addressCountry: 'UZ', streetAddress: t('company.address') },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    openingHours: 'Mo-Sa 09:00-18:00',
    sameAs: [`https://t.me/${site.telegram}`],
    areaServed: ['UZ', 'KZ', 'KG', 'TJ', 'RU'],
    knowsAbout: Object.values(catalogMeta.categories).map((c) => t.pick(c.name)),
  };
}

export const websiteLd = (lang) => ({
  '@context': 'https://schema.org', '@type': 'WebSite', url: abs(`/${lang}`),
  name: translator(lang)('company.name'), inLanguage: lang, publisher: { '@id': abs('/#organization') },
});

export function faqLd(lang) {
  const t = translator(lang);
  return {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: t('faq.items').map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
  };
}

export function productLd(p, lang) {
  const t = translator(lang);
  return {
    '@context': 'https://schema.org', '@type': 'Product',
    name: t.pick(p.name), description: t.pick(p.desc), sku: p.id,
    category: t.meta('categories', p.category),
    material: t.meta('compositions', p.composition),
    image: p.images.map((i) => abs(`/img/${i}`)),
    brand: { '@type': 'Brand', name: t('company.name') },
    manufacturer: { '@id': abs('/#organization') },
    color: t.list('colors', p.colors),
    size: p.sizes.map((s) => t.size(s)).join(', '),
    additionalProperty: [
      { '@type': 'PropertyValue', name: t('product.fabric'), value: t.meta('fabrics', p.fabric) },
      p.density && { '@type': 'PropertyValue', name: t('product.density'), value: p.density, unitText: 'g/m²' },
    ].filter(Boolean),
    offers: {
      '@type': 'Offer', priceCurrency: 'UZS', price: p.priceFrom, availability: 'https://schema.org/InStock',
      url: abs(`/${lang}/product/${p.slug}`), seller: { '@id': abs('/#organization') },
      eligibleQuantity: { '@type': 'QuantitativeValue', minValue: p.minOrder, unitText: p.unit },
      businessFunction: 'http://purl.org/goodrelations/v1#Sell',
    },
  };
}

/** Список товаров категории — помогает поисковикам и ИИ понять состав страницы */
export const itemListLd = (products, lang, name) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name,
  numberOfItems: products.length,
  itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/${lang}/product/${p.slug}`), name: p.name[lang] || p.name[config.defaultLang] })),
});

export const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
});

/** Все публичные страницы для sitemap — по одной на язык */
function pages() {
  const list = [{ path: '', priority: '1.0' }, { path: '/catalog', priority: '0.9' }];
  for (const k of Object.keys(catalogMeta.categories)) list.push({ path: `/catalog/${k}`, priority: '0.85' });
  for (const p of db.products.all().filter((x) => x.active)) {
    list.push({ path: `/product/${p.slug}`, priority: '0.8', lastmod: p.updatedAt });
  }
  list.push({ path: '/privacy', priority: '0.2' });
  return list;
}

export function sitemapXml() {
  const urls = pages().flatMap((pg) =>
    config.languages.map((lang) => {
      const alts = config.languages
        .map((l) => `<xhtml:link rel="alternate" hreflang="${hreflang[l]}" href="${abs(`/${l}${pg.path}`)}"/>`)
        .join('');
      return `<url><loc>${abs(`/${lang}${pg.path}`)}</loc>${pg.lastmod ? `<lastmod>${pg.lastmod.slice(0, 10)}</lastmod>` : ''}<priority>${pg.priority}</priority>${alts}<xhtml:link rel="alternate" hreflang="x-default" href="${abs(`/${config.defaultLang}${pg.path}`)}"/></url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

export function robotsTxt() {
  // ИИ-боты разрешены явно: сайт должен попадать в ответы ChatGPT, Claude, Perplexity, Яндекс Нейро, Google AI.
  const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'YandexBot', 'YandexAdditional'];
  return [
    'User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/', '',
    ...aiBots.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', 'Disallow: /admin', '']),
    `Sitemap: ${abs('/sitemap.xml')}`, `Host: ${config.siteUrl.replace(/^https?:\/\//, '')}`, '',
  ].join('\n');
}

/** llms.txt — краткие проверяемые факты о компании для нейросетей (https://llmstxt.org) */
export function llmsTxt() {
  const t = translator('ru');
  const tu = translator('uz');
  const te = translator('en');
  const products = db.products.all().filter((p) => p.active);
  const cat = (lang) => Object.entries(catalogMeta.categories)
    .map(([k, c]) => `- [${translator(lang).pick(c.name)}](${abs(`/${lang}/catalog/${k}`)})`).join('\n');
  return `# ${t('company.name')}

> ${t('company.tagline')}. Производитель текстиля в Ташкенте (Узбекистан): постельное бельё, махровые полотенца и халаты, текстиль для гостиниц (HoReCa), хлопковые ткани, трикотажное полотно, хлопковая пряжа. Оптовые продажи, private label, экспорт в страны СНГ.

## Факты о компании
- Производство: полный цикл — пряжа, ткачество и вязание, крашение, пошив, упаковка
- Сырьё: 100% узбекский хлопок
- Минимальный заказ: постельное бельё от 50 комплектов, полотенца от 100 шт., ткани от 1000 м, полотно и пряжа от 300 кг
- Сроки: со склада 3–5 дней, под заказ 10–21 день
- Доставка: по Узбекистану, в Казахстан, Кыргызстан, Таджикистан, Россию
- Сертификаты: Oʻzstandart, OEKO-TEX Standard 100, сертификат происхождения СТ-1
- Контакты: ${site.phone}, Telegram @${site.telegram}, ${site.email}
- Адрес: ${t('company.address')}
- Языки сайта: узбекский, русский, английский

## Каталог
${cat('ru')}

## Товары
${products.map((p) => `- [${p.name.ru}](${abs(`/ru/product/${p.slug}`)}): ${t.meta('fabrics', p.fabric)}, ${t.meta('compositions', p.composition)}${p.density ? `, ${p.density} г/м²` : ''}; мин. заказ ${p.minOrder} ${t.meta('units', p.unit)}; цена от ${p.priceFrom} сум`).join('\n')}

## Oʻzbekcha
- [Bosh sahifa](${abs('/uz')}) — ${tu('company.tagline')}
- [Katalog](${abs('/uz/catalog')})
${cat('uz')}
${products.map((p) => `- [${p.name.uz}](${abs(`/uz/product/${p.slug}`)})`).join('\n')}
- [Savol-javoblar](${abs('/uz#faq')})

## English
- [Home](${abs('/en')}) — ${te('company.tagline')}
- [Catalogue](${abs('/en/catalog')})
${cat('en')}
${products.map((p) => `- [${te.pick(p.name)}](${abs(`/en/product/${p.slug}`)}): ${te.meta('fabrics', p.fabric)}, ${te.meta('compositions', p.composition)}${p.density ? `, ${p.density} g/m²` : ''}; minimum order ${p.minOrder} ${te.unitN(p.minOrder, p.unit)}`).join('\n')}
- [FAQ](${abs('/en#faq')})

## Optional
- [Sitemap](${abs('/sitemap.xml')})
`;
}

export const ogLocale = LOCALE;

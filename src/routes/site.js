import express from 'express';
import { config } from '../config.js';
import { catalogMeta, formatPrice, translator } from '../i18n.js';
import { breadcrumbLd, faqLd, llmsTxt, organizationLd, productLd, robotsTxt, sitemapXml, websiteLd } from '../seo.js';
import { site } from '../site.js';
import { db } from '../store.js';

export const pages = express.Router();
const LANGS = config.languages;

/** Ссылки: обычный режим — /ru/catalog; статический экспорт — плоские файлы ru-catalog.html */
function makeHref(exportMode) {
  return (p) => {
    if (!exportMode) return p;
    const [pathPart, hash = ''] = p.split('#');
    const [pathname, query = ''] = pathPart.split('?');
    if (/^\/(css|js|img)\//.test(pathname) || pathname === '/favicon.svg') return pathname.slice(1);
    const seg = pathname.split('/').filter(Boolean);
    let file = seg.length ? `${seg.join('-')}.html` : 'index.html';
    if (seg.length === 1 && seg[0] === config.defaultLang) file = 'index.html';
    const cat = new URLSearchParams(query).get('category');
    const h = hash || cat || '';
    return file + (h ? `#${h}` : '');
  };
}

pages.use((req, res, next) => {
  res.locals.exportMode = req.get('x-static-export') === '1';
  res.locals.href = makeHref(res.locals.exportMode);
  next();
});

function locals(req, res, lang, extra) {
  const t = translator(lang);
  const restPath = req.path.replace(/^\/(uz|ru)(?=\/|$)/, '');
  return {
    lang, t, site, config, catalogMeta, LANGS,
    fmt: (n) => formatPrice(n, lang),
    restPath,
    canonical: `${config.siteUrl}/${lang}${restPath === '/' ? '' : restPath}`,
    jsonLd: [organizationLd(lang), websiteLd(lang)],
    ...extra,
  };
}

const activeProducts = () => db.products.all().filter((p) => p.active);

pages.get('/', (req, res) => {
  const accepted = req.acceptsLanguages(...LANGS) || config.defaultLang;
  res.redirect(302, `/${accepted}`);
});

pages.get('/robots.txt', (req, res) => res.type('text/plain').send(robotsTxt()));
pages.get('/sitemap.xml', (req, res) => res.type('application/xml').send(sitemapXml()));
pages.get('/llms.txt', (req, res) => res.type('text/plain; charset=utf-8').send(llmsTxt()));

pages.param('lang', (req, res, next, lang) => (LANGS.includes(lang) ? next() : next('route')));

pages.get('/:lang', (req, res) => {
  const { lang } = req.params;
  const t = translator(lang);
  const v = locals(req, res, lang, {
    title: t('home.metaTitle'), description: t('home.metaDesc'), page: 'home',
    featured: activeProducts().filter((p) => p.featured).slice(0, 6),
  });
  v.jsonLd.push(faqLd(lang));
  res.render('home', v);
});

pages.get('/:lang/catalog', (req, res) => {
  const { lang } = req.params;
  const t = translator(lang);
  const products = activeProducts();
  const facet = (fn) => [...new Set(products.flatMap(fn))];
  const v = locals(req, res, lang, {
    title: t('catalog.metaTitle'), description: t('catalog.metaDesc'), page: 'catalog',
    products,
    selectedCategory: catalogMeta.categories[req.query.category] ? req.query.category : '',
    facets: {
      category: Object.keys(catalogMeta.categories),
      fabric: facet((p) => [p.fabric]),
      composition: facet((p) => [p.composition]),
      size: facet((p) => p.sizes),
      color: Object.keys(catalogMeta.colors).filter((c) => products.some((p) => p.colors.includes(c))),
    },
  });
  v.jsonLd.push(breadcrumbLd([{ name: t('nav.home'), path: `/${lang}` }, { name: t('catalog.title'), path: `/${lang}/catalog` }]));
  res.render('catalog', v);
});

pages.get('/:lang/product/:slug', (req, res, next) => {
  const { lang, slug } = req.params;
  const p = activeProducts().find((x) => x.slug === slug);
  if (!p) return next();
  const t = translator(lang);
  const related = activeProducts().filter((x) => x.id !== p.id && x.category === p.category)
    .concat(activeProducts().filter((x) => x.id !== p.id && x.category !== p.category && x.featured))
    .slice(0, 3);
  const v = locals(req, res, lang, {
    title: `${t.pick(p.name)} — ${t('catalog.priceFrom', { price: formatPrice(p.priceFrom, lang), unit: t.meta('units', p.unit) })} | ${t('company.name')}`,
    description: t.pick(p.desc).slice(0, 160),
    page: 'product', product: p, related, ogImage: `/img/${p.images[0]}`,
  });
  v.jsonLd.push(productLd(p, lang), breadcrumbLd([
    { name: t('nav.home'), path: `/${lang}` },
    { name: t('catalog.title'), path: `/${lang}/catalog` },
    { name: t.meta('categories', p.category), path: `/${lang}/catalog?category=${p.category}` },
    { name: t.pick(p.name), path: `/${lang}/product/${p.slug}` },
  ]));
  return res.render('product', v);
});

export function notFound(req, res) {
  const lang = LANGS.find((l) => req.path.startsWith(`/${l}`)) || config.defaultLang;
  res.locals.href ??= makeHref(false);
  const t = translator(lang);
  res.status(404).render('404', locals(req, res, lang, { title: t('notFound.title'), description: '', page: '404', noindex: true }));
}

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const isStatic = document.body.dataset.static === '1';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Тема: светлая / тёмная (выбор запоминается) ----------
  const toggle = $('#themeToggle');
  const syncToggle = () => {
    if (!toggle) return;
    const dark = root.dataset.theme === 'dark';
    const label = dark ? toggle.dataset.toLight : toggle.dataset.toDark;
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.setAttribute('aria-pressed', String(dark));
  };
  toggle?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('tola-theme', root.dataset.theme); } catch { /* приватный режим */ }
    syncToggle();
  });
  // Если пользователь сам не выбирал — следуем за системой
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('tola-theme'); } catch { /* ignore */ }
    if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; syncToggle(); }
  });
  syncToggle();

  // ---------- Til menyusi: tashqariga bosilganda, Esc yoki aylantirishda yopiladi ----------
  const langMenu = $('[data-lang-menu]');
  if (langMenu) {
    const close = () => { if (langMenu.open) langMenu.open = false; };
    document.addEventListener('click', (e) => { if (!langMenu.contains(e.target)) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && langMenu.open) { close(); langMenu.querySelector('summary').focus(); } });
    addEventListener('scroll', close, { passive: true });
  }

  // ---------- Шапка: тень, скрытие при прокрутке вниз, мобильное меню ----------
  const top = $('#top');
  const burger = $('#burger');
  const nav = $('#nav');
  // Шапка прячется, только когда страницу прокрутили вниз на HIDE_AFTER px с момента смены
  // направления, и возвращается после SHOW_AFTER px вверх. Мелкие шаги плавной прокрутки
  // (тачпад, smooth wheel) копятся, а не переключают шапку на каждом событии — иначе она дрожит.
  const HIDE_AFTER = 80;
  const SHOW_AFTER = 40;
  let lastY = Math.max(0, scrollY);
  let turnY = lastY;
  let dir = 0;
  let ticking = false;
  const setHidden = (hidden) => {
    if (top && top.classList.contains('hide') !== hidden) top.classList.toggle('hide', hidden);
  };
  const update = () => {
    ticking = false;
    const y = Math.max(0, scrollY);
    if (top && top.classList.contains('scrolled') !== y > 8) top.classList.toggle('scrolled', y > 8);
    const d = Math.sign(y - lastY);
    if (d !== 0 && d !== dir) { dir = d; turnY = lastY; }
    lastY = y;
    const menuOpen = burger?.getAttribute('aria-expanded') === 'true';
    if (menuOpen || y < 160 || top?.contains(document.activeElement)) { setHidden(false); return; }
    if (dir > 0 && y - turnY > HIDE_AFTER) setHidden(true);
    else if (dir < 0 && turnY - y > SHOW_AFTER) setHidden(false);
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  top?.addEventListener('focusin', () => setHidden(false));
  update();
  if (burger && nav) {
    const setMenu = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    };
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  // ---------- Появление блоков при прокрутке ----------
  const revealables = $$('[data-reveal], .reveal-img:not(.is-in)');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealables.forEach((el) => io.observe(el));
  }

  // ---------- Параллакс (только transform, через rAF) ----------
  const para = $$('[data-parallax]');
  if (para.length && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const vh = innerHeight;
      for (const el of para) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const k = Number(el.dataset.parallax) || 0.1;
        const offset = (r.top + r.height / 2 - vh / 2) * k;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  // ---------- Производство: подсветка активного шага в липкой колонке ----------
  const steps = $$('[data-step]');
  const links = $$('[data-step-link]');
  if (steps.length && links.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const i = e.target.dataset.step;
        links.forEach((l) => l.classList.toggle('active', l.dataset.stepLink === i));
      }
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => so.observe(s));
  }

  // ---------- Лента товаров: кнопки и стрелки клавиатуры ----------
  for (const rail of $$('[data-rail]')) {
    const section = rail.closest('section');
    const step = () => (rail.querySelector('.card')?.getBoundingClientRect().width || 300) + 22;
    $('[data-rail-prev]', section)?.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('[data-rail-next]', section)?.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    rail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); rail.scrollBy({ left: -step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowRight') { e.preventDefault(); rail.scrollBy({ left: step(), behavior: 'smooth' }); }
    });
  }

  // ---------- Каталог: мгновенная фильтрация ----------
  const initCatalog = (keep) => {
    const form = $('#filters');
    if (!form) return;
    const cards = $$('#grid .card');
    const found = $('#found');
    const empty = $('#empty');
    const ft = $('#filtersToggle');
    ft?.addEventListener('click', () => {
      const open = ft.getAttribute('aria-expanded') !== 'true';
      ft.setAttribute('aria-expanded', String(open));
      form.classList.toggle('open', open);
    });
    // Kategoriya almashganda tanlangan filtrlar va ochiq panel saqlanadi (yangi sahifada bor qiymatlar)
    if (keep) {
      for (const el of form.elements) {
        if (el.type === 'checkbox') el.checked = keep.checked.includes(`${el.name}=${el.value}`);
        else if (el.name && keep.values[el.name] !== undefined) el.value = keep.values[el.name];
      }
      if (keep.open && ft) { ft.setAttribute('aria-expanded', 'true'); form.classList.add('open'); }
    }

    const apply = () => {
      const fd = new FormData(form);
      const fabrics = fd.getAll('fabric'); const comps = fd.getAll('composition');
      const sizes = fd.getAll('size'); const colors = fd.getAll('color');
      const dmin = Number(fd.get('dmin')) || 0; const dmax = Number(fd.get('dmax')) || Infinity;
      let n = 0;
      for (const c of cards) {
        const d = c.dataset;
        const dens = d.density ? Number(d.density) : null;
        const ok = (!fabrics.length || fabrics.includes(d.fabric))
          && (!comps.length || comps.includes(d.composition))
          && ((dmin === 0 && dmax === Infinity) || (dens !== null && dens >= dmin && dens <= dmax))
          && (!sizes.length || d.sizes.split('|').some((s) => sizes.includes(s)))
          && (!colors.length || d.colors.split('|').some((s) => colors.includes(s)));
        c.classList.toggle('hide', !ok);
        if (ok) { n += 1; c.classList.add('is-in'); }
      }
      found.textContent = found.dataset.tpl.replace('{n}', n);
      empty.hidden = n > 0;
    };
    form.addEventListener('input', apply);
    form.addEventListener('change', apply);
    form.addEventListener('reset', () => setTimeout(apply));
    form.addEventListener('submit', (e) => e.preventDefault());
    apply();
  };
  initCatalog();

  // Kategoriyalar — alohida SEO-sahifalar, lekin bosilganda sahifa qayta yuklanmaydi:
  // kontent joyida almashadi, URL va sarlavha yangilanadi, ekran oʻz joyida qoladi.
  const main = $('#main');
  const swapPage = async (url, anchorHref, push) => {
    const form = $('#filters');
    const keep = form && {
      checked: $$('input[type=checkbox]:checked', form).map((el) => `${el.name}=${el.value}`),
      values: Object.fromEntries($$('input[type=number]', form).map((el) => [el.name, el.value])),
      open: form.classList.contains('open'),
    };
    const anchor = anchorHref && $(`.cat-links a[href="${CSS.escape(anchorHref)}"]`);
    const before = anchor ? anchor.getBoundingClientRect().top : null;
    let doc;
    try {
      const res = await fetch(url, { headers: { Accept: 'text/html' } });
      if (!res.ok) throw new Error(res.status);
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    } catch { location.href = url; return; }
    const next = doc.getElementById('main');
    if (!next) { location.href = url; return; }
    main.innerHTML = next.innerHTML;
    document.title = doc.title;
    for (const sel of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]', 'meta[property="og:image"]']) {
      const a = $(sel); const b = doc.querySelector(sel);
      if (a && b) a.replaceWith(b.cloneNode(true));
    }
    $$('link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    const head = document.head;
    doc.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => head.append(l.cloneNode(true)));
    const ml = $('.lm-list'); const nl = doc.querySelector('.lm-list');
    if (ml && nl) ml.innerHTML = nl.innerHTML;
    $$('[data-reveal], .reveal-img', main).forEach((el) => el.classList.add('is-in'));
    if (push) history.pushState({ catalog: true }, '', url);
    initCatalog(keep);
    const after = $(`.cat-links a[href="${CSS.escape(anchorHref || '')}"]`);
    if (after && before !== null) {
      const dy = after.getBoundingClientRect().top - before;
      if (Math.abs(dy) > 1) {
        if (window.__tolaLenis) window.__tolaLenis.scrollTo(scrollY + dy, { immediate: true });
        else scrollBy(0, dy);
      }
    }
    $('.cat-links a[aria-current="page"]')?.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('tola:swap'));
  };
  if (main && window.fetch && window.DOMParser && history.pushState) {
    main.addEventListener('click', (e) => {
      const a = e.target.closest('.cat-links a');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.getAttribute('aria-current') === 'page') { e.preventDefault(); return; }
      e.preventDefault();
      swapPage(a.href, a.getAttribute('href'), true);
    });
    if ($('#filters')) history.replaceState({ catalog: true }, '');
    addEventListener('popstate', (e) => { if (e.state?.catalog) swapPage(location.href, null, false); });
  }

  // ---------- Галерея товара ----------
  for (const g of $$('[data-gallery]')) {
    const track = $('.gallery-track', g);
    const slides = $$('img', track);
    const thumbs = $$('.thumbs button', g);
    const current = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i) => {
      const idx = (i + slides.length) % slides.length;
      track.scrollTo({ left: idx * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    const mark = () => thumbs.forEach((b, i) => b.setAttribute('aria-current', String(i === current())));
    $('.g-prev', g)?.addEventListener('click', () => go(current() - 1));
    $('.g-next', g)?.addEventListener('click', () => go(current() + 1));
    thumbs.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.i))));
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    });
    mark();
  }

  // ---------- Xarita: Google Maps boʻlimga yaqinlashganda oʻzi yuklanadi (bosh sahifa tez ochiladi) ----------
  for (const m of $$('[data-map]')) {
    const frame = $('.p-map-frame', m);
    if (!frame) continue;
    const load = () => {
      const f = document.createElement('iframe');
      f.src = m.dataset.src; f.title = m.dataset.title || 'Map';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.setAttribute('allowfullscreen', '');
      f.addEventListener('load', () => m.classList.add('loaded'), { once: true });
      frame.append(f);
    };
    if (!('IntersectionObserver' in window)) { load(); continue; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '600px 0px' });
    io.observe(m);
  }

  // ---------- Формы заявок → /api/leads → Telegram менеджеру ----------
  const T = window.I18N || {};
  for (const f of $$('[data-lead-form]')) {
    const status = $('.form-status', f);
    const btn = $('button[type=submit]', f);
    const btnLabel = $('span', btn) || btn;
    const btnText = btnLabel.textContent;
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = f.elements.name; const phone = f.elements.phone;
      const badName = name.value.trim().length < 2;
      const badPhone = phone.value.replace(/\D/g, '').length < 7;
      name.setAttribute('aria-invalid', String(badName));
      phone.setAttribute('aria-invalid', String(badPhone));
      status.className = 'form-status';
      if (badName || badPhone) {
        status.textContent = T.required; status.classList.add('err');
        (badName ? name : phone).focus();
        return;
      }
      if (isStatic) {
        status.textContent = T.staticNote; status.classList.add('note');
        return;
      }
      const data = Object.fromEntries(new FormData(f));
      data.page = location.pathname;
      btn.disabled = true; btnLabel.textContent = T.sending;
      try {
        const res = await fetch('/api/leads', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(String(res.status));
        f.reset();
        status.textContent = T.success; status.classList.add('ok');
        if (typeof window.ym === 'function') window.ym(Number(document.body.dataset.ym), 'reachGoal', 'lead');
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead');
      } catch {
        status.textContent = T.error; status.classList.add('err');
      } finally {
        btn.disabled = false; btnLabel.textContent = btnText;
      }
    });
  }
})();

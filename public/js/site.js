(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isStatic = document.body.dataset.static === '1';

  // Шапка: тень при прокрутке, мобильное меню
  const top = $('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const burger = $('#burger');
  const nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    });
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) { burger.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
    });
  }

  // Каталог: мгновенная фильтрация по ткани, составу, плотности, размеру, цвету
  const form = $('#filters');
  if (form) {
    const cards = $$('#grid .card');
    const found = $('#found');
    const empty = $('#empty');
    const toggle = $('#filtersToggle');
    toggle?.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      form.classList.toggle('open', open);
    });

    const fromUrl = new URLSearchParams(location.search).get('category') || location.hash.slice(1);
    const radio = fromUrl && form.querySelector(`input[name=category][value="${CSS.escape(fromUrl)}"]`);
    if (radio) radio.checked = true;

    const apply = () => {
      const fd = new FormData(form);
      const cat = fd.get('category') || '';
      const multi = (k) => fd.getAll(k);
      const fabrics = multi('fabric'); const comps = multi('composition');
      const sizes = multi('size'); const colors = multi('color');
      const dmin = Number(fd.get('dmin')) || 0; const dmax = Number(fd.get('dmax')) || Infinity;
      let n = 0;
      for (const c of cards) {
        const d = c.dataset;
        const dens = d.density ? Number(d.density) : null;
        const ok = (!cat || d.category === cat)
          && (!fabrics.length || fabrics.includes(d.fabric))
          && (!comps.length || comps.includes(d.composition))
          && ((dmin === 0 && dmax === Infinity) || (dens !== null && dens >= dmin && dens <= dmax))
          && (!sizes.length || d.sizes.split('|').some((s) => sizes.includes(s)))
          && (!colors.length || d.colors.split('|').some((s) => colors.includes(s)));
        c.classList.toggle('hide', !ok);
        if (ok) n += 1;
      }
      found.textContent = found.dataset.tpl.replace('{n}', n);
      empty.hidden = n > 0;
      if (!isStatic) {
        const url = new URL(location.href);
        if (cat) url.searchParams.set('category', cat); else url.searchParams.delete('category');
        history.replaceState(null, '', url);
      }
    };
    form.addEventListener('input', apply);
    form.addEventListener('change', apply);
    form.addEventListener('reset', () => setTimeout(apply));
    form.addEventListener('submit', (e) => e.preventDefault());
    apply();
  }

  // Галерея товара: нативный скролл со snap, кнопки, миниатюры, стрелки клавиатуры
  for (const g of $$('[data-gallery]')) {
    const track = $('.gallery-track', g);
    const slides = $$('img', track);
    const thumbs = $$('.thumbs button', g);
    const current = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i) => {
      const idx = (i + slides.length) % slides.length;
      track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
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

  // Формы заявок → /api/leads → Telegram менеджеру
  const T = window.I18N || {};
  for (const f of $$('[data-lead-form]')) {
    const status = $('.form-status', f);
    const btn = $('button[type=submit]', f);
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
        status.textContent = T.staticNote; status.classList.add('err');
        return;
      }
      const data = Object.fromEntries(new FormData(f));
      data.page = location.pathname;
      btn.disabled = true; btn.textContent = T.sending;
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
        btn.disabled = false; btn.textContent = T.submit;
      }
    });
  }
})();

// TOLA Textile — kinematik animatsiyalar qatlami (progressive enhancement).
// GSAP + ScrollTrigger + Lenis public/vendor dan yuklanadi. Kutubxona yuklanmasa yoki foydalanuvchi
// "harakatni kamaytirish"ni yoqqan boʻlsa, sayt site.js dagi oddiy CSS-animatsiyalar bilan ishlayveradi.
// Faqat transform / opacity / clip-path animatsiya qilinadi.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { gsap, ScrollTrigger, Lenis } = window;
  document.addEventListener('tola:swap', () => ScrollTrigger?.refresh());
  if (reduce || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('motion');

  // ---------- 1. Silliq aylantirish (Lenis): faqat sichqoncha/tachpad, sensorli ekranlarda tabiiy ----------
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: true });
    window.__tolaLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // Mobil menyu ochilganda sahifa aylanmasin
    const burger = document.getElementById('burger');
    burger?.addEventListener('click', () => {
      requestAnimationFrame(() => (burger.getAttribute('aria-expanded') === 'true' ? lenis.stop() : lenis.start()));
    });
    document.getElementById('nav')?.addEventListener('click', (e) => { if (e.target.closest('a')) lenis.start(); });
  }

  // ---------- 2. Sarlavhalar: soʻzlar niqob ostidan koʻtariladi ----------
  // Matn DOM da qoladi (SEO, ekran oʻquvchilar), faqat soʻzlar <span> ga oʻraladi.
  const splitWords = (el) => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const part of child.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.append(part); continue; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = part;
            w.append(i); frag.append(w);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      }
    };
    walk(el);
    $$('.w > span', el).forEach((s, i) => s.style.setProperty('--wi', i));
  };
  for (const h of $$('.sec-head h2, .story-sticky h2, .horeca-copy h2, .partner-head h2, .cat-seo h2, .page-title')) {
    splitWords(h);
    h.classList.add('words');
    ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: () => h.classList.add('words-in') });
  }

  // ---------- 3. "Toʻquv" ochilishi: rasm ustidagi tanda iplari navbat bilan yuqoriga/pastga tortiladi ----------
  const THREADS = 12;
  // Iplar boʻlim fonining rangida boʻladi — rasm sahifaning oʻzidan "toʻqilib" chiqqandek koʻrinadi
  const bgOf = (el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return getComputedStyle(document.body).backgroundColor;
  };
  for (const fig of $$('.reveal-img:not(.hero-main)')) {
    fig.classList.add('weave');
    const strips = document.createElement('span');
    strips.className = 'weave-strips'; strips.setAttribute('aria-hidden', 'true');
    strips.style.setProperty('--strip', bgOf(fig));
    for (let i = 0; i < THREADS; i++) strips.append(document.createElement('i'));
    fig.append(strips);
    const img = fig.querySelector('img');
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' } });
    tl.to(strips.children, {
      scaleY: 0, duration: 0.85,
      transformOrigin: (i) => (i % 2 ? '50% 100%' : '50% 0%'),
      stagger: { each: 0.035, from: 'center' },
    }, 0);
    if (img) tl.fromTo(img, { scale: 1.16 }, { scale: 1, duration: 1.8, ease: 'power2.out' }, 0);
    tl.set(strips, { display: 'none' });
    ScrollTrigger.create({ trigger: fig, start: 'top 94%', once: true, onEnter: () => tl.play() });
  }

  // ---------- 4. Hero: rasm aylantirishda sekin yaqinlashadi, matn yuqoriga suzadi ----------
  const hero = document.querySelector('.hero');
  if (hero) {
    const heroImg = hero.querySelector('.hero-main img');
    const heroCopy = hero.querySelector('.hero-copy');
    // CSS kirish animatsiyasi tugagach scrub boshlanadi, aks holda ular bir-biriga xalal beradi
    setTimeout(() => {
      if (heroImg) gsap.fromTo(heroImg, { scale: 1 }, { scale: 1.12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      if (heroCopy) gsap.to(heroCopy, { yPercent: -10, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }, 2600);
  }

  // ---------- 5. Raqamlar sanaladi (50, 10, 300…) ----------
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  for (const el of $$('.facts dt, .term-fig')) {
    const m = el.textContent.trim().match(/^(\d[\d\s\u00a0]*)(.*)$/);
    if (!m) continue;
    const target = Number(m[1].replace(/\D/g, ''));
    if (!target || target >= 1900) continue; // yillar (2012) sanalmaydi
    const tail = m[2];
    el.setAttribute('aria-label', el.textContent.trim());
    const obj = { v: 0 };
    el.textContent = fmt(0) + tail;
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => gsap.to(obj, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(obj.v) + tail; } }),
    });
  }

  // ---------- 6. Iqtibos: soʻzlar aylantirish bilan "boʻyaladi" ----------
  const quote = document.querySelector('.quote blockquote');
  if (quote) {
    splitWords(quote);
    gsap.fromTo($$('.w > span', quote), { opacity: 0.3 }, {
      opacity: 1, ease: 'none', stagger: 0.08,
      scrollTrigger: { trigger: quote, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
    });
  }

  // ---------- 7. Ishlab chiqarish: oltin ip bosqichlar boʻylab toʻladi ----------
  const story = document.querySelector('.story');
  const index = story?.querySelector('.story-index');
  if (story && index) {
    const thread = document.createElement('span');
    thread.className = 'story-thread'; thread.setAttribute('aria-hidden', 'true');
    index.append(thread);
    gsap.fromTo(thread, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: story.querySelector('.story-steps'), start: 'top 55%', end: 'bottom 55%', scrub: 0.4 } });
  }

  // ---------- 8. Kategoriyalar: rasm kartochka ichida sekin siljiydi ----------
  for (const img of $$('.cat .cat-img img')) {
    gsap.fromTo(img, { yPercent: -6, scale: 1.14 }, { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img.closest('.cat'), start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  // ---------- 9. Yugurik qator: aylantirish tezligiga qarab tezlashadi va yoʻnalishini oʻzgartiradi ----------
  const track = document.querySelector('.marquee-track');
  const anim = track?.getAnimations?.()[0];
  if (anim) {
    const rate = { v: 1 };
    const apply = () => { anim.playbackRate = rate.v; };
    ScrollTrigger.create({
      trigger: track, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity();
        const target = Math.sign(v || 1) * Math.min(1 + Math.abs(v) / 350, 6);
        gsap.to(rate, { v: target, duration: 0.25, overwrite: true, onUpdate: apply, onComplete: () => gsap.to(rate, { v: Math.sign(target), duration: 1.2, ease: 'power2.out', onUpdate: apply }) });
      },
    });
  }

  // ---------- 10. Asosiy tugmalar kursorga biroz tortiladi (faqat sichqoncha) ----------
  if (finePointer) {
    for (const btn of $$('.hero .btn, .partner .btn-gold, .horeca .btn')) {
      const x = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
      const y = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.22);
        y((e.clientY - r.top - r.height / 2) * 0.3);
      });
      btn.addEventListener('pointerleave', () => { x(0); y(0); });
    }
  }

  // Shriftlar va rasmlar yuklangach oʻlchamlarni qayta hisoblash
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();

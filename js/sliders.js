/* Carousels: homepage hero (Swiper) and every [data-slider] row (touch, mouse drag, arrows, dots, autoplay). */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icon = name => `<i class="fa-solid fa-${name}" aria-hidden="true"></i>`;
  const button = (cls, label, html) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.innerHTML = html;
    return b;
  };

  /* ---------- row sliders ---------- */
  function slider(track) {
    if (track.classList.contains('slider')) return;
    const items = [...track.children];
    if (items.length < 2) return;
    const label = track.dataset.slider || track.closest('section')?.querySelector('h1, h2')?.textContent.trim() || 'Slides';
    track.classList.add('slider');
    track.setAttribute('role', track.matches('ul, ol') ? 'list' : 'group');
    if (!track.matches('ul, ol')) track.setAttribute('aria-roledescription', 'carousel');
    track.setAttribute('aria-label', label);
    track.tabIndex = 0;

    const wrap = document.createElement('div');
    wrap.className = 'slider-wrap';
    track.before(wrap);
    wrap.append(track);
    const bar = document.createElement('div');
    bar.className = 'slider-bar';
    const prev = button('slider-btn slider-btn--prev', `Previous: ${label}`, icon('arrow-left'));
    const next = button('slider-btn slider-btn--next', `Next: ${label}`, icon('arrow-right'));
    const dots = document.createElement('div');
    dots.className = 'slider-dots';
    bar.append(prev, dots, next);
    const auto = track.hasAttribute('data-autoplay');
    track.after(bar);

    let stops = [0], current = 0, timer = 0, queued = false;
    let stopped = calm.matches, hover = false, focus = false, seen = false, resting = 0;
    const smooth = () => (calm.matches ? 'auto' : 'smooth');
    const go = i => {
      current = (i + stops.length) % stops.length;
      track.scrollTo({ left: stops[current], behavior: smooth() });
      mark();
    };
    const mark = () => {
      [...dots.children].forEach((d, i) => d.setAttribute('aria-current', String(i === current)));
      const count = $('span', dots);
      if (count) count.textContent = `${current + 1} / ${stops.length}`;
    };
    const measure = () => {
      const max = track.scrollWidth - track.clientWidth;
      const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const base = track.getBoundingClientRect().left + pad - track.scrollLeft;
      stops = [];
      items.forEach(el => {
        if (!el.offsetWidth) return;
        const left = Math.max(0, Math.min(max, Math.round(el.getBoundingClientRect().left - base)));
        if (!stops.length || left - stops[stops.length - 1] > 8) stops.push(left);
      });
      if (!stops.length) stops = [0];
      bar.hidden = max < 8 || stops.length < 2;
      dots.replaceChildren();
      if (stops.length > (window.innerWidth < 576 ? 5 : 9)) dots.append(document.createElement('span'));
      else stops.forEach((_, i) => {
        const d = button('slider-dot', `Go to slide ${i + 1} of ${stops.length}`, '');
        d.addEventListener('click', () => { hold(); go(i); });
        dots.append(d);
      });
      sync();
    };
    const sync = () => {
      queued = false;
      let best = 0;
      stops.forEach((s, i) => { if (Math.abs(s - track.scrollLeft) < Math.abs(stops[best] - track.scrollLeft)) best = i; });
      current = best; mark();
    };
    const hold = () => { resting = Date.now() + 9000; };

    prev.addEventListener('click', () => { hold(); go(current - 1); });
    next.addEventListener('click', () => { hold(); go(current + 1); });
    track.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(sync); } }, { passive: true });
    track.addEventListener('keydown', e => {
      if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault(); hold(); go(current + (e.key === 'ArrowRight' ? 1 : -1));
    });
    track.addEventListener('touchstart', hold, { passive: true });

    /* drag with a mouse */
    let startX = null, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', e => {
      moved = false;
      if (e.pointerType !== 'mouse' || e.button !== 0 || bar.hidden) return;
      startX = e.clientX; startLeft = track.scrollLeft; hold();
    });
    window.addEventListener('pointermove', e => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true; track.classList.add('is-dragging'); track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', e => {
      if (startX === null) return;
      const dx = e.clientX - startX; startX = null;
      if (!moved) return;
      sync();
      const from = stops.reduce((b, s, i) => (Math.abs(s - startLeft) < Math.abs(stops[b] - startLeft) ? i : b), 0);
      let to = current;
      if (to === from && Math.abs(dx) > 50) to = Math.max(0, Math.min(stops.length - 1, from + (dx < 0 ? 1 : -1)));
      track.classList.remove('is-dragging');
      go(to);
    });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', e => e.preventDefault());

    if (auto) {
      /* plays on its own; stops while the pointer is over it or something inside has focus */
      wrap.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
      wrap.addEventListener('pointerleave', () => { hover = false; });
      track.addEventListener('focusin', () => { focus = true; });
      track.addEventListener('focusout', () => { focus = false; });
      new IntersectionObserver(([en]) => { seen = en.intersectionRatio > .4; }, { threshold: [0, .4, .8] }).observe(track);
      timer = setInterval(() => {
        if (stopped || hover || focus || !seen || bar.hidden || document.hidden || Date.now() < resting || $('dialog[open]')) return;
        go(current + 1);
      }, Number(track.dataset.autoplay) || 4500);
    }

    new ResizeObserver(() => measure()).observe(track);
    measure();
    return { measure };
  }
  window.SiteSlider = slider;

  /* ---------- homepage hero ---------- */
  const heroEl = $('.hero-swiper');
  if (heroEl && window.Swiper) {
    const root = heroEl.closest('.hero-carousel');
    root.classList.add('is-ready');
    let stopped = calm.matches;
    const hero = new window.Swiper(heroEl, {
      effect: 'fade', fadeEffect: { crossFade: true }, speed: calm.matches ? 0 : 800, rewind: true,
      autoplay: { delay: 6000, disableOnInteraction: false, pauseOnMouseEnter: true },
      navigation: { prevEl: $('.hero-prev', root), nextEl: $('.hero-next', root) },
      pagination: { el: $('.hero-dots', root), clickable: true, bulletElement: 'button' },
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: { enabled: true }
    });
    root.classList.add('is-ready');
    const activate = () => {
      hero.slides.forEach((s, i) => { s.inert = i !== hero.activeIndex; });
      $$('.swiper-pagination-bullet', root).forEach((b, i) => { b.type = 'button'; b.setAttribute('aria-current', String(i === hero.activeIndex)); });
    };
    hero.on('slideChange', () => { root.classList.add('has-moved'); activate(); });
    activate();
    const apply = () => { if (stopped) hero.autoplay.stop(); else if (!hero.autoplay.running) hero.autoplay.start(); };
    root.addEventListener('focusin', e => { if (e.target.closest('.swiper-slide')) hero.autoplay.stop(); });
    root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) apply(); });
    apply();
  }

  /* ---------- reviews and testimonials ---------- */
  const config = window.SITE_REVIEWS || {};
  const google = config.google || {};
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const safeUrl = u => (/^https:\/\//i.test(u || '') ? u : '');
  const link = (cls, href, text) => {
    const a = el('a', cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  };
  const stars = n => {
    const wrap = el('span', 'stars');
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', `${n} out of 5 stars`);
    for (let i = 1; i <= 5; i++) wrap.append(el('i', `${i <= Math.round(n) ? 'fa-solid' : 'fa-regular'} fa-star`));
    return wrap;
  };

  $$('[data-google-link]').forEach(a => { if (safeUrl(google.profileUrl)) a.href = google.profileUrl; });
  $$('[data-google-write]').forEach(a => { if (safeUrl(google.writeReviewUrl)) a.href = google.writeReviewUrl; });

  /* testimonials supplied by the hospital, shown only with consent */
  const approved = (config.testimonials || []).filter(t => t && t.consent === true && t.name && t.text);
  $$('[data-testimonials]').forEach(track => {
    if (!approved.length) return;
    track.replaceChildren(...approved.map(t => {
      const card = el('article', 'quote-card');
      const who = el('p', 'quote-card__who');
      who.append(el('strong', '', t.name));
      if (t.about) who.append(el('span', '', t.about));
      card.append(el('i', 'fa-solid fa-quote-left quote-card__mark'), el('blockquote', '', t.text), who);
      return card;
    }));
    track.closest('section').classList.add('has-content');
  });

  $$('[data-slider]').forEach(slider);

  /* live Google reviews */
  const holders = $$('[data-google-reviews]');
  if (!holders.length || !google.apiKey || !google.placeId || !/^https?:$/.test(location.protocol)) return;
  const load = () => new Promise((resolve, reject) => {
    window.__reviewsReady = resolve;
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(google.apiKey)}&loading=async&libraries=places&callback=__reviewsReady`;
    s.async = true; s.onerror = reject;
    document.head.append(s);
  });
  const show = async () => {
    await load();
    const { Place } = await window.google.maps.importLibrary('places');
    const place = new Place({ id: google.placeId });
    await place.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'] });
    const reviews = (place.reviews || []).filter(r => r.text && r.authorAttribution);
    if (!reviews.length) return;
    holders.forEach(track => {
      const section = track.closest('section');
      const cards = reviews.map(r => {
        const a = r.authorAttribution;
        const card = el('article', 'review-card');
        const head = el('div', 'review-card__head');
        if (safeUrl(a.photoURI)) {
          const img = el('img'); img.src = a.photoURI; img.alt = ''; img.width = 44; img.height = 44; img.referrerPolicy = 'no-referrer';
          head.append(img);
        }
        const who = el('div');
        who.append(safeUrl(a.uri) ? link('review-card__name', a.uri, a.displayName) : el('span', 'review-card__name', a.displayName));
        who.append(el('span', 'review-card__time', r.relativePublishTimeDescription || ''));
        head.append(who);
        const text = el('p', 'review-card__text', typeof r.text === 'string' ? r.text : r.text.text);
        card.append(head, stars(r.rating), text);
        if (text.textContent.length > 220 && safeUrl(place.googleMapsURI)) card.append(link('card-link', place.googleMapsURI, 'Read on Google Maps'));
        return card;
      });
      track.replaceChildren(...cards);
      const old = track.closest('.slider-wrap'); if (old) { old.before(track); old.remove(); }
      track.classList.remove('slider');
      slider(track);
      const credit = $('.reviews__source', section);
      (place.attributions || []).forEach(a => {
        if (!a.provider) return;
        credit.append(' \u00b7 ', safeUrl(a.providerURI) ? link('', a.providerURI, a.provider) : a.provider);
      });
      section.classList.add('has-content');
      const score = $('[data-google-score]', section);
      if (score && place.rating) {
        score.replaceChildren(el('strong', '', place.rating.toFixed(1)), stars(place.rating), el('span', '', `${place.userRatingCount} Google reviews`));
        score.hidden = false;
      }
    });
  };
  const watcher = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    watcher.disconnect();
    show().catch(err => console.warn('Google reviews could not be loaded.', err));
  }, { rootMargin: '400px' });
  holders.forEach(h => watcher.observe(h));
})();

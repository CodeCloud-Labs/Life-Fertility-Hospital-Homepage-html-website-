(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Preloader: short, once per session, never waits for images */
  const seen = document.documentElement.classList.contains('seen');
  setTimeout(() => {
    $('#preloader')?.classList.add('is-done');
    try { sessionStorage.setItem('lh-seen', '1'); } catch (e) { /* storage unavailable */ }
    heroIntro();
  }, seen || reduced ? 0 : 650);

  const header = $('#header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Dropdown menus */
  $$('.has-drop').forEach(item => {
    const toggle = $('.drop-toggle', item);
    const set = open => { item.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => { item.classList.remove('is-closed'); set(!item.classList.contains('is-open')); });
    item.addEventListener('keydown', e => { if (e.key === 'Escape') { set(false); item.classList.add('is-closed'); toggle.focus(); } });
    item.addEventListener('focusout', e => { if (!item.contains(e.relatedTarget)) { set(false); item.classList.remove('is-closed'); } });
    item.addEventListener('mouseleave', () => item.classList.remove('is-closed'));
    document.addEventListener('click', e => { if (!item.contains(e.target)) set(false); });
  });

  /* Dialogs, drawer */
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  const drawer = $('#drawer');
  $('[data-open="drawer"]')?.addEventListener('click', () => drawer.showModal());
  matchMedia('(min-width: 1100px)').addEventListener('change', e => { if (e.matches) drawer.close(); });

  /* Lightbox: steps through the photos currently visible */
  const box = $('#lightbox');
  let shots = [], current = 0;
  const boxImg = $('img', box);
  const show = i => {
    current = (i + shots.length) % shots.length;
    $('.lightbox__error', box).hidden = true;
    boxImg.classList.add('is-loading');
    boxImg.src = shots[current].href;
    boxImg.alt = shots[current].dataset.caption;
    $('figcaption', box).textContent = `${shots[current].dataset.caption} (${current + 1} of ${shots.length})`;
  };
  boxImg.addEventListener('load', () => boxImg.classList.remove('is-loading'));
  boxImg.addEventListener('error', () => { boxImg.classList.remove('is-loading'); $('.lightbox__error', box).hidden = false; });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-lightbox]');
    if (!a || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    shots = $$('[data-lightbox]').filter(x => x.offsetParent !== null);
    show(shots.indexOf(a)); box.showModal();
  });
  $$('[data-step]', box).forEach(b => b.addEventListener('click', () => show(current + Number(b.dataset.step))));
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(current + 1); if (e.key === 'ArrowLeft') show(current - 1); });

  /* Video: loads only after a click */
  const videoModal = $('#videomodal');
  const frame = $('.videomodal__frame', videoModal);
  $$('[data-video]').forEach(btn => btn.addEventListener('click', () => {
    if (location.protocol === 'file:') { window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(btn.dataset.video)}`, '_blank', 'noopener'); return; }
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.video)}?autoplay=1&rel=0`;
    f.title = 'Hospital video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(f); videoModal.showModal();
  }));
  videoModal.addEventListener('close', () => frame.replaceChildren());

  /* Search, filters and load more */
  $$('[data-filterable]').forEach(root => {
    const items = $$('[data-item]', root).filter(el => !el.closest('.faq'));
    const input = $('[data-query]', root), select = $('[data-select]', root), chips = $$('[data-chip]', root);
    const count = $('[data-count]', root), empty = $('[data-empty]', root), more = $('[data-more]', root);
    const size = Number(root.dataset.page) || Infinity;
    let limit = size, group = '';
    const apply = () => {
      const q = (input?.value || '').trim().toLowerCase();
      const match = items.filter(el => (!group || el.dataset.group.split(' ').includes(group)) && (!q || el.dataset.search.includes(q)));
      items.forEach(el => { el.hidden = true; });
      match.slice(0, limit).forEach(el => { el.hidden = false; });
      if (count) count.textContent = match.length ? `Showing ${Math.min(limit, match.length)} of ${match.length}` : '';
      if (empty) empty.hidden = match.length > 0;
      if (more) more.hidden = match.length <= limit;
    };
    input?.addEventListener('input', () => { limit = size; apply(); });
    select?.addEventListener('change', () => { group = select.value; limit = size; apply(); });
    chips.forEach(c => c.addEventListener('click', () => { group = c.dataset.chip; limit = size; chips.forEach(x => x.setAttribute('aria-pressed', String(x === c))); apply(); }));
    more?.addEventListener('click', () => { limit += size; apply(); });
    $('[data-reset]', root)?.addEventListener('click', () => { if (input) input.value = ''; if (select) select.value = ''; group = ''; limit = size; chips.forEach(x => x.setAttribute('aria-pressed', String(!x.dataset.chip))); apply(); });
    apply();
  });

  /* FAQ search */
  const faqInput = $('[data-faq-query]');
  faqInput?.addEventListener('input', () => {
    const q = faqInput.value.trim().toLowerCase();
    let total = 0;
    $$('.faq-group').forEach(g => {
      let n = 0;
      $$('.faq__item', g).forEach(d => { const hit = !q || d.textContent.toLowerCase().includes(q); d.hidden = !hit; d.open = Boolean(q) && hit; if (hit) n++; });
      g.hidden = !n; total += n;
    });
    $('[data-faq-page] [data-empty]').hidden = total > 0;
  });

  $('[data-print]')?.addEventListener('click', () => print());

  /* Sliders */
  const docEl = $('.doc-swiper');
  if (docEl) {
    if ($$('.swiper-slide', docEl).length < 2) docEl.classList.add('is-single');
    else if (window.Swiper) {
      $('.swiper-controls', docEl).hidden = false;
      new Swiper(docEl, { slidesPerView: 1, spaceBetween: 20, watchOverflow: true, navigation: { prevEl: '.doc-prev', nextEl: '.doc-next' }, pagination: { el: '.doc-dots', clickable: true }, breakpoints: { 768: { slidesPerView: 2 }, 1100: { slidesPerView: 3 } } });
    }
  }
  if ($('.story-swiper') && window.Swiper) new Swiper('.story-swiper', { autoHeight: true, navigation: { prevEl: '.story-prev', nextEl: '.story-next' } });

  /* Motion: content stays visible if GSAP is unavailable */
  function heroIntro() {
    if (reduced || !window.gsap || scrollY > 200) return;
    const text = $$('[data-hero]').length ? $$('[data-hero]') : $$('main > section:first-of-type h1, main > section:first-of-type h1 ~ *, main > section:first-of-type .eyebrow');
    if (text.length) gsap.from(text, { y: 20, autoAlpha: 0, duration: .7, stagger: .08, ease: 'power3.out', clearProps: 'all' });
    const pic = $('.hero__media picture') || $('main > section:first-of-type figure');
    if (pic) gsap.fromTo(pic, { clipPath: 'inset(0 0 0 14%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1, ease: 'power3.out', clearProps: 'clipPath' });
    if ($('.ecg path')) gsap.fromTo('.ecg path', { strokeDasharray: 2600, strokeDashoffset: 2600 }, { strokeDashoffset: 0, duration: 2.4, ease: 'none' });
  }
  if (!reduced && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    $$('[data-reveal]').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      gsap.set(el, { y: 24, opacity: 0 });
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { y: 0, opacity: 1, duration: .65, ease: 'power2.out', clearProps: 'transform,opacity' }) });
    });
    if ($('.parallax')) gsap.matchMedia().add('(min-width: 992px)', () => { gsap.fromTo('.parallax', { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: '.fertility', scrub: true } }); });
    addEventListener('load', () => ScrollTrigger.refresh());
  }
})();

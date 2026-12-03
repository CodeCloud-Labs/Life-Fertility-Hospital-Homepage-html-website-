/* Sticky "On this page" bar for long pages: jump links, active section and reading progress. */
(() => {
  'use strict';
  const main = document.getElementById('main');
  if (!main) return;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const heads = $$('h2', main).filter(h => h.closest('main > section, main > article') && !h.closest('.cta, [hidden], dialog, form') && !h.classList.contains('visually-hidden') && h.textContent.trim().length > 2);
  if (heads.length < 3) return;
  const used = new Set();
  const items = heads.map(h => {
    let id = h.id || (h.closest('section') || {}).id;
    if (!id || used.has(id)) { id = h.textContent.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'section'; let n = 2, base = id; while (used.has(id) || (document.getElementById(id) && document.getElementById(id) !== h)) id = `${base}-${n++}`; if (!h.id) h.id = id; }
    used.add(id);
    return { id, h, label: h.textContent.replace(/\s+/g, ' ').trim() };
  });
  const nav = document.createElement('nav');
  nav.className = 'toc';
  nav.setAttribute('aria-label', 'On this page');
  nav.innerHTML = `<div class="container-xxl toc__in"><span class="toc__lbl"><i class="fa-solid fa-list-ul" aria-hidden="true"></i> On this page</span><div class="toc__scroll"><ol class="toc__list">${items.map(i => `<li><a href="#${i.id}">${i.label.replace(/</g, '&lt;')}</a></li>`).join('')}</ol></div></div><span class="toc__bar" aria-hidden="true"></span>`;
  const art = main.querySelector(':scope > article .article__head'); (art || main.firstElementChild).after(nav);
  const header = document.querySelector('.header');
  const setTop = () => { const h = header ? Math.round(header.getBoundingClientRect().height) : 0; document.documentElement.style.setProperty('--header-h', h + 'px'); };
  setTop(); addEventListener('resize', setTop);
  const links = $$('a', nav), list = nav.querySelector('.toc__scroll'), bar = nav.querySelector('.toc__bar');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mark = id => {
    links.forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('is-active', on); if (on) { a.setAttribute('aria-current', 'location'); list.scrollTo({ left: a.offsetLeft - list.clientWidth / 2 + a.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); });
  };
  const spy = () => {
    const line = innerHeight * .32;
    let cur = null;
    items.forEach(i => { if (i.h.getBoundingClientRect().top < line) cur = i; });
    if (cur && cur.id !== spy.last) { spy.last = cur.id; mark(cur.id); }
    if (!cur && spy.last) { spy.last = null; links.forEach(a => a.classList.remove('is-active')); }
    const r = main.getBoundingClientRect();
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)))})`;
  };
  let tick = false;
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; spy(); }); } }, { passive: true });
  spy();
  nav.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    const t = document.getElementById(a.getAttribute('href').slice(1));
    t.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
})();

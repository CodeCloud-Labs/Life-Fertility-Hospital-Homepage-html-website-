/* FAQ search helpers: popular-question chips, ?q= links, result count, highlighting, "/" shortcut.
   On the home page it sends the question box to the FAQ page. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const input = $('[data-faq-query]');

  const home = $('[data-home-faq]');
  if (home) {
    home.addEventListener('submit', e => { e.preventDefault(); const q = home.querySelector('input').value.trim(); location.href = 'faqs.html' + (q ? '?q=' + encodeURIComponent(q) : ''); });
  }
  if (!input) return;

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const count = $('[data-faq-count]');
  const marks = () => {
    const q = input.value.trim();
    const re = q ? new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig') : null;
    let shown = 0;
    $$('.faq__item').forEach(d => {
      const s = d.querySelector('summary');
      if (!s.dataset.t) s.dataset.t = s.textContent;
      s.innerHTML = re ? esc(s.dataset.t).replace(re, '<mark>$1</mark>') : esc(s.dataset.t);
      if (!d.hidden) shown++;
    });
    if (count) count.textContent = q ? (shown ? `${shown} answer${shown > 1 ? 's' : ''} for “${q}”` : '') : '';
    $$('[data-faq-chip]').forEach(b => b.classList.toggle('is-on', q && b.dataset.faqChip.toLowerCase() === q.toLowerCase()));
  };
  const run = q => { input.value = q; input.dispatchEvent(new Event('input', { bubbles: true })); };
  input.addEventListener('input', () => setTimeout(marks, 0));
  $$('[data-faq-chip]').forEach(b => b.addEventListener('click', () => {
    const on = b.classList.contains('is-on');
    run(on ? '' : b.dataset.faqChip);
    const first = $('.faq__item:not([hidden])');
    if (!on && first) first.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  }));
  const q = new URLSearchParams(location.search).get('q');
  if (q) setTimeout(() => run(q.slice(0, 60)), 50);
  document.addEventListener('keydown', e => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); } });
})();

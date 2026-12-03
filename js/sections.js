/* Phone layout helper: tap-to-open footer groups. */
(() => {
  'use strict';
  const phone = window.matchMedia('(max-width: 767.98px)');
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* Footer link groups */
  const groups = $$('.footer .row > nav').map((nav, i) => {
    const heading = nav.querySelector('h2');
    const list = nav.querySelector('ul');
    if (!heading || !list) return null;
    list.id = list.id || `footer-group-${i + 1}`;
    return { nav, heading, list, title: heading.textContent.trim() };
  }).filter(Boolean);

  const layout = () => groups.forEach(({ nav, heading, list, title }) => {
    if (!phone.matches) { heading.textContent = title; nav.classList.remove('is-closed'); return; }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'footer__toggle';
    button.textContent = title;
    button.setAttribute('aria-controls', list.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const closed = nav.classList.toggle('is-closed');
      button.setAttribute('aria-expanded', String(!closed));
    });
    heading.replaceChildren(button);
    nav.classList.add('is-closed');
  });
  layout();
  phone.addEventListener('change', () => { layout(); if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
})();

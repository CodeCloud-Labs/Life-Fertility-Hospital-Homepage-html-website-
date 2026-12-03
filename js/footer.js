/* Footer: social icons from social-config.js (only real links), back-to-top. */
(() => {
  'use strict';
  const S = window.SITE_SOCIAL || {};
  const defs = { facebook: ['fa-brands fa-facebook-f', 'Facebook'], instagram: ['fa-brands fa-instagram', 'Instagram'], youtube: ['fa-brands fa-youtube', 'YouTube'], x: ['fa-brands fa-x-twitter', 'X'], linkedin: ['fa-brands fa-linkedin-in', 'LinkedIn'] };
  const box = document.querySelector('[data-social]');
  if (box) {
    const on = Object.keys(defs).filter(k => /^https:\/\//.test(S[k] || ''));
    if (on.length) box.innerHTML = '<span class="fsoc__t">Follow us</span><ul>' + on.map(k => `<li><a href="${S[k]}" target="_blank" rel="noopener" aria-label="${defs[k][1]}"><i class="${defs[k][0]}" aria-hidden="true"></i></a></li>`).join('') + '</ul>';
    else box.remove();
  }
  const top = document.querySelector('[data-top]');
  if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
})();

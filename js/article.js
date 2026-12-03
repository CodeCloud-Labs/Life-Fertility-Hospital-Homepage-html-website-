/* Article pages: reading time, share bar, heading reveal. Runs before toc.js builds its menu. */
(() => {
  'use strict';
  const art = document.querySelector('main > article.article');
  if (!art) return;
  const body = art.querySelector('.article__body'), head = art.querySelector('.article__head');
  if (!body || !head) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const words = (body.textContent.match(/\S+/g) || []).length;
  const mins = Math.max(1, Math.round(words / 200));
  const meta = head.querySelector('.meta');
  const chip = document.createElement('p');
  chip.className = 'a-read';
  chip.innerHTML = `<span><i class="fa-regular fa-clock" aria-hidden="true"></i> ${mins} min read</span><span><i class="fa-solid fa-book-open" aria-hidden="true"></i> ${words} words</span>`;
  (meta || head.lastElementChild).before(chip);

  const url = location.protocol === 'file:' ? (document.querySelector('link[rel=canonical]') || {}).href || location.href : location.href.split('#')[0];
  const title = (head.querySelector('h1') || document.querySelector('h1')).textContent.trim();
  const bar = document.createElement('aside');
  bar.className = 'a-share';
  bar.setAttribute('aria-label', 'Share this article');
  bar.innerHTML = `<span class="a-share__lbl">Share this article</span><div class="a-share__btns">
    <a class="a-btn a-btn--wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(title + ' - ' + url)}"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i><span>WhatsApp</span></a>
    <button type="button" class="a-btn" data-copy><i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copy link</span></button>
    ${navigator.share ? '<button type="button" class="a-btn" data-native><i class="fa-solid fa-share-nodes" aria-hidden="true"></i><span>Share</span></button>' : ''}
  </div><span class="a-share__ok" role="status" aria-live="polite"></span>`;
  body.after(bar);
  const ok = bar.querySelector('.a-share__ok');
  const say = t => { ok.textContent = t; ok.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => ok.classList.remove('on'), 2200); };
  bar.addEventListener('click', async e => {
    if (e.target.closest('[data-copy]')) {
      try { await navigator.clipboard.writeText(url); say('Link copied'); }
      catch (_) { const i = document.createElement('input'); i.value = url; document.body.append(i); i.select(); try { document.execCommand('copy'); say('Link copied'); } catch (__) { say('Press Ctrl+C to copy'); } i.remove(); }
    }
    if (e.target.closest('[data-native]')) { try { await navigator.share({ title, url }); } catch (_) {} }
  });

  const items = [...body.children].filter(el => el.matches('h2, p, ul, ol, .disclaimer, blockquote'));
  if (calm || !('IntersectionObserver' in window)) return;
  items.forEach((el, i) => { el.classList.add('a-rise'); el.style.setProperty('--d', (i % 3) * 60 + 'ms'); });
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => io.observe(el));
})();

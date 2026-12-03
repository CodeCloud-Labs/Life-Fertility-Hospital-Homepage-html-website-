/* "Your IVF journey": turns <ol data-journey> into a clickable stepper. The original list stays in the page as the no-JS fallback. */
(() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('ol[data-journey]').forEach(ol => {
    const steps = [...ol.children].map(li => ({ t: li.querySelector('h3').textContent.trim(), d: li.querySelector('p').textContent.trim() }));
    if (steps.length < 2) return;
    const n = steps.length, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const w = document.createElement('div');
    w.className = 'jr';
    w.innerHTML = `<div class="jr__track" role="tablist" aria-label="Stages of one IVF cycle"><span class="jr__line" aria-hidden="true"><i></i></span>${steps.map((s, i) =>
      `<button type="button" class="jr__node" role="tab" id="jr-t${i}" aria-controls="jr-p" aria-selected="false" tabindex="-1"><b>${i + 1}</b><span>${esc(s.t)}</span></button>`).join('')}</div>
      <div class="jr__panel" id="jr-p" role="tabpanel" aria-live="polite"><div class="jr__card"><p class="jr__step"></p><h3></h3><p class="jr__txt"></p></div>
      <div class="jr__nav"><button type="button" class="jr__go" data-dir="-1"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Previous</button><span class="jr__count" aria-hidden="true"></span><button type="button" class="jr__go jr__go--next" data-dir="1">Next <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></div></div>
      <p class="jr__note">This is a general guide. Your doctor will plan your own cycle and timings with you. <a href="book-appointment.html">Request an appointment</a></p>`;
    ol.classList.add('is-enhanced');
    ol.after(w);
    const nodes = [...w.querySelectorAll('.jr__node')], fill = w.querySelector('.jr__line i'), card = w.querySelector('.jr__card');
    const [stepEl, h, txt] = [card.children[0], card.children[1], card.children[2]];
    const prev = w.querySelector('[data-dir="-1"]'), next = w.querySelector('[data-dir="1"]'), count = w.querySelector('.jr__count');
    let cur = -1;
    const show = (i, focus) => {
      i = Math.max(0, Math.min(n - 1, i));
      const first = cur < 0, dir = i >= cur ? 1 : -1;
      cur = i;
      nodes.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; b.classList.toggle('is-done', k < i); b.classList.toggle('is-on', k === i); });
      w.style.setProperty('--p', n > 1 ? i / (n - 1) : 0);
      w.setAttribute('aria-labelledby', 'jr-t' + i);
      document.getElementById('jr-p').setAttribute('aria-labelledby', 'jr-t' + i);
      const paint = () => { stepEl.textContent = `Stage ${i + 1} of ${n}`; h.textContent = steps[i].t; txt.textContent = steps[i].d; count.textContent = `${i + 1} / ${n}`; };
      prev.disabled = i === 0; next.disabled = i === n - 1;
      if (first || calm) paint();
      else { card.style.setProperty('--dx', 16 * dir + 'px'); card.classList.remove('swap'); void card.offsetWidth; paint(); card.classList.add('swap'); }
      const tr = nodes[i].parentElement; if (tr.scrollWidth > tr.clientWidth) tr.scrollTo({ left: nodes[i].offsetLeft - tr.clientWidth / 2 + nodes[i].clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
      if (focus) nodes[i].focus({ preventScroll: true });
    };
    nodes.forEach((b, i) => b.addEventListener('click', () => show(i)));
    w.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); show(cur + k, true); }
      else if (e.key === 'Home') { e.preventDefault(); show(0, true); }
      else if (e.key === 'End') { e.preventDefault(); show(n - 1, true); }
    });
    prev.addEventListener('click', () => show(cur - 1));
    next.addEventListener('click', () => show(cur + 1));
    show(0);
    if (!calm && 'IntersectionObserver' in window) {   // gentle intro: the line draws once when it scrolls into view
      w.classList.add('jr--wait');
      new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { w.classList.remove('jr--wait'); io.disconnect(); } }, { threshold: .35 }).observe(w);
    }
  });
})();

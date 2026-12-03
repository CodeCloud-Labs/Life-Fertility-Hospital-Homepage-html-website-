/* Quick enquiry: a side tab (desktop) and dock button (phone) open a short enquiry form in a modal.
   The form engine and its styles load the first time the modal is opened. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const WA = '919196496866';
  let dialog = null, loading = null;

  const need = (tag, attr, url) => new Promise((ok, fail) => {
    if ($(`${tag}[${attr}*="${url}"]`)) return ok();
    const n = document.createElement(tag);
    if (tag === 'link') { n.rel = 'stylesheet'; n.href = url; } else { n.src = url; }
    n.onload = ok; n.onerror = fail;
    document.head.append(n);
  });
  const engine = () => loading || (loading = Promise.all([
    need('link', 'href', 'css/forms.css'),
    need('script', 'src', 'js/ui-forms.js').then(() => need('script', 'src', 'js/forms.js'))
  ]));

  const field = (id, label, control, opts = {}) =>
    `<div class="field${opts.full ? ' field--full' : ''}"><label for="q-${id}">${label} ${opts.opt ? '<span class="opt">optional</span>' : '<b class="req" aria-hidden="true">*</b>'}</label>${control}${opts.hint ? `<p class="hint">${opts.hint}</p>` : ''}<p class="error" data-err="${id}" aria-live="polite"></p></div>`;
  const input = (id, type, icon, attrs) => `<div class="ctl"><i class="fa-solid fa-${icon} ctl__ico" aria-hidden="true"></i><input type="${type}" id="q-${id}" name="${id}" ${attrs}></div>`;
  const topics = ['IVF & Fertility', 'Pregnancy & Maternity', 'Gynaecology', 'Laparoscopy', 'Other departments', 'Appointment or timings', 'Something else'];

  const build = () => {
    const d = document.createElement('dialog');
    d.className = 'enq';
    d.setAttribute('aria-labelledby', 'enq-title');
    d.innerHTML = `
      <div class="enq__card">
        <button type="button" class="enq__close" data-enq-close aria-label="Close enquiry form"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        <header class="enq__head"><img src="images/logo.png" width="44" height="44" alt=""><div><p class="eyebrow">Quick enquiry</p><h2 id="enq-title">How can we help?</h2></div></header>
        <p class="enq__sub">Tell us what you need. Our team replies during hospital hours (Mon–Sat 9 AM–9 PM, Sun 9 AM–5 PM).</p>
        <div class="enq__body">
          <form class="form form--pro form--modal" method="post" action="#" data-form="enquiry" data-mode="whatsapp" data-wa="${WA}" data-email-optional="1" novalidate>
            ${field('name', 'Full name', input('name', 'text', 'user', 'autocomplete="name" required maxlength="80" placeholder="Your name"'))}
            <div class="field"><label for="q-phone">Mobile number <b class="req" aria-hidden="true">*</b></label><div class="ctl ctl--prefix"><span class="ctl__prefix" aria-hidden="true">+91</span><input type="tel" id="q-phone" name="phone" autocomplete="tel-national" inputmode="numeric" placeholder="98765 43210" maxlength="14" required></div><p class="error" data-err="phone" aria-live="polite"></p></div>
            ${field('email', 'Email address', input('email', 'email', 'envelope', 'autocomplete="email" inputmode="email" placeholder="you@example.com" maxlength="120" autocapitalize="none" spellcheck="false"'), { full: true, opt: true })}
            ${field('subject', 'Enquiry about', `<div class="ctl"><select id="q-subject" name="subject" required><option value="">Select a topic</option>${topics.map(t => `<option value="${t}">${t.replace('&', '&amp;')}</option>`).join('')}</select></div>`, { full: true })}
            ${field('message', 'Message', '<textarea id="q-message" name="message" rows="3" required maxlength="500" data-counter placeholder="Write your message"></textarea>', { full: true, hint: 'Please do not include medical reports or sensitive health details.' })}
            <div class="field field--full field--consent"><label class="check" for="q-consent"><input type="checkbox" value="yes" required id="q-consent" name="consent"><span>I agree that the hospital may use these details to contact me, as described in the <a href="privacy-policy.html">Privacy Policy</a>.</span></label><p class="error" data-err="consent" aria-live="polite"></p></div>
            <div class="form__submit field--full"><button class="btn btn--primary btn--lg" type="submit"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> <span class="btn__label">Send enquiry</span></button><p class="form__note"><i class="fa-solid fa-lock" aria-hidden="true"></i> Your enquiry opens in WhatsApp for you to send. Nothing is sent until you press send there.</p><div class="form__status" role="status" aria-live="polite"></div></div>
          </form>
          <div class="thanks" hidden tabindex="-1" aria-labelledby="thanks-title"></div>
        </div>
        <footer class="enq__alt"><span>Prefer to talk?</span><a href="tel:+918065489791"><i class="fa-solid fa-phone" aria-hidden="true"></i> 080654 89791</a><a href="https://wa.me/${WA}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp</a></footer>
      </div>`;
    document.body.append(d);
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-enq-close]')) d.close(); });
    d.addEventListener('close', () => { document.documentElement.classList.remove('sheet-lock'); (d._from || document.body).focus?.(); });
    return d;
  };

  const open = async trigger => {
    try { await engine(); } catch (e) { location.href = 'contact-us.html#enquiry'; return; }
    if (!dialog) {
      dialog = build();
      window.enhanceFormControls(dialog);
      window.setupHospitalForm($('form', dialog));
    }
    dialog._from = trigger;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('sheet-lock');
    setTimeout(() => $('input[name="name"]', dialog)?.focus(), 60);
  };

  /* triggers: side tab, dock button, and anything marked data-enquiry */
  const tab = document.createElement('button');
  tab.type = 'button'; tab.className = 'enq-tab'; tab.setAttribute('data-enquiry', '');
  tab.innerHTML = '<i class="fa-regular fa-comments" aria-hidden="true"></i><span>Enquiry</span>';
  document.body.append(tab);
  const dock = $('.assist');
  if (dock) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'assist__enq'; b.setAttribute('data-enquiry', '');
    b.innerHTML = '<i class="fa-regular fa-comments" aria-hidden="true"></i><span>Enquiry</span>';
    dock.insertBefore(b, $('.assist__main', dock));
  }
  document.addEventListener('click', e => { const t = e.target.closest('[data-enquiry]'); if (t) { e.preventDefault(); open(t); } });
  if (location.hash === '#enquiry-modal') open(tab);
})();

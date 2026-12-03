/* Contact and appointment forms: field checks, e-mail checks, and a thank-you panel.
   Nothing is sent by this site. The thank-you panel hands the ready message to WhatsApp, where the visitor presses send. */
(() => {
  'use strict';
  const setup = form => {
  if (form.dataset.ready) return;
  form.dataset.ready = '1';
  const f = form.elements;
  const type = form.dataset.form;
  const appt = type === 'appointment';
  const status = form.querySelector('.form__status');
  const thanks = form.parentElement.querySelector('.thanks');
  const submitBtn = form.querySelector('button[type="submit"]');
  const submitLabel = submitBtn.querySelector('.btn__label');
  const label0 = submitLabel.textContent;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const query = new URLSearchParams(location.search);

  /* ---------- e-mail knowledge ---------- */
  const COMMON = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'icloud.com', 'rediffmail.com', 'live.com', 'proton.me', 'protonmail.com'];
  const DISPOSABLE = ['mailinator.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com', 'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'throwawaymail.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com'];
  const lev = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const suggest = domain => {
    if (COMMON.includes(domain)) return '';
    let best = '', score = 3;
    COMMON.forEach(c => { const s = lev(domain, c); if (s < score && s <= 2 && Math.abs(domain.length - c.length) <= 2) { best = c; score = s; } });
    return best;
  };
  const LOCAL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
  const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const emailCheck = raw => {
    const v = raw.trim();
    if (!v) return 'Enter your email address.';
    if (v.length > 120) return 'That email address is too long.';
    if (/\s/.test(v)) return 'An email address cannot contain spaces.';
    const at = v.split('@');
    if (at.length !== 2) return at.length < 2 ? 'Add the @ sign, for example name@gmail.com.' : 'Use only one @ sign.';
    const [local, domain0] = at, domain = domain0.toLowerCase();
    if (!local) return 'Add the part before the @ sign.';
    if (local.length > 64 || !LOCAL.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return 'The part before the @ sign has a character that is not allowed.';
    if (!domain.includes('.')) return 'Add a domain ending, for example gmail.com.';
    const parts = domain.split('.');
    if (!parts.every(p => LABEL.test(p))) return 'The part after the @ sign is not valid.';
    if (!/^[a-z]{2,24}$/.test(parts[parts.length - 1])) return 'The domain ending (for example .com or .in) is not valid.';
    if (DISPOSABLE.includes(domain)) return 'Please use a permanent email address, not a temporary one.';
    const s = suggest(domain);
    if (s) return { msg: `Did you mean ${local}@${s}?`, fix: `${local}@${s}` };
    return '';
  };
  /* The domain must be able to receive mail (MX or address record), checked with Google Public DNS over HTTPS.
     If the lookup cannot run (offline, blocked) the address is accepted, so a visitor is never turned away by our check. */
  const dns = new Map();
  const lookup = (domain, kind) => fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${kind}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(4000) }).then(r => r.json());
  const domainState = domain => {
    domain = domain.toLowerCase();
    if (COMMON.includes(domain)) return Promise.resolve('ok');
    if (!dns.has(domain)) {
      dns.set(domain, (async () => {
        try {
          const mx = await lookup(domain, 'MX');
          if (mx.Status === 3) return 'bad';
          if ((mx.Answer || []).some(a => a.type === 15)) return 'ok';
          const a = await lookup(domain, 'A');
          return a.Status === 3 || !(a.Answer || []).length ? 'bad' : 'ok';
        } catch (e) { return 'unknown'; }
      })());
    }
    return dns.get(domain);
  };

  /* ---------- prefill and dependent fields ---------- */
  const closing = () => (f.date.value && new Date(f.date.value + 'T12:00').getDay() === 0 ? '17:00' : '21:00');
  const syncDoctors = () => {
    const dept = f.department.value;
    [...f.doctor.options].slice(1).forEach(o => { const ok = !dept || o.dataset.departments.split(' ').includes(dept); o.hidden = o.disabled = !ok; if (!ok && o.selected) f.doctor.value = ''; });
  };
  if (appt) {
    const today = new Date();
    f.date.min = iso(today);
    f.date.max = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 90, 12));
    const pick = (select, value) => { if ([...select.options].some(o => o.value === value)) select.value = value; };
    pick(f.department, query.get('department') || '');
    pick(f.doctor, query.get('doctor') || '');
    if (f.doctor.value && !f.department.value) f.department.value = f.doctor.selectedOptions[0].dataset.departments.split(' ')[0];
    f.department.addEventListener('change', syncDoctors);
    f.doctor.addEventListener('change', () => { const o = f.doctor.selectedOptions[0]; if (o.value && !f.department.value) { f.department.value = o.dataset.departments.split(' ')[0]; syncDoctors(); } });
    syncDoctors();
  } else if (query.get('subject')) f.subject.value = query.get('subject').slice(0, 120);

  /* ---------- rules (in page order) ---------- */
  const digits = v => {
    let d = v.replace(/\D/g, '');
    if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d;
  };
  const prettyPhone = d => (d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5, 10)}` : d);
  const val = n => {
    if (n === 'consent') return f.consent.checked ? 'yes' : '';
    if (n === 'patient') return f.patient.value;
    return f[n].value.trim();
  };
  const textLen = (v, min, max, msg) => (v.length >= min && v.length <= max ? '' : msg);
  const rules = {
    name: v => (/^\p{L}[\p{L}\p{M} .'-]{1,79}$/u.test(v) && (v.match(/\p{L}/gu) || []).length >= 2 ? '' : 'Enter your name using letters only (2 to 80 characters).'),
    phone: v => {
      const d = digits(v);
      if (!d) return 'Enter your mobile number.';
      if (d.length !== 10) return 'A mobile number has 10 digits.';
      if (!/^[6-9]/.test(d)) return 'An Indian mobile number starts with 6, 7, 8 or 9.';
      if (/^(\d)\1{9}$/.test(d) || d === '1234567890' || d === '9876543210') return 'Please enter your real mobile number.';
      return '';
    },
    email: v => (!v && (appt || form.dataset.emailOptional) ? '' : emailCheck(v)),
    ...(!appt ? {
      subject: v => (f.subject.tagName === 'SELECT' ? (v ? '' : 'Choose what your enquiry is about.') : textLen(v, 3, 120, 'Enter a subject (3 to 120 characters).')),
      message: v => (v.length < 10 ? 'Write a few words so we can help (at least 10 characters).' : v.length > 1000 ? 'Please keep the message under 1000 characters.' : '')
    } : {
      patient: v => (v ? '' : 'Tell us if you are a new or existing patient.'),
      department: v => (v ? '' : 'Choose a department.'),
      date: v => (!v ? 'Choose a date.' : v < f.date.min ? 'Choose today or a later date.' : v > f.date.max ? 'Choose a date within the next 90 days.' : ''),
      time: v => {
        if (!v) return 'Choose a time.';
        const c = closing();
        if (v < '09:00' || v >= c) return `Choose a time between 9:00 AM and ${c === '17:00' ? '5:00 PM' : '9:00 PM'} for that day.`;
        const now = new Date();
        return f.date.value === iso(now) && v <= `${pad(now.getHours())}:${pad(now.getMinutes())}` ? 'That time has passed today. Choose a later time.' : '';
      },
      reason: v => (v.length > 300 ? 'Please keep this under 300 characters.' : '')
    }),
    consent: v => (v ? '' : 'Please tick the box so we may contact you.')
  };
  const order = Object.keys(rules);
  const nodes = n => (f[n] instanceof RadioNodeList ? [...f[n]] : [f[n]]);
  const host = n => (n === 'patient' ? form.querySelector('.seg') : f[n].closest('.field'));
  const outOf = n => form.querySelector(`[data-err="${n}"]`);

  const setError = (n, res) => {
    const msg = typeof res === 'object' ? res.msg : res;
    nodes(n).forEach(el => el.setAttribute('aria-invalid', String(Boolean(msg))));
    const out = outOf(n);
    out.replaceChildren();
    if (msg) {
      out.append(Object.assign(document.createElement('i'), { className: 'fa-solid fa-circle-exclamation' }), ' ', msg);
      if (typeof res === 'object' && res.fix) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fix', textContent: 'Use it' });
        b.addEventListener('click', () => { f[n].value = res.fix; check(n); verifyEmail(true); f[n].focus(); });
        out.append(' ', b);
      }
    }
    if (!msg && status.classList.contains('is-error') && !form.querySelector('.is-invalid')) say('');
    const h = host(n);
    if (h) { h.classList.toggle('is-invalid', Boolean(msg)); h.classList.toggle('is-valid', !msg && touched.has(n) && Boolean(val(n))); }
    return !msg;
  };
  const touched = new Set();
  const check = n => setError(n, rules[n](val(n)));

  /* e-mail: format first, then the domain */
  let emailRun = 0;
  const verifyEmail = async show => {
    const v = val('email');
    const run = ++emailRun;
    const first = rules.email(v);
    if (first || !v) { if (show) setError('email', first); return !first; }
    const hostEl = host('email');
    hostEl.classList.add('is-checking');
    const state = await domainState(v.split('@')[1]);
    if (run !== emailRun) return state !== 'bad';
    hostEl.classList.remove('is-checking');
    if (state === 'bad') { setError('email', 'We could not find a mail service at that domain. Please check the spelling.'); return false; }
    setError('email', '');
    hostEl.classList.toggle('is-verified', true);
    return true;
  };

  /* wiring: validate on leaving a field, then live while fixing */
  order.forEach(n => nodes(n).forEach(el => {
    const real = el.closest('.cs') ? el.closest('.cs').querySelector('.cs__btn') : el;
    const done = () => { touched.add(n); (n === 'email' ? verifyEmail(true) : check(n)); };
    el.addEventListener('change', done);
    if (el.type === 'radio' || el.type === 'checkbox') return;
    real.addEventListener('blur', () => { if (el.closest('.cs') && el.closest('.cs').classList.contains('is-open')) return; if (val(n) || touched.has(n)) { touched.add(n); n === 'email' ? verifyEmail(true) : check(n); } });
    el.addEventListener('input', () => {
      form.querySelector('.is-verified') && host('email').classList.remove('is-verified');
      if (touched.has(n) || host(n).classList.contains('is-invalid')) { n === 'email' ? setError('email', rules.email(val('email'))) : check(n); }
    });
  }));
  /* mobile number: digits only, grouped as 98765 43210 */
  f.phone.addEventListener('input', () => {
    const d = digits(f.phone.value).slice(0, 10);
    const pretty = prettyPhone(d);
    if (f.phone.value !== pretty) f.phone.value = pretty;
  });
  f.email.addEventListener('input', () => { if (f.email.value !== f.email.value.trimStart()) f.email.value = f.email.value.trimStart(); });

  /* ---------- message, thank-you, WhatsApp ---------- */
  const say = (text, kind = '') => { status.className = 'form__status' + (kind ? ' is-' + kind : ''); status.textContent = text; };
  const picked = n => (f[n].value ? f[n].selectedOptions[0].textContent.trim() : '');
  const pretty = () => {
    const d = new Date(f.date.value + 'T12:00');
    const [h, m] = f.time.value.split(':').map(Number);
    return `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const rows = () => (!appt
    ? [['Name', val('name')], ['Mobile', '+91 ' + prettyPhone(digits(val('phone')))], ...(val('email') ? [['Email', val('email')]] : []), ['Subject', val('subject')], ['Message', val('message')]]
    : [['Patient', val('name')], ['Mobile', '+91 ' + prettyPhone(digits(val('phone')))], ...(val('email') ? [['Email', val('email')]] : []), ['Patient type', val('patient') === 'new' ? 'New patient' : 'Existing patient'], ['Department', picked('department')], ['Doctor', picked('doctor') || 'No preference'], ['Preferred time', pretty()], ...(val('reason') ? [['Reason', val('reason')]] : [])]);
  const waText = () => `${appt ? 'Appointment request' : 'Enquiry from website'}\n` + rows().map(([k, v]) => `${k}: ${v}`).join('\n');
  const waUrl = () => `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(waText())}`;

  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const showThanks = () => {
    const first = val('name').split(/\s+/)[0];
    const appt = type === 'appointment';
    thanks.replaceChildren();
    const badge = make('div', 'thanks__badge'); badge.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
    const h = make('h2', '', `Thank you, ${first}!`); h.id = 'thanks-title';
    const lead = make('p', 'thanks__lead', appt ? 'Your appointment request is ready to send.' : 'Your enquiry is ready to send.');
    const steps = make('ol', 'thanks__steps');
    [['Press', ' Send on WhatsApp ', 'below. Your message opens already written.'], ['Tap send', ' in WhatsApp', ' to deliver it to our team.'], ['We reply', ' during hospital hours', appt ? ' to confirm a date and time. Your visit is confirmed only after you hear from us.' : ' with the answer.']]
      .forEach(([a, b, c]) => { const li = make('li'); li.append(make('strong', '', a), b.trim() ? document.createTextNode(b) : '', document.createTextNode(c)); steps.append(li); });
    const dl = make('dl', 'thanks__sum');
    rows().forEach(([k, v]) => { const row = make('div'); row.append(make('dt', '', k), make('dd', '', v)); dl.append(row); });
    const acts = make('div', 'thanks__actions');
    const wa = make('a', 'btn btn--primary btn--lg'); wa.href = waUrl(); wa.target = '_blank'; wa.rel = 'noopener';
    wa.innerHTML = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>Send on WhatsApp</span>';
    const call = make('a', 'btn btn--outline'); call.href = 'tel:+918065489791'; call.innerHTML = '<i class="fa-solid fa-phone" aria-hidden="true"></i> Call hospital';
    acts.append(wa, call);
    const more = make('div', 'thanks__more');
    const edit = make('button', 'linkbtn', 'Edit details'); edit.type = 'button';
    const again = make('button', 'linkbtn', appt ? 'Make another request' : 'Send another enquiry'); again.type = 'button';
    more.append(edit, make('span', '', '·'), again);
    if (appt) {
      const d = f.date.value.replace(/-/g, ''), t = f.time.value.replace(':', '') + '00';
      const end = new Date(`${f.date.value}T${f.time.value}`); end.setMinutes(end.getMinutes() + 30);
      const e = `${iso(end).replace(/-/g, '')}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lucknow Institute for Fertility and Endoscopy//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@lifehospitallko.in`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${d}T${t}`, `DTEND:${e}`,
        'SUMMARY:Appointment request (to be confirmed) - Lucknow Institute for Fertility & Endoscopy', 'LOCATION:1/628 Sector-J Jankipuram Lucknow 226021', 'DESCRIPTION:Preferred time only. The visit is confirmed after the hospital replies.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const cal = make('a', 'linkbtn'); cal.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); cal.download = 'appointment-request.ics';
      cal.innerHTML = '<i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> Add to calendar';
      more.append(make('span', '', '·'), cal);
    }
    const dlg = form.closest('dialog');
    if (dlg) { const close = make('button', 'linkbtn', 'Close'); close.type = 'button'; close.addEventListener('click', () => dlg.close()); more.append(make('span', '', '·'), close); }
    const note = make('p', 'thanks__note', 'Nothing has been sent yet. In an emergency call 112 or go to the nearest emergency department.');
    thanks.append(badge, h, lead, steps, dl, acts, more, note);
    edit.addEventListener('click', () => { thanks.hidden = true; form.hidden = false; (f.name).focus(); });
    again.addEventListener('click', () => {
      form.reset(); touched.clear();
      order.forEach(n => { setError(n, ''); const hh = host(n); hh && hh.classList.remove('is-valid', 'is-verified'); });
      if (appt) syncDoctors();
      thanks.hidden = true; form.hidden = false; say(''); f.name.focus();
    });
    form.hidden = true; thanks.hidden = false;
    thanks.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    thanks.focus({ preventScroll: true });
  };

  let busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    busy = true; submitBtn.disabled = true; submitBtn.classList.add('is-busy'); submitLabel.textContent = 'Checking…';
    say('');
    order.forEach(n => touched.add(n));
    let bad = order.filter(n => n !== 'email' && !check(n));
    if (!(await verifyEmail(true))) bad.push('email');
    busy = false; submitBtn.disabled = false; submitBtn.classList.remove('is-busy'); submitLabel.textContent = label0;
    if (bad.length) {
      bad = order.filter(n => bad.includes(n));
      say(`Please correct ${bad.length} highlighted field${bad.length > 1 ? 's' : ''}.`, 'error');
      const first = nodes(bad[0])[0];
      const target = first.closest('.cs') ? first.closest('.cs').querySelector('.cs__btn') : first;
      target.scrollIntoView({ block: 'center', behavior: 'smooth' }); target.focus({ preventScroll: true });
      return;
    }
    showThanks();
  });
  };
  const all = root => [...root.querySelectorAll('form[data-form]')].forEach(setup);
  window.setupHospitalForm = setup;
  all(document);
})();

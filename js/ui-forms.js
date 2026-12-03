/* Form controls: custom dropdown, calendar and time-slot picker.
   The native <select> / <input type="date|time"> stay in the page (hidden), so values, validation and
   forms.js keep working; this file only draws friendlier controls on top and keeps them in sync. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const sheet = window.matchMedia('(max-width: 575.98px)');
  const uid = (() => { let n = 0; return p => `${p}-${++n}`; })();
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
  const icon = n => `<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12) : null);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const nice = d => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };

  /* ---- one popover at a time, drawn as a bottom sheet on phones ---- */
  let current = null;
  const veil = el('div', 'pop-veil');
  veil.hidden = true;
  document.addEventListener('DOMContentLoaded', () => document.body.append(veil));
  if (document.readyState !== 'loading') document.body.append(veil);
  const closeCurrent = (refocus = false) => { if (current) current.close(refocus); };
  document.addEventListener('pointerdown', e => { if (current && !current.root.contains(e.target)) closeCurrent(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) { e.preventDefault(); closeCurrent(true); } });
  veil.addEventListener('click', () => closeCurrent(true));

  function popover(root, trigger, panel, onOpen) {
    const api = {
      root,
      open() {
        if (current && current !== api) current.close();
        current = api;
        panel.hidden = false;
        root.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        root.classList.remove('is-up');
        if (sheet.matches) { veil.hidden = false; document.documentElement.classList.add('sheet-lock'); }
        else {
          const r = trigger.getBoundingClientRect();
          const need = Math.min(panel.scrollHeight, 380) + 12;
          if (innerHeight - r.bottom < need && r.top > need) root.classList.add('is-up');
        }
        requestAnimationFrame(() => root.classList.add('is-shown'));
        onOpen && onOpen();
      },
      close(refocus) {
        if (current === api) current = null;
        root.classList.remove('is-shown');
        root.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        veil.hidden = true;
        document.documentElement.classList.remove('sheet-lock');
        panel.hidden = true;
        if (refocus) trigger.focus();
      },
      get isOpen() { return root.classList.contains('is-open'); }
    };
    root.addEventListener('focusout', e => { if (api.isOpen && !sheet.matches && e.relatedTarget && !root.contains(e.relatedTarget)) api.close(); });
    return api;
  }

  /* make the hidden native control report programmatic value changes back to the custom one */
  function watchValue(native, refresh) {
    const proto = Object.getPrototypeOf(native);
    const d = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(native, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); refresh(); } });
    native.addEventListener('change', refresh);
    native.form && native.form.addEventListener('reset', () => setTimeout(refresh));
  }
  const labelFor = native => {
    const own = native.id && $(`label[for="${native.id}"]`);
    if (own) { own.id = own.id || uid('lbl'); return { id: own.id, text: own.textContent.replace(/\*|optional/g, '').trim(), node: own }; }
    const wrap = native.closest('label');
    const text = wrap ? [...wrap.childNodes].filter(n => n !== native && !native.contains(n)).map(n => n.textContent).join(' ').trim() : '';
    return { id: '', text: text || native.getAttribute('aria-label') || 'Choose', node: null };
  };
  const mirrorInvalid = (native, target) => {
    const sync = () => target.classList.toggle('is-invalid', native.getAttribute('aria-invalid') === 'true');
    new MutationObserver(sync).observe(native, { attributes: true, attributeFilter: ['aria-invalid'] });
    sync();
  };
  const hideNative = n => { n.classList.add('cs__native'); n.tabIndex = -1; n.setAttribute('aria-hidden', 'true'); };

  /* ================= dropdown ================= */
  function dropdown(select) {
    if (select.dataset.cs || select.multiple) return;
    select.dataset.cs = '1';
    const lab = labelFor(select);
    const root = el('div', 'cs');
    select.before(root);
    root.append(select);
    hideNative(select);
    const btn = el('button', 'cs__btn');
    btn.type = 'button'; btn.id = uid('cs-btn');
    btn.setAttribute('role', 'combobox');
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    if (lab.id) btn.setAttribute('aria-labelledby', `${lab.id} ${btn.id}`); else btn.setAttribute('aria-label', lab.text);
    const dby = select.getAttribute('aria-describedby'); if (dby) btn.setAttribute('aria-describedby', dby);
    if (select.required) btn.setAttribute('aria-required', 'true');
    const val = el('span', 'cs__val');
    btn.append(val, el('span', 'cs__chev', icon('chevron-down')));
    const panel = el('div', 'cs__panel');
    panel.hidden = true;
    const head = el('div', 'cs__head', `<strong>${lab.text}</strong>`);
    const x = el('button', 'cs__x', icon('xmark')); x.type = 'button'; x.setAttribute('aria-label', 'Close');
    head.append(x);
    const list = el('ul', 'cs__list'); list.id = uid('cs-list'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', lab.text);
    panel.append(head, list);
    root.append(btn, panel);
    btn.setAttribute('aria-controls', list.id);
    if (lab.node) lab.node.addEventListener('click', e => { e.preventDefault(); btn.focus(); });
    mirrorInvalid(select, root);

    let items = [], active = -1, typed = '', typedAt = 0;
    const shown = () => select.selectedOptions[0];
    const paint = () => {
      const o = shown();
      const empty = !select.value;
      val.textContent = o ? o.textContent : '';
      root.classList.toggle('is-empty', empty);
    };
    const build = () => {
      list.replaceChildren();
      items = [];
      [...select.options].forEach(o => {
        if (o.hidden) return;
        if (!o.value && select.required) return;
        const li = el('li', 'cs__opt');
        li.id = uid('opt'); li.setAttribute('role', 'option'); li.dataset.value = o.value;
        li.setAttribute('aria-selected', String(o.selected));
        li.innerHTML = `<span>${o.textContent}</span>${icon('check')}`;
        if (o.disabled) { li.setAttribute('aria-disabled', 'true'); li.classList.add('is-disabled'); }
        if (!o.value) li.classList.add('is-none');
        li.addEventListener('click', () => { if (!o.disabled) choose(o.value); });
        list.append(li); items.push(li);
      });
    };
    const setActive = i => {
      if (!items.length) return;
      active = (i + items.length) % items.length;
      let guard = items.length;
      while (items[active].classList.contains('is-disabled') && guard--) active = (active + 1) % items.length;
      items.forEach((li, n) => li.classList.toggle('is-active', n === active));
      btn.setAttribute('aria-activedescendant', items[active].id);
      items[active].scrollIntoView({ block: 'nearest' });
    };
    const pop = popover(root, btn, panel, () => {
      build();
      setActive(Math.max(0, items.findIndex(li => li.getAttribute('aria-selected') === 'true')));
    });
    const choose = v => {
      const changed = select.value !== v;
      select.value = v;
      paint();
      pop.close(true);
      if (changed) select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    panel.addEventListener('mousedown', e => e.preventDefault());
    x.addEventListener('click', () => pop.close(true));
    btn.addEventListener('click', () => (pop.isOpen ? pop.close() : pop.open()));
    btn.addEventListener('keydown', e => {
      const k = e.key;
      if (!pop.isOpen) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); pop.open(); }
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (k === 'Home') { e.preventDefault(); setActive(0); }
      else if (k === 'End') { e.preventDefault(); setActive(items.length - 1); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (items[active] && !items[active].classList.contains('is-disabled')) choose(items[active].dataset.value); }
      else if (k === 'Tab') pop.close();
      else if (k.length === 1) {
        const now = Date.now(); typed = now - typedAt > 700 ? k.toLowerCase() : typed + k.toLowerCase(); typedAt = now;
        const hit = items.findIndex(li => li.textContent.trim().toLowerCase().startsWith(typed));
        if (hit > -1) setActive(hit);
      }
    });
    watchValue(select, paint);
    paint();
  }

  /* ================= calendar ================= */
  function calendar(input) {
    if (input.dataset.cs) return;
    input.dataset.cs = '1';
    const lab = labelFor(input);
    const root = el('div', 'cs pk pk--date');
    input.before(root); root.append(input); hideNative(input);
    const btn = el('button', 'cs__btn');
    btn.type = 'button'; btn.id = uid('pk-btn');
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    if (lab.id) btn.setAttribute('aria-labelledby', `${lab.id} ${btn.id}`); else btn.setAttribute('aria-label', lab.text);
    const dby = input.getAttribute('aria-describedby'); if (dby) btn.setAttribute('aria-describedby', dby);
    const val = el('span', 'cs__val');
    btn.append(el('span', 'cs__lead', icon('calendar-days')), val, el('span', 'cs__chev', icon('chevron-down')));
    const panel = el('div', 'cs__panel pk__panel');
    panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', `Choose ${lab.text.toLowerCase()}`);
    root.append(btn, panel);
    if (lab.node) lab.node.addEventListener('click', e => { e.preventDefault(); btn.focus(); });
    mirrorInvalid(input, root);

    let view = new Date(); view.setDate(1);
    const bounds = () => ({ min: parse(input.min), max: parse(input.max) });
    const sameDay = (a, b) => a && b && iso(a) === iso(b);
    const paint = () => {
      const d = parse(input.value);
      val.textContent = d ? nice(d) : 'Select a date';
      root.classList.toggle('is-empty', !d);
    };
    const render = focusIso => {
      const { min, max } = bounds();
      const sel = parse(input.value), today = new Date(); today.setHours(12, 0, 0, 0);
      const first = new Date(view.getFullYear(), view.getMonth(), 1, 12);
      const lead = first.getDay(), days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      const prevOk = !min || new Date(view.getFullYear(), view.getMonth(), 0, 12) >= min;
      const nextOk = !max || new Date(view.getFullYear(), view.getMonth() + 1, 1, 12) <= max;
      let html = `<div class="pk__top"><button type="button" class="pk__nav" data-nav="-1" aria-label="Previous month"${prevOk ? '' : ' disabled'}>${icon('chevron-left')}</button>
        <strong aria-live="polite">${MONTHS[view.getMonth()]} ${view.getFullYear()}</strong>
        <button type="button" class="pk__nav" data-nav="1" aria-label="Next month"${nextOk ? '' : ' disabled'}>${icon('chevron-right')}</button></div>
        <div class="pk__week" aria-hidden="true">${DAYS.map(d => `<span>${d.slice(0, 2)}</span>`).join('')}</div><div class="pk__grid" role="grid">`;
      for (let i = 0; i < lead; i++) html += '<span class="pk__pad"></span>';
      for (let n = 1; n <= days; n++) {
        const d = new Date(view.getFullYear(), view.getMonth(), n, 12);
        const off = (min && d < min) || (max && d > max);
        const cls = ['pk__day', sameDay(d, sel) ? 'is-sel' : '', sameDay(d, today) ? 'is-today' : '', d.getDay() === 0 ? 'is-sun' : ''].filter(Boolean).join(' ');
        html += `<button type="button" class="${cls}" data-d="${iso(d)}" ${off ? 'disabled' : ''} aria-label="${nice(d)}${sameDay(d, today) ? ', today' : ''}" aria-pressed="${sameDay(d, sel)}" tabindex="-1">${n}</button>`;
      }
      html += '</div><div class="pk__foot"><button type="button" class="pk__link" data-today>Today</button><span class="pk__legend"><i></i> Sunday: until 5 PM</span></div>';
      panel.innerHTML = `<div class="cs__head"><strong>Choose a date</strong><button type="button" class="cs__x" aria-label="Close">${icon('xmark')}</button></div><div class="pk__body">${html}</div>`;
      const days$ = $$('.pk__day:not(:disabled)', panel);
      const target = (focusIso && $(`.pk__day[data-d="${focusIso}"]:not(:disabled)`, panel)) || $('.pk__day.is-sel', panel) || $('.pk__day.is-today:not(:disabled)', panel) || days$[0];
      if (target) { target.tabIndex = 0; if (focusIso !== null) target.focus({ preventScroll: true }); }
    };
    const pop = popover(root, btn, panel, () => {
      const d = parse(input.value) || new Date(); view = new Date(d.getFullYear(), d.getMonth(), 1, 12);
      const { min } = bounds(); if (!input.value && min && min > view) view = new Date(min.getFullYear(), min.getMonth(), 1, 12);
      render('');
    });
    const pick = s => { input.value = s; paint(); pop.close(true); input.dispatchEvent(new Event('change', { bubbles: true })); };
    panel.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.classList.contains('cs__x')) return pop.close(true);
      if (t.dataset.nav) { view = new Date(view.getFullYear(), view.getMonth() + Number(t.dataset.nav), 1, 12); render(null); const n = $('.pk__nav:not(:disabled)[data-nav="' + t.dataset.nav + '"]', panel); (n || $('.pk__day:not(:disabled)', panel))?.focus(); return; }
      if (t.dataset.d) return pick(t.dataset.d);
      if (t.hasAttribute('data-today')) {
        const { min, max } = bounds(), now = new Date(); now.setHours(12, 0, 0, 0);
        if ((min && now < min) || (max && now > max)) return;
        pick(iso(now));
      }
    });
    panel.addEventListener('keydown', e => {
      const t = e.target.closest('.pk__day'); if (!t) return;
      const cur = parse(t.dataset.d); let step = 0, month = 0;
      if (e.key === 'ArrowLeft') step = -1; else if (e.key === 'ArrowRight') step = 1;
      else if (e.key === 'ArrowUp') step = -7; else if (e.key === 'ArrowDown') step = 7;
      else if (e.key === 'PageUp') month = -1; else if (e.key === 'PageDown') month = 1;
      else if (e.key === 'Home') step = -cur.getDay(); else if (e.key === 'End') step = 6 - cur.getDay();
      else return;
      e.preventDefault();
      const next = month ? new Date(cur.getFullYear(), cur.getMonth() + month, Math.min(cur.getDate(), 28), 12) : new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + step, 12);
      const { min, max } = bounds();
      if ((min && next < min) || (max && next > max)) return;
      if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) { view = new Date(next.getFullYear(), next.getMonth(), 1, 12); render(iso(next)); }
      else { $$('.pk__day', panel).forEach(b => { b.tabIndex = -1; }); const b = $(`.pk__day[data-d="${iso(next)}"]`, panel); if (b && !b.disabled) { b.tabIndex = 0; b.focus(); } }
    });
    btn.addEventListener('click', () => (pop.isOpen ? pop.close() : pop.open()));
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !pop.isOpen) { e.preventDefault(); pop.open(); } });
    watchValue(input, paint);
    paint();
  }

  /* ================= time slots ================= */
  function slots(input, dateInput) {
    if (input.dataset.cs) return;
    input.dataset.cs = '1';
    const lab = labelFor(input);
    const root = el('div', 'cs pk pk--time');
    input.before(root); root.append(input); hideNative(input);
    const btn = el('button', 'cs__btn');
    btn.type = 'button'; btn.id = uid('pk-btn');
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    if (lab.id) btn.setAttribute('aria-labelledby', `${lab.id} ${btn.id}`); else btn.setAttribute('aria-label', lab.text);
    const dby = input.getAttribute('aria-describedby'); if (dby) btn.setAttribute('aria-describedby', dby);
    const val = el('span', 'cs__val');
    btn.append(el('span', 'cs__lead', icon('clock')), val, el('span', 'cs__chev', icon('chevron-down')));
    const panel = el('div', 'cs__panel pk__panel');
    panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Choose a time');
    root.append(btn, panel);
    if (lab.node) lab.node.addEventListener('click', e => { e.preventDefault(); btn.focus(); });
    mirrorInvalid(input, root);

    const closing = () => { const d = parse(dateInput && dateInput.value); return d && d.getDay() === 0 ? 17 * 60 : 21 * 60; };
    const all = () => { const out = []; for (let m = 9 * 60; m < closing(); m += 30) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`); return out; };
    const paint = () => {
      val.textContent = input.value ? clock(input.value) : 'Select a time';
      root.classList.toggle('is-empty', !input.value);
    };
    const render = () => {
      const now = new Date(), isToday = dateInput && dateInput.value === iso(now);
      const nowM = now.getHours() * 60 + now.getMinutes();
      const groups = [['Morning', t => t < '12:00', 'sun'], ['Afternoon', t => t >= '12:00' && t < '17:00', 'cloud-sun'], ['Evening', t => t >= '17:00', 'moon']];
      const list = all();
      let html = `<div class="cs__head"><strong>Choose a time</strong><button type="button" class="cs__x" aria-label="Close">${icon('xmark')}</button></div><div class="pk__body">`;
      html += `<p class="pk__note">${dateInput && dateInput.value ? `Slots for ${nice(parse(dateInput.value))}` : 'Choose a date first to see the exact hours'} · ${closing() === 17 * 60 ? 'Sunday 9 AM–5 PM' : 'Mon–Sat 9 AM–9 PM'}</p>`;
      groups.forEach(([name, test, ic]) => {
        const g = list.filter(test); if (!g.length) return;
        html += `<div class="pk__group"><h3>${icon(ic)} ${name}</h3><div class="pk__slots">` + g.map(t => {
          const [h, m] = t.split(':').map(Number);
          const past = isToday && h * 60 + m <= nowM;
          return `<button type="button" class="pk__slot${input.value === t ? ' is-sel' : ''}" data-t="${t}" aria-pressed="${input.value === t}" ${past ? 'disabled' : ''}>${clock(t)}</button>`;
        }).join('') + '</div></div>';
      });
      panel.innerHTML = html + '</div>';
    };
    const pop = popover(root, btn, panel, () => {
      render();
      (($('.pk__slot.is-sel', panel) || $('.pk__slot:not(:disabled)', panel)) || $('.cs__x', panel)).focus({ preventScroll: true });
    });
    const pick = t => { input.value = t; paint(); pop.close(true); input.dispatchEvent(new Event('change', { bubbles: true })); };
    panel.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.classList.contains('cs__x')) return pop.close(true);
      if (t.dataset.t) pick(t.dataset.t);
    });
    panel.addEventListener('keydown', e => {
      const b = $$('.pk__slot:not(:disabled)', panel), i = b.indexOf(document.activeElement);
      if (i < 0) return;
      const cols = Math.max(1, getComputedStyle($('.pk__slots', panel)).gridTemplateColumns.split(' ').length);
      const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      if (move) { e.preventDefault(); (b[i + move] || b[i]).focus(); }
    });
    btn.addEventListener('click', () => (pop.isOpen ? pop.close() : pop.open()));
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !pop.isOpen) { e.preventDefault(); pop.open(); } });
    /* when the day changes, drop a time that no longer exists (for example after 5 PM on a Sunday) */
    if (dateInput) dateInput.addEventListener('change', () => { if (input.value && !all().includes(input.value)) { input.value = ''; input.dispatchEvent(new Event('change', { bubbles: true })); } });
    watchValue(input, paint);
    paint();
  }

  const init = (root = document) => {
    $$('select', root).forEach(dropdown);
    const date = $('input[type="date"]', root);
    if (date) calendar(date);
    const time = $('input[type="time"]', root);
    if (time) slots(time, date);
    $$('textarea[data-counter]', root).forEach(t => {
      if (t.dataset.counted) return;
      t.dataset.counted = '1';
      const out = el('span', 'counter'); out.setAttribute('aria-hidden', 'true');
      const host = t.closest('.field'); host && host.append(out);
      const upd = () => { out.textContent = `${t.value.length} / ${t.maxLength}`; };
      t.addEventListener('input', upd); upd();
    });
  };
  window.enhanceFormControls = init;
  init(document);
})();

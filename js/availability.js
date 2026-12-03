/* Open-now status, weekly hours and small contact helpers. Reads js/availability-config.js. */
(() => {
  'use strict';
  const cfg = window.SITE_AVAILABILITY;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const NAMES = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };
  const ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h !== undefined) n.innerHTML = h; return n; };
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fmt = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };

  const now = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: (cfg && cfg.timezone) || 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { day: p.weekday.toLowerCase().slice(0, 3), min: Number(p.hour) * 60 + Number(p.minute) };
  };
  const hoursFor = id => {
    const base = cfg.hospital;
    const own = id && id !== 'hospital' ? (cfg.doctors[id] || {}) : {};
    return Object.fromEntries(KEYS.map(k => [k, k in own ? own[k] : base[k]]));
  };
  const status = hours => {
    const n = now();
    const today = hours[n.day];
    if (today && n.min >= mins(today[0]) && n.min < mins(today[1])) return { open: true, text: `Until ${fmt(today[1])} today` };
    if (today && n.min < mins(today[0])) return { open: false, text: `Opens today at ${fmt(today[0])}` };
    for (let i = 1; i <= 7; i++) {
      const k = KEYS[(KEYS.indexOf(n.day) + i) % 7];
      if (hours[k]) return { open: false, text: `Opens ${i === 1 ? 'tomorrow' : NAMES[k]} at ${fmt(hours[k][0])}` };
    }
    return { open: false, text: 'Please call to check timings' };
  };
  const pill = (hours, id) => {
    const s = status(hours);
    const doc = id !== 'hospital';
    return `<span class="avail__dot" aria-hidden="true"></span><strong>${s.open ? (doc ? 'Available today' : 'Open now') : (doc ? 'Not available now' : 'Closed now')}</strong><span>${s.text}</span>`;
  };

  const render = host => {
    if (!cfg) return;
    const id = host.dataset.availability || 'hospital';
    const hours = hoursFor(id);
    const compact = host.hasAttribute('data-compact');
    const s = status(hours);
    host.classList.add('avail');
    if (compact) { host.className = `avail avail--chip ${s.open ? 'is-open' : 'is-closed'}`; host.innerHTML = pill(hours, id); return; }
    const today = now().day;
    host.className = 'avail avail--full';
    host.innerHTML = `<p class="avail__now ${s.open ? 'is-open' : 'is-closed'}">${pill(hours, id)}</p>
      <ol class="avail__week" aria-label="Weekly timings">${ORDER.map(k => `<li class="${k === today ? 'is-today' : ''}${hours[k] ? '' : ' is-off'}"><b>${NAMES[k].slice(0, 3)}</b><span>${hours[k] ? `${fmt(hours[k][0])}<i> to </i>${fmt(hours[k][1])}` : 'Off'}</span>${k === today ? '<em>Today</em>' : ''}</li>`).join('')}</ol>
      <p class="avail__note">${id === 'hospital' ? 'Hospital hours, India time.' : 'These are the hospital’s clinic hours.'} Consultations are by appointment, and the team confirms your exact time.</p>`;
  };
  const all = () => $$('[data-availability]').forEach(render);
  all();
  setInterval(all, 60000);

  /* copy-to-clipboard buttons */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const label = b.querySelector('span') || b, old = label.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); label.textContent = 'Copied'; }
    catch (err) { const r = document.createRange(); r.selectNodeContents(document.querySelector(b.dataset.select) || b); label.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { label.textContent = old; }, 1800);
  });
})();

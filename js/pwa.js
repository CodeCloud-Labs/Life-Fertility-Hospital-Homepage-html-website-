/* Add to home screen: registers the service worker (https or localhost only) and shows a small, dismissible install card. */
(() => {
  'use strict';
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || get('lh-pwa-off')) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  let ev = null, card = null;
  const close = (remember) => { if (!card) return; card.classList.remove('on'); setTimeout(() => card && card.remove(), 400); card = null; if (remember) set('lh-pwa-off', '1'); };
  const open = () => {
    if (card || (!ev && !ios)) return;
    card = document.createElement('aside');
    card.className = 'pwa'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Add this site to your home screen');
    card.innerHTML = `<img src="images/icons/icon-192.png" alt="" width="44" height="44"><div class="pwa__t"><strong>Add to your home screen</strong><span>${ev ? 'Open the hospital site like an app, even on a weak connection.' : 'Tap <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i> Share, then “Add to Home Screen”.'}</span></div>${ev ? '<button type="button" class="pwa__add">Add</button>' : ''}<button type="button" class="pwa__x" aria-label="Not now"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
    document.body.append(card);
    requestAnimationFrame(() => requestAnimationFrame(() => card && card.classList.add('on')));
    card.querySelector('.pwa__x').onclick = () => close(true);
    const add = card.querySelector('.pwa__add');
    if (add) add.onclick = async () => { const e = ev; ev = null; close(false); try { await e.prompt(); const c = await e.userChoice; if (c.outcome === 'dismissed') set('lh-pwa-off', '1'); } catch (_) {} };
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; if (get('lh-visits') >= 1) setTimeout(open, 4000); });
  addEventListener('appinstalled', () => { set('lh-pwa-off', '1'); close(false); });
  const v = +(get('lh-visits') || 0); if (!sessionStorage.getItem('lh-pwa-counted')) { set('lh-visits', v + 1); try { sessionStorage.setItem('lh-pwa-counted', '1'); } catch (_) {} }
  if (ios && v >= 1) setTimeout(open, 8000);
})();

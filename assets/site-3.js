
/* Calculator state: remember inputs (localStorage, this device only), Reset, and Copy link (inputs encoded in the URL). */
(function () {
  const CALCS = {
    ssb: { tab: 'ssb', fields: ['ssb-classSelect','ssb-spec','ssb-sheetAs','ssb-sheetMs','ssb-feast','ssb-support'], radios: ['ssb-wine','ssb-level'] },
    bt:  { tab: 'bluntthorn', fields: ['bt-other','bt-back','bt-synergy','bt-master','bt-adr','bt-adr-book','bt-pd','bt-pd-book','bt-pd-stone'], radios: ['bt-level'] },
    au:  { tab: 'auction', fields: ['au-value','au-profit'], radios: [] },
    br:  { tab: 'bracelets', fields: ['br-e1','br-e2','br-e3'], radios: ['br-g1','br-g2','br-g3'] },
    ac:  { tab: 'accessories', fields: [], radios: ['acc-type','acc-t1','acc-t2','acc-c','acc-t3'] }
  };
  const store = { get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch (e) {} }, del(k){ try { localStorage.removeItem(k); } catch (e) {} } };
  const key = (c) => 'lopg-calc-' + c;
  const read = (c) => {
    const o = {};
    CALCS[c].fields.forEach((id) => { const el = document.getElementById(id); if (el) o[id] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value; });
    CALCS[c].radios.forEach((n) => { const el = document.querySelector('input[name="' + n + '"]:checked'); if (el) o[n] = el.value; });
    return o;
  };
  const fire = (el, t) => el.dispatchEvent(new Event(t, { bubbles: true }));
  const apply = (c, st) => {
    CALCS[c].fields.forEach((id) => {
      if (!(id in st)) return; const el = document.getElementById(id); if (!el) return; const v = String(st[id]);
      if (el.type === 'checkbox') { el.checked = v === '1'; fire(el, 'change'); }
      else if (el.tagName === 'SELECT') { if ([...el.options].some((o) => o.value === v)) { el.value = v; fire(el, 'change'); } }
      else if (v === '' || /^\d{0,9}(\.\d{0,4})?$/.test(v)) { el.value = v; fire(el, 'input'); }
    });
    CALCS[c].radios.forEach((n) => {
      if (!(n in st)) return; const el = document.querySelector('input[name="' + n + '"][value="' + String(st[n]).replace(/[^\w.-]/g, '') + '"]');
      if (el) { el.checked = true; fire(el, 'change'); }
    });
  };
  Object.keys(CALCS).forEach((c) => { if (!document.getElementById(CALCS[c].tab)) delete CALCS[c]; });
  const defaults = {}; Object.keys(CALCS).forEach((c) => { defaults[c] = read(c); });
  const params = new URLSearchParams(location.search);
  Object.keys(CALCS).forEach((c) => {
    const fromUrl = {}; let any = false;
    Object.keys(defaults[c]).forEach((k) => { if (params.has(k)) { fromUrl[k] = params.get(k); any = true; } });
    if (any) { apply(c, Object.assign({}, defaults[c], fromUrl)); store.set(key(c), JSON.stringify(read(c))); }
    else { const raw = store.get(key(c)); if (raw) { try { const st = JSON.parse(raw); if (st && typeof st === 'object') apply(c, st); } catch (e) {} } }
  });
  if (location.search && Object.keys(CALCS).length) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
  const status = (c, msg) => { const el = document.querySelector('[data-calc-copy="' + c + '"]').parentNode.querySelector('.calc-status'); el.textContent = msg; clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = ''; }, 2500); };
  Object.keys(CALCS).forEach((c) => {
    const sec = document.getElementById(CALCS[c].tab);
    const save = () => store.set(key(c), JSON.stringify(read(c)));
    sec.addEventListener('input', save); sec.addEventListener('change', save);
    document.querySelector('[data-calc-reset="' + c + '"]').addEventListener('click', () => { apply(c, defaults[c]); store.del(key(c)); status(c, 'Inputs reset'); });
    document.querySelector('[data-calc-copy="' + c + '"]').addEventListener('click', () => {
      const cur = read(c), q = new URLSearchParams();
      Object.keys(cur).forEach((k) => { if (cur[k] !== defaults[c][k]) q.set(k, cur[k]); });
      const url = location.origin + location.pathname + (q.toString() ? '?' + q.toString() : '');
      const ok = () => status(c, 'Link copied'), fail = () => { window.prompt('Copy this link:', url); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fail); else fail();
    });
  });
})();

;

/* Report a mistake: posts to the report relay (a Cloudflare Worker) which files a public GitHub issue.
   Until the relay is set up (REPORT_ENDPOINT empty) the form falls back to opening a prefilled GitHub issue. */
(function () {
  const REPORT_ENDPOINT = 'https://loa-report.nendamos-gaming.workers.dev';
  const TURNSTILE_SITEKEY = '0x4AAAAAAFVCENPmpcf5eEiJ';
  const REPO = 'Nendamos/Lost-Ark-Guidance';
  const $ = (id) => document.getElementById(id);
  const dlg = $('report-dialog'), form = $('report-form'), statusEl = $('report-status'), sendBtn = $('report-send');
  if (!dlg || typeof dlg.showModal !== 'function') { const b = $('report-open'); if (b) b.addEventListener('click', () => window.open('https://github.com/' + REPO + '/issues/new', '_blank', 'noopener')); return; }
  const HINTS = {
    bug: ['Calculator total looks wrong', 'What happened, and what you expected instead. If a number looks wrong, say which page and what it should be.'],
    feature: ['Add a section for\u2026', 'What would you like to see, and how would it help?']
  };
  const LABEL = { bug: 'Bug', feature: 'Feature request' };
  const type = () => (form.querySelector('input[name="report-type"]:checked') || {}).value || 'bug';
  if (!REPORT_ENDPOINT) { const sub = dlg.querySelector('.report-head p'); if (sub) sub.textContent = 'Opens a prefilled public GitHub issue for you to submit.'; }
  const setHints = () => { const h = HINTS[type()]; $('report-title-input').placeholder = h[0]; $('report-details').placeholder = h[1]; };
  form.querySelectorAll('input[name="report-type"]').forEach((r) => r.addEventListener('change', setHints));
  const say = (msg, kind) => { statusEl.textContent = msg; statusEl.className = 'report-status' + (kind ? ' ' + kind : ''); };
  const pageName = () => document.body.dataset.label || 'Home';
  const browserName = () => {
    const ua = navigator.userAgent || '';
    const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Unknown browser';
    return b + (/Mobi|Android|iPhone|iPad/.test(ua) ? ' (mobile)' : ' (desktop)');
  };

  // Human check (Cloudflare Turnstile), loaded only when the relay is configured
  let widgetId = null, token = '', tsLoading = null;
  const loadTurnstile = () => {
    if (!REPORT_ENDPOINT || !TURNSTILE_SITEKEY) return Promise.resolve();
    if (window.turnstile) return Promise.resolve();
    if (tsLoading) return tsLoading;
    tsLoading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return tsLoading;
  };
  const renderTurnstile = () => {
    if (!REPORT_ENDPOINT || !TURNSTILE_SITEKEY) return;
    loadTurnstile().then(() => {
      if (widgetId !== null) { window.turnstile.reset(widgetId); token = ''; return; }
      widgetId = window.turnstile.render('#report-turnstile', { sitekey: TURNSTILE_SITEKEY, appearance: 'interaction-only', callback: (t) => { token = t; }, 'expired-callback': () => { token = ''; }, 'error-callback': () => { token = ''; } });
    }).catch(() => say('Could not load the human check. Please try again later.', 'err'));
  };

  let opener = null;
  const open = () => { opener = document.activeElement; say(''); sendBtn.disabled = false; setHints(); dlg.showModal(); $('report-title-input').focus(); renderTurnstile(); };
  const close = () => { dlg.close(); };
  $('report-open').addEventListener('click', open);
  $('report-close').addEventListener('click', close);
  $('report-cancel').addEventListener('click', close);
  dlg.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = $('report-title-input').value.trim(), details = $('report-details').value.trim(), contact = $('report-contact').value.trim();
    if (title.length < 3) { say('Please add a short title.', 'err'); $('report-title-input').focus(); return; }
    if (details.length < 10) { say('Please add a few more details.', 'err'); $('report-details').focus(); return; }
    const payload = { type: type(), title, details, contact, page: pageName(), browser: browserName(), website: $('report-website').value, token };

    if (!REPORT_ENDPOINT) { // fallback: prefilled GitHub issue (needs a GitHub account)
      const body = '**Type:** ' + LABEL[payload.type] + '\n**Page:** ' + payload.page + '\n**Browser:** ' + payload.browser + (contact ? '\n**Contact:** ' + contact : '') + '\n\n### Details\n' + details;
      const url = 'https://github.com/' + REPO + '/issues/new?title=' + encodeURIComponent('[' + LABEL[payload.type] + '] ' + title) + '&body=' + encodeURIComponent(body);
      window.open(url, '_blank', 'noopener'); say('GitHub opened in a new tab. Press \u201cSubmit new issue\u201d there to finish.', 'ok'); return;
    }
    if (TURNSTILE_SITEKEY && !token) { say('Please wait a moment for the human check to finish, then send again.', 'err'); renderTurnstile(); return; }

    sendBtn.disabled = true; say('Sending\u2026');
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await fetch(REPORT_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl.signal });
      let data = {}; try { data = await res.json(); } catch (x) {}
      if (res.ok && data.ok) {
        say(data.number ? 'Thanks! Your report was posted as issue #' + data.number + '.' : 'Thanks! Your report was sent.', 'ok');
        form.reset(); setHints(); token = ''; if (widgetId !== null) window.turnstile.reset(widgetId); setTimeout(() => { if (dlg.open) close(); }, 3500); return;
      }
      const msg = { rate_limited: 'You can send one report per hour. Please try again in about ' + (data.retryMinutes || 60) + ' minutes.', daily_cap: 'The report box is full for today. Please try again tomorrow.', captcha: 'The human check failed. Please try again.', invalid: 'Please check the title and details and try again.', links: 'Please remove some of the links and try again.' }[data.error] || 'Something went wrong on our side. Please try again later.';
      say(msg, 'err'); sendBtn.disabled = false;
      if (data.error === 'captcha' && widgetId !== null) { window.turnstile.reset(widgetId); token = ''; }
    } catch (err) { say('Could not reach the report service. Please try again later.', 'err'); sendBtn.disabled = false; }
    finally { clearTimeout(timer); }
  });
})();

;

/* Phone navigation: bottom bar + More sheet. Mirrors whichever top tab is active, so hash links, search and sub-tabs all stay in sync. */
(function () {
  const bar = document.getElementById('mnav'), sheet = document.getElementById('mnav-sheet'), dim = document.getElementById('mnav-dim');
  if (!bar || !sheet || !dim) return;
  const moreBtn = bar.querySelector('.mnav-more');
  const items = Array.from(document.querySelectorAll('#mnav [data-target], #mnav-sheet [data-target]'));
  function sync() {
    const a = document.querySelector('nav.tabs a.active');
    const t = a ? a.dataset.target : 'home';
    let inMore = false;
    items.forEach(b => { const on = b.dataset.target === t; b.classList.toggle('on', on); if (on) { b.setAttribute('aria-current', 'page'); if (b.closest('#mnav-sheet')) inMore = true; } else b.removeAttribute('aria-current'); });
    moreBtn.classList.toggle('on', inMore || !sheet.hidden);
  }
  function setOpen(open) {
    sheet.hidden = !open; dim.hidden = !open;
    moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    sync();
    if (open) { const f = sheet.querySelector('.mnav-row.on') || sheet.querySelector('.mnav-row'); if (f) f.focus({ preventScroll: true }); }
  }
  moreBtn.addEventListener('click', () => setOpen(sheet.hidden));
  dim.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { setOpen(false); moreBtn.focus(); } });
  // Leaving phone width closes the sheet
  const mq = window.matchMedia('(max-width: 640px)');
  const onMq = () => { if (!mq.matches && !sheet.hidden) setOpen(false); };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  // Hide the bar while typing so it does not sit on top of the on-screen keyboard (Android)
  const typing = (el) => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]), textarea');
  document.addEventListener('focusin', (e) => { if (typing(e.target)) document.body.classList.add('mnav-typing'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing(document.activeElement)) document.body.classList.remove('mnav-typing'); }, 0));
  sync();
})();

;

/* Friend requests: a number on the Raids button, on every page. It only asks the server in a browser that is logged in to the Raid Planner. */
(function () {
  const KEY = 'rp-asks', API = 'https://api.loapowerguide.com', raids = document.body.dataset.page === 'raids';
  let have = null; try { have = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* no storage: no number */ }
  function show(n) {
    document.querySelectorAll('nav.tabs [data-target="raids"], .mnav-row[data-target="raids"] b, .mnav-more').forEach((el) => {
      let b = el.querySelector('.nav-asks'); if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'nav-asks'; el.appendChild(b); }
      b.innerHTML = '<span aria-hidden="true">' + (n > 9 ? '9+' : Number(n)) + '</span><span class="nav-asks-say">, ' + Number(n) + ' new friend request' + (n === 1 ? '' : 's') + '</span>';
    });
  }
  function keep(n) { // null = logged out
    have = n === null ? null : { n, at: Date.now() };
    try { if (have) localStorage.setItem(KEY, JSON.stringify(have)); else localStorage.removeItem(KEY); } catch (e) { /* no storage */ }
    show(n || 0);
  }
  async function check() {
    if (raids || !have || document.hidden || Date.now() - have.at < 6e4) return;
    have.at = Date.now();
    try { const r = await fetch(API + '/api/asks', { credentials: 'include' }); if (r.status === 401) keep(null); else if (r.ok) keep((await r.json()).n); } catch (e) { /* offline: the last number stays */ }
  }
  addEventListener('rp-asks', (e) => keep(e.detail)); // from the Raid Planner itself
  addEventListener('storage', (e) => { if (e.key === KEY) { try { have = JSON.parse(e.newValue); } catch (x) { have = null; } show(have ? have.n : 0); } });
  if (have) show(have.n);
  check(); document.addEventListener('visibilitychange', check); addEventListener('pageshow', check);
})();

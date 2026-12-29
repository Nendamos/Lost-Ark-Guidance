/* Raid Planner (loapowerguide.com/raid-planner/): Week, Raid planner, Availability, Rosters, Groups.
   Plain JS, no framework. Everything is stored by the server in raid-planner/worker.js (Cloudflare Worker + D1), login is Discord.
   Taps show straight away and are then sent to the server; the server checks everything again. */
(function () {
  'use strict';
  const root = document.getElementById('raids');
  if (!root) return;
  const IMG = root.dataset.img || '/img/';
  const API = root.dataset.api;

  /* ---------- Game data ---------- */
  const SUPPORT_CLASSES = ['Artist', 'Bard', 'Paladin', 'Valkyrie'];
  const CLASSES = ['Aeromancer', 'Arcanist', 'Artillerist', 'Artist', 'Bard', 'Berserker', 'Breaker', 'Deadeye', 'Deathblade', 'Destroyer',
    'Dimensionalist', 'Glaivier', 'Guardian Knight', 'Gunlancer', 'Gunslinger', 'Machinist', 'Paladin', 'Reaper', 'Scrapper', 'Shadowhunter',
    'Sharpshooter', 'Slayer', 'Sorceress', 'Souleater', 'Soulfist', 'Striker', 'Summoner', 'Valkyrie', 'Wardancer', 'Wildsoul'];
  const slug = (c) => c.toLowerCase().replace(/ /g, '-');
  // Raid list and item levels from Tibor's raid catalogue (17 Dec 2026).
  const RAIDS = [
    { k: 'aegir', n: 'Act 1 Aegir', s: 8, d: { Normal: 1660, Hard: 1680 } },
    { k: 'brel', n: 'Act 2 Brel', s: 8, d: { Normal: 1670, Hard: 1690 } },
    { k: 'mordum', n: 'Act 3 Mordum', s: 8, d: { Normal: 1680, Hard: 1700 } },
    { k: 'echidna', n: 'Act 4 Echidna', s: 8, d: { Normal: 1700, Hard: 1720 } },
    { k: 'kazeros', n: 'Kazeros', s: 8, d: { Normal: 1710, Hard: 1730, Extreme: 1730, 'Extreme Hard': 1770 } },
    { k: 'serca', n: 'Serca', s: 4, d: { Normal: 1710, Hard: 1730, Nightmare: 1740 } },
    { k: 'cathedral', n: 'Cathedral', s: 4, d: { Normal: 1700, Hard: 1720, Nightmare: 1750 } },
    { k: 'belgardin', n: 'Belgardin', s: 8, d: { Normal: 1750, Hard: 1770, Nightmare: 1780 } },
    { k: 'vestige', n: 'Vestige', s: 4, d: { Normal: 1730, Hard: 1770 } }
  ];
  const RAID = Object.fromEntries(RAIDS.map((r) => [r.k, r]));
  const DAYS = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'];
  const DAYS_LONG = ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Icons: support = green cross, DPS = red sword */
  const PEOPLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14c2.4.1 4 1.6 4.5 4.5"/></svg>';
  const COPY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>';
  const ic = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const PLUS_SVG = ic('<path d="M12 5v14M5 12h14"/>').replace('2.2', '3');
  const LINK_SVG = ic('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>');
  const NEW_SVG = ic('<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.6"/><path d="M20 3.6v5h-5"/>');
  const LEAVE_SVG = ic('<path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/><path d="M15 8l4 4-4 4M19 12H10"/>');
  const NOTE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>';
  const SUP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/></svg>';
  const DPS_SVG = '<svg viewBox="2.5 2.5 19 19" aria-hidden="true" focusable="false"><g transform="rotate(45 12 12)" fill="currentColor"><path d="M12 .4l2.6 3V14H9.4V3.4z"/><rect x="5.6" y="13.6" width="12.8" height="3" rx="1.5"/><rect x="10.6" y="16.4" width="2.8" height="4.4"/><circle cx="12" cy="21.4" r="2"/></g></svg>';
  const roleIcon = (role) => '<span class="rp-ri ' + role + '" title="' + (role === 'sup' ? 'Support' : 'DPS') + '">' + (role === 'sup' ? SUP_SVG : DPS_SVG) + '</span>';
  const SEL = '<button type="button" tabindex="-1"><selectedcontent></selectedcontent></button>'; // styled dropdowns; browsers without them ignore this and show their own list
  const opt = (v, on, icon, name, more) => '<option value="' + esc(String(v)) + '"' + (on ? ' selected' : '') + '>' + (icon || '') + '<span>' + name + '</span>' + (more ? ' <small>' + more + '</small>' : '') + '</option>';
  const classIcon = (cls, sz) => '<img class="rp-ci" src="' + IMG + 'class-' + slug(cls) + '.webp" width="' + (sz || 24) + '" height="' + (sz || 24) + '" alt="" loading="lazy" decoding="async">';

  /* ---------- Dates (weeks run Wednesday to Tuesday, like the weekly reset) ---------- */
  const DAY_MS = 864e5;
  const ymd = (d) => d.toISOString().slice(0, 10);
  const parse = (s) => new Date(s + 'T00:00:00Z');
  const localDay = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  function weekOf(d) { return ymd(new Date(d - ((d.getUTCDay() - 3 + 7) % 7) * DAY_MS)); }
  const addWeeks = (wk, n) => ymd(new Date(parse(wk).getTime() + n * 7 * DAY_MS));
  const dayDate = (wk, i) => new Date(parse(wk).getTime() + i * DAY_MS);
  const fmtDay = (d) => d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  const weekLabel = (wk) => fmtDay(dayDate(wk, 0)) + ' – ' + fmtDay(dayDate(wk, 6));
  const todayIdx = (wk) => { const t = ymd(localDay()); for (let i = 0; i < 7; i++) if (ymd(dayDate(wk, i)) === t) return i; return -1; };
  function startWeek() { return weekOf(localDay()); }
  const WK_BACK = 2, WK_AHEAD = 4;
  const wkOffset = (wk) => Math.round((parse(wk) - parse(startWeek())) / (7 * DAY_MS));

  /* ---------- State: a copy of what the server says this person may see ---------- */
  let S = null, mode = 'loading', loginMsg = '', invited = null; // mode: loading | out | down | in
  const TABS = [['week', 'Week'], ['planner', 'Raid planner'], ['availability', 'Availability'], ['rosters', 'Rosters'], ['groups', 'Groups']];
  const view = { tab: 'week', wk: startWeek(), addOpen: false };
  const h0 = location.hash.slice(1);
  if (TABS.some((t) => t[0] === h0)) view.tab = h0;
  // An invite link is /join#CODE, which opens /raid-planner/?join=CODE. The group's name may stand before the code. Keep it through login and the first character, and tidy the address.
  const store = { // kept for as long as a link works, also if the login finishes in another tab
    get: () => { try { const [c, t] = (localStorage.getItem('rp-join') || '').split('.'); return /^[A-Z0-9]{8}$/.test(c) && Date.now() - t < 6048e5 ? c : ''; } catch (e) { return ''; } },
    set: (v) => { try { if (v) localStorage.setItem('rp-join', v + '.' + Date.now()); else localStorage.removeItem('rp-join'); } catch (e) { /* private mode */ } }
  };
  let pending = store.get(), fromLink = false; // fromLink: this visit started with the link, so open the character picker
  const setPending = (c) => { pending = c; if (!c) invited = null; store.set(c); };
  (function () {
    const q = new URLSearchParams(location.search), j = (q.get('join') || '').toUpperCase(), l = q.get('login');
    if (/^[A-Z0-9]{8}$/.test(j)) { setPending(j); fromLink = true; }
    if (l) loginMsg = l === 'cancelled' ? 'You cancelled the Discord login. No problem, try again when you like.' : 'The Discord login didn\u2019t finish. Please try once more.';
    if (j || l) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* keep the address */ }
  })();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const P = (id) => S.players.find((p) => p.id === id);
  const C = (id) => S.chars.find((c) => c.id === id);
  const G = (id) => S.groups.find((g) => g.id === id);
  const me = () => P(S.me);
  const byMain = (a, b) => (P(b.pid) && P(b.pid).main === b.id) - (P(a.pid) && P(a.pid).main === a.id) || b.ilvl - a.ilvl;
  const myChars = () => S.chars.filter((c) => c.pid === S.me).sort(byMain);
  const dot = (p) => '<i class="rp-pd" style="--c:' + p.color + '" aria-hidden="true">' + esc(p.name.slice(0, 1)) + '</i>';
  const raidsOf = (wk) => S.raids.filter((r) => r.wk === wk).sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  const noteOf = (wk, pid, i) => (((S.notes[wk] || {})[pid]) || [])[i] || '';
  const gMembers = (g) => g.slots.filter(Boolean);
  const inG = (g, pid) => !!g && g.slots.some((m) => m && m.p === pid);
  const myGroups = () => S.groups.filter((g) => inG(g, S.me));
  const shareGroup = (pid) => pid === S.me || S.groups.some((g) => inG(g, S.me) && inG(g, pid));
  const isFriend = (pid) => pid !== S.me && (shareGroup(pid) || (S.friends || []).includes(pid)); // everyone I share a group with, or shared one with before
  const mainOf = (pid) => S.chars.filter((c) => c.pid === pid).sort(byMain)[0]; // no star yet = the highest one
  const gSize = (g) => g.size || 8;
  const freeOf = (wk, pid) => ((S.free[wk] || {})[pid]) || [null, null, null, null, null, null, null];
  const spots = (r) => {
    const size = RAID[r.raid].s, cs = r.who.map(C).filter(Boolean);
    const sup = cs.filter((c) => c.role === 'sup').length;
    return { size, n: cs.length, sup, supMax: size / 4, dps: cs.length - sup, dpsMax: size - size / 4 };
  };
  const openText = (s) => { // nearly full: say exactly who is missing
    const sup = s.supMax - s.sup, dps = s.dpsMax - s.dps, l = []; if (s.size - s.n > 2) return plural(s.size - s.n, 'spot') + ' left';
    if (sup > 0) l.push(plural(sup, 'support')); if (dps > 0) l.push(dps + ' DPS'); return l.join(' + ') + ' needed';
  };
  const live = (r) => r.st !== 'cancelled';
  const isPastWk = (wk) => wkOffset(wk) < 0;
  // The spots of a raid, in the same shape as a group's, so both can be shown and moved the same way
  const raidTeam = (r) => ({ id: r.id, raid: r, slots: (r.seats || Array.from({ length: RAID[r.raid].s }, (_, i) => r.who[i] || null)).map((x) => { const c = x && C(x); return c ? { p: c.pid, c: c.id } : null; }) });
  const T = (id) => { const g = G(id), r = !g && S.raids.find((x) => x.id === id); return g || (r ? raidTeam(r) : null); };
  const canTick = (r) => r.by === S.me || iAmIn(r) || inG(r.group && G(r.group), S.me); // creator, anyone in it, or anyone in its group
  const GCOL = ['#a58af0', '#3fb8c4', '#e982b8', '#6f9ff0', '#c7a27c', '#9fb0c4']; // one colour per group (green, red and gold already mean free, not free and you)
  const gCol = (g) => g ? ' style="--g:' + GCOL[Math.max(0, myGroups().indexOf(g)) % GCOL.length] + '"' : '';
  const gLine = (g, r) => '<span class="rp-gline' + (g ? '' : ' any') + '"' + gCol(g) + '>' + PEOPLE_SVG + (g ? esc(g.name) : r && r.away ? 'Another group' : 'Open to friends') + '</span>' + (r && r.rep ? '<span class="rp-repeat"><i aria-hidden="true">\u21bb</i> Every week</span>' : '');
  const iAmIn = (r) => r.who.some((id) => { const c = C(id); return c && c.pid === S.me; });
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : (b || a + 's'));

  /* ---------- Toast with undo ---------- */
  const tEl = root.querySelector('#rp-toast');
  let undoFn = null, tT;
  function toast(msg, undo) {
    undoFn = undo || null; const home = dlg.open ? dlg : root; if (tEl.parentNode !== home) home.appendChild(tEl); // a message must show above an open pop-up
    tEl.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" data-act="undo">Undo</button>' : '');
    tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('on'), undo ? 7000 : 5000);
  }

  /* ---------- Talking to the server ---------- */
  let chain = Promise.resolve(), waiting = 0, sent = 0, lastSync = 0, lastTouch = Date.now();
  async function ask(path, body) {
    let r, j;
    try {
      r = await fetch(API + path, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(15000), ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-RP': '1' }, body: JSON.stringify(body) } : {}) });
      j = await r.json();
    } catch (e) { const x = new Error('Can\u2019t reach the raid planner. Check your internet and try again.'); x.down = true; throw x; }
    if (!r.ok) { const x = new Error(j.error === 'login' ? 'Please log in again.' : j.error || 'Something went wrong.'); x.status = r.status; x.out = j.error === 'login'; throw x; }
    return j;
  }
  function setState(st) { S = st; mode = 'in'; lastSync = Date.now(); if (!dlg.open) render(); else redraw(); }
  // One change at a time, in the order you tapped. Only the last answer is shown, so quick taps never flicker back.
  function send(a, q) {
    waiting++; sent++;
    const p = chain.then(() => ask('/api/do', { a, ...q }));
    chain = p.catch(() => {});
    return p.then((j) => { waiting--; if (j.state && !waiting) setState(j.state); return j; }, (e) => { waiting--; throw e; });
  }
  function fail(e) {
    if (e.out) { S = null; mode = 'out'; loginMsg = 'You were logged out. Log in again to carry on.'; closeDlg(); render(); return; }
    if (!('status' in e) && !e.down) console.error(e);
    if (dlg.open) { let m = dlg.querySelector('.rp-derr'); if (!m) { m = document.createElement('p'); m.className = 'rp-derr'; m.setAttribute('role', 'alert'); dlg.appendChild(m); } m.textContent = e.message; } else toast(e.message);
    refresh(true);
  }
  async function refresh(force) { // get what the others changed
    if (waiting || (!force && Date.now() - lastSync < 5000)) return;
    const at = sent; // an answer from before your last change is old news
    try { const j = await ask('/api/state'); if (sent === at && !waiting && (mode !== 'in' || JSON.stringify(j.state) !== JSON.stringify(S))) setState(j.state); lastSync = Date.now(); }
    catch (e) {
      if (e.out) { const was = mode; S = null; mode = 'out'; if (was === 'in') loginMsg = 'You were logged out. Log in again to carry on.'; closeDlg(); render(); }
      else if (!S) { mode = 'down'; render(); }
    }
  }
  const focusK = (...ks) => { for (const k of ks) { const el = root.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (el && !el.disabled) { el.focus(); return; } } };
  // Do something, then say so. `now` changes the page straight away; `undo` is what the Undo button sends.
  async function act(a, q, o = {}) {
    if (o.now) { o.now(); render(); drawRaid(); }
    if (o.btn) { o.btn.disabled = true; o.btn.setAttribute('aria-busy', 'true'); }
    try {
      const j = await send(a, q);
      if (o.then) o.then(j);
      if (o.msg) toast(typeof o.msg === 'function' ? o.msg(j) : o.msg, o.undo);
      return j;
    } catch (e) { if (o.btn) { o.btn.disabled = false; o.btn.removeAttribute('aria-busy'); } fail(e); return null; }
  }

  /* ---------- Shared pieces ---------- */
  const out = root.querySelector('#rp-view');
  const head = root.querySelector('#rp-head');
  const acct = root.querySelector('#rp-acct');
  // (i) beside your name: what every tab is for. Opens on hover, tap or Enter.
  const INFO = { // Tibor's texts
    week: 'An overview of every raid planned for this week and future weeks, and which groups are going. Tap a raid to see who is going.',
    planner: 'Where raids get set up. Pick a day, time, raid and group, then everyone taps to join. Mark raids as done or cancel them here too.',
    availability: 'Tell your friends which days you can play, and add a note if you like. You can also see their days and any notes they added.',
    rosters: 'All your characters. Add them here first, so you can bring them to groups. You can also see the characters of the people you are in a group with.',
    groups: 'Create 4-man or 8-man groups for every character. Make one and send your friends an invite to join.'
  };
  const info = document.createElement('div'); let infoPin = false, infoT;
  info.className = 'rp-infobox'; info.id = 'rp-infobox'; info.hidden = true; info.setAttribute('role', 'region'); info.setAttribute('aria-label', 'How it works'); acct.after(info);
  function showInfo(on, pin) {
    clearTimeout(infoT); infoPin = !!(on && pin);
    if (on) info.innerHTML = '<p class="rp-infonew"><b>New here?</b> Start with Rosters, then Groups.</p><dl>' + TABS.map(([k, n]) => '<div' + (k === view.tab ? ' class="now"' : '') + '><dt>' + n + (k === view.tab ? '<small>You are here</small>' : '') + '</dt><dd>' + INFO[k] + '</dd></div>').join('') + '</dl>';
    info.hidden = !on; const b = acct.querySelector('.rp-info'); if (b) b.setAttribute('aria-expanded', !!on);
  }
  document.addEventListener('pointerover', (e) => { // hover, mouse only
    if (e.pointerType !== 'mouse' || infoPin) return;
    const over = e.target.closest && e.target.closest('.rp-info, .rp-infobox');
    if (over) { clearTimeout(infoT); if (info.hidden) showInfo(true); } else if (!info.hidden) { clearTimeout(infoT); infoT = setTimeout(() => showInfo(false), 200); }
  });
  document.addEventListener('pointerdown', (e) => { if (!info.hidden && !e.target.closest('.rp-info, .rp-infobox')) showInfo(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !info.hidden) showInfo(false); });
  function renderHead() {
    root.classList.toggle('rp-in', mode === 'in');
    if (mode !== 'in') showInfo(false);
    acct.innerHTML = mode === 'in' ? '<button type="button" class="rp-info" data-act="info" data-k="info" aria-expanded="' + !info.hidden + '" aria-controls="rp-infobox" aria-label="How it works"><span aria-hidden="true">i</span></button><button type="button" class="rp-acct rp-frtop" data-act="friends" data-k="friends">' + PEOPLE_SVG + '<span>Friends</span><small>' + friends().length + '</small></button><button type="button" class="rp-acct" data-act="account" data-k="acct" aria-label="Your account: ' + esc(me().name) + '">' + dot(me()) + '<span>' + esc(me().name) + '</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' : '';
    if (mode !== 'in') { head.innerHTML = ''; return; }
    head.innerHTML = '<div class="rp-tabs" role="tablist" aria-label="Raid planner">' + TABS.map(([k, n]) =>
      '<button type="button" role="tab" id="rp-tab-' + k + '" aria-controls="rp-view" aria-selected="' + (view.tab === k) + '" tabindex="' + (view.tab === k ? 0 : -1) + '" data-tab="' + k + '">' + n + '</button>').join('') + '</div>' + inviteBar();
  }
  function inviteBar() { // stays on every tab until you join or say no
    if (!pending || !invited) return '';
    return '<div class="rp-invbar" role="region" aria-label="Invite"><p>You\u2019re invited to <b>' + esc(invited.name) + '</b></p><div class="rp-row"><button type="button" class="rp-btn go" data-act="openinvite" data-k="oi">Join</button><button type="button" class="rp-btn" data-act="noinvite">No thanks</button></div></div>';
  }
  function weekNav() {
    const o = wkOffset(view.wk);
    const tag = o === 0 ? 'This week' : o === 1 ? 'Next week' : o === -1 ? 'Last week' : o < 0 ? (-o) + ' weeks ago' : 'In ' + o + ' weeks';
    return '<div class="rp-weeknav"><button type="button" class="rp-icobtn" data-act="wk" data-v="-1" data-k="wk-1" aria-label="Previous week"' + (o <= -WK_BACK ? ' disabled' : '') + '>‹</button>' +
      '<h2 class="rp-wklabel">' + weekLabel(view.wk) + ' <span class="rp-tag' + (o < 0 ? ' past' : '') + '">' + tag + '</span></h2>' +
      '<button type="button" class="rp-icobtn" data-act="wk" data-v="1" data-k="wk1" aria-label="Next week"' + (o >= WK_AHEAD ? ' disabled' : '') + '>›</button>' +
      (o !== 0 ? '<button type="button" class="rp-link" data-act="wknow" data-k="wknow">Back to this week</button>' : '') + '</div>';
  }
  const raidTitle = (r) => esc(RAID[r.raid].n) + ' <span class="rp-diff">' + esc(r.diff) + '</span>';
  function countLine(r) {
    const s = spots(r);
    return '<span class="rp-count"><span class="rp-cnt sup">' + roleIcon('sup') + s.sup + '/' + s.supMax + '<span class="rp-vh"> supports</span></span><span class="rp-cnt dps">' + roleIcon('dps') + s.dps + '/' + s.dpsMax + '<span class="rp-vh"> DPS</span></span></span>';
  }
  function calendar(cell) {
    const ti = todayIdx(view.wk);
    return '<div class="rp-cal">' + DAYS.map((d, i) =>
      '<section class="rp-day' + (i === ti ? ' today' : '') + '" aria-label="' + DAYS_LONG[i] + ' ' + fmtDay(dayDate(view.wk, i)) + '">' +
      '<div class="rp-dayhead"><b>' + d + '</b><span>' + fmtDay(dayDate(view.wk, i)) + '</span>' + (i === ti ? '<span class="rp-tag">Today</span>' : '') + '</div>' + cell(i) + '</section>').join('') + '</div>';
  }
  function freeLine(i) { // how many of YOUR characters are already booked that day
    const n = raidsOf(view.wk).filter((r) => r.day === i && live(r)).reduce((t, r) => t + r.who.filter((id) => { const c = C(id); return c && c.pid === S.me; }).length, 0);
    return '<p class="rp-freeline' + (n ? ' all' : ' none') + '" title="How many of your characters are booked into raids this day">Your characters: ' + n + '<span class="rp-vh"> booked</span></p>';
  }

  /* ---------- Week: overview only ---------- */
  function rWeek() {
    let h = weekNav() + '<p class="rp-help"><b>Your week at a glance:</b> every raid that is planned and which group is going. Gold ones are raids you are in. Tap one to see the parties and move people.</p>';
    h += calendar((i) => {
      const rs = raidsOf(view.wk).filter((r) => r.day === i);
      return freeLine(i) + (rs.length ? rs.map((r) => {
        const g = r.group && G(r.group), s = spots(r);
        const st = r.st === 'done' ? '<span class="rp-st-done">\u2713 Done</span>' : r.st === 'cancelled' ? '<span class="rp-st-cx">Cancelled</span>' :
          s.n === s.size ? '<span class="rp-full">Full</span>' : '<span class="rp-left' + (s.size - s.n < 3 ? ' few' : '') + '">' + openText(s) + '</span>';
        return '<button type="button" class="rp-raid' + (iAmIn(r) && live(r) ? ' mine' : '') + (r.st ? ' ' + r.st : '') + (g ? ' hasg' : '') + '"' + gCol(g) + ' data-act="show" data-id="' + r.id + '" data-k="sh' + r.id + '">' +
          '<span class="rp-time">' + r.time + '</span><span class="rp-rname">' + raidTitle(r) + '</span>' + gLine(g, r) +
          '<span class="rp-rfoot">' + st + (iAmIn(r) && live(r) ? '<span class="rp-youin">You\u2019re in</span>' : '') + '</span></button>';
      }).join('') : '<p class="rp-empty">No raids</p>');
    });
    return h;
  }

  /* ---------- Raid planner: calendar where you plan and join ---------- */
  function rPlanner() {
    const past = isPastWk(view.wk), o = wkOffset(view.wk);
    const mineToCopy = raidsOf(view.wk).filter((r) => r.by === S.me && live(r) && !r.rep).length;
    let h = weekNav() + (past ? '<p class="rp-help">This week is over. You can still tick raids as done.</p>' :
      '<div class="rp-planbar"><p class="rp-help"><b>Plan raids and join them here.</b> Tap <b>+ Plan a raid</b> on a day, and pick a group to add everyone in it at once. Tap a raid to see the parties and move people. Tick <b>Done</b> when it is finished.</p>' +
      (o < WK_AHEAD ? '<button type="button" class="rp-btn copy" data-act="copyweek" data-k="copyweek"' + (mineToCopy ? '' : ' disabled') + '>' + COPY_SVG + 'Copy my raids to next week' + (mineToCopy ? ' (' + mineToCopy + ')' : '') + '</button>' : '') + '</div>');
    h += calendar((i) => {
      const rs = raidsOf(view.wk).filter((r) => r.day === i);
      return (past ? '' : '<button type="button" class="rp-plan" data-act="plan" data-v="' + i + '" data-k="pl' + i + '">+ Plan a raid</button>') + freeLine(i) +
        rs.map((r) => {
          const s = spots(r), g = r.group && G(r.group), mine = iAmIn(r);
          const list = r.who.map(C).filter(Boolean).sort((a, b) => (a.role === b.role ? 0 : a.role === 'sup' ? -1 : 1));
          const head = '<div class="rp-chead"><span class="rp-time">' + r.time + '</span><button type="button" class="rp-rname rp-openraid" data-act="show" data-id="' + r.id + '" data-k="op' + r.id + '" title="See the parties">' + raidTitle(r) + '</button>' + gLine(g, r) + (r.st ? '' : countLine(r)) + '</div>';
          const tick = canTick(r) && r.st !== 'cancelled'
            ? '<label class="rp-done"><input type="checkbox" data-act="done" data-id="' + r.id + '" data-k="dn' + r.id + '"' + (r.st === 'done' ? ' checked' : '') + '>' + 'Done' + '</label>' : '<span></span>';
          const cx = canTick(r) && !r.st ? '<button type="button" class="rp-cx" data-act="cancel" data-id="' + r.id + '" data-k="cx' + r.id + '" aria-label="Cancel this raid" title="Cancel raid">\u2715<span class="rp-cxl">Cancel</span></button>'
            : canTick(r) && r.st === 'cancelled' ? '<button type="button" class="rp-link" data-act="uncancel" data-id="' + r.id + '" data-k="ux' + r.id + '">Bring back</button>' : '';
          if (r.st) { // closed: done or cancelled
            return '<article class="rp-card2 closed ' + r.st + (g ? ' hasg' : '') + '"' + gCol(g) + '>' + head +
              '<p class="rp-closed">' + (r.st === 'done' ? '<span class="rp-st-done">\u2713 Completed</span> · ' + plural(s.n, 'player') : '<span class="rp-st-cx">Cancelled</span>') + '</p>' +
              '<div class="rp-cardfoot">' + tick + cx + '</div></article>';
          }
          return '<article class="rp-card2' + (mine ? ' mine' : '') + (g ? ' hasg' : '') + '"' + gCol(g) + '>' + head +
            '<ul class="rp-who">' + list.map((c) => '<li>' + roleIcon(c.role) + '<span class="rp-wn">' + esc(c.name) + '</span>' + dot(P(c.pid)) + '</li>').join('') +
            (s.size - s.n ? '<li class="rp-open' + (s.size - s.n < 3 ? ' few' : '') + '">' + openText(s) + '</li>' : '') + '</ul>' +
            (past ? '' : '<div class="rp-cardbtns">' + (mine ? '<button type="button" class="rp-btn" data-act="leave" data-id="' + r.id + '" data-k="lv' + r.id + '">I can\u2019t make it</button>' :
              s.n < s.size ? '<button type="button" class="rp-btn go" data-act="join" data-id="' + r.id + '" data-k="jn' + r.id + '">Join</button>' : '<span class="rp-full">Full</span>') + '</div>') +
            '<div class="rp-cardfoot">' + tick + cx + '</div></article>';
        }).join('');
    });
    return h;
  }

  /* ---------- Availability ---------- */
  const usualHere = () => !!S.usual && view.wk >= S.usual.wk; // the usual week reaches this week
  function usualBox() {
    const v = freeOf(view.wk, S.me), on = usualHere() && S.usual.v.every((x, i) => x === v[i]);
    return '<label class="rp-keep rp-usual"><input type="checkbox" data-act="usual" data-k="usual"' + (on ? ' checked' : '') + '><span><b>This is my usual week</b><small>' +
      (on ? 'These days are filled in every week. You can still change a single week.' : usualHere() ? 'You changed this week only. Tick this to use these days every week instead.' : 'Tick this to fill in these days every week.') + '</small></span></label>';
  }
  function rAvail() {
    const mine = freeOf(view.wk, S.me);
    let h = weekNav() + '<h2 class="rp-h">When are you free, ' + esc(me().name) + '?</h2><p class="rp-help"><b>Show your friends which days you can play.</b> Tap a day: once for <b class="rp-y">free</b>, twice for <b class="rp-n">not free</b>, three times to clear it.</p>';
    h += '<div class="rp-mydays">' + DAYS.map((d, i) => {
      const v = mine[i], note = noteOf(view.wk, S.me, i), st = v === 1 ? 'Free' : v === 0 ? 'Not free' : 'Not set';
      return '<div class="rp-dcol"><button type="button" class="rp-myday ' + (v === 1 ? 'yes' : v === 0 ? 'no' : 'unset') + '" aria-label="' + DAYS_LONG[i] + ' ' + fmtDay(dayDate(view.wk, i)) + ': ' + st + '. Tap to change" data-act="free" data-v="' + i + '" data-k="fr' + i + '">' +
        '<b>' + d + '</b><small>' + fmtDay(dayDate(view.wk, i)) + '</small><span class="rp-st">' + (v === 1 ? '<span class="rp-stico" aria-hidden="true">✓</span>Free' : v === 0 ? '<span class="rp-stico" aria-hidden="true">✕</span>Not free' : 'Not set') + '</span></button>' +
        '<button type="button" class="rp-notebtn' + (note ? ' has' : '') + '" data-act="note" data-v="' + i + '" data-k="nt' + i + '" aria-label="' + (note ? 'Edit note for ' + DAYS_LONG[i] + (keepOn(i) ? ', every week: ' : ': ') + esc(note) : 'Add a note for ' + DAYS_LONG[i]) + '">' + NOTE_SVG + '<span>' + (note ? (keepOn(i) ? '\u21bb ' : '') + esc(note) : '+ Add note') + '</span></button></div>';
    }).join('') + '</div>';
    h += '<div class="rp-row"><button type="button" class="rp-btn" data-act="allfree" data-k="allfree">I\u2019m free all week</button></div>' + (isPastWk(view.wk) ? '' : usualBox());
    h += '<h2 class="rp-h">Everyone</h2><div class="rp-scroll"><table class="rp-av"><caption class="rp-vh">Who is free, ' + weekLabel(view.wk) + '</caption><thead><tr><th scope="col"><span class="rp-vh">Player</span></th>' +
      DAYS.map((d) => '<th scope="col">' + d + '</th>').join('') + '</tr></thead><tbody>' +
      S.players.filter((p) => shareGroup(p.id)).map((p) => '<tr' + (p.id === S.me ? ' class="me"' : '') + '><th scope="row">' + dot(p) + '<span class="rp-pn">' + esc(p.name) + '</span></th>' + freeOf(view.wk, p.id).map((v, i) => {
        const w = v === 1 ? 'free' : v === 0 ? 'not free' : 'not set', note = noteOf(view.wk, p.id, i);
        const inner = '<span aria-hidden="true">' + (v === 1 ? '✓' : v === 0 ? '✕' : '') + '</span>';
        return '<td>' + (note
          ? '<button type="button" class="rp-avc ' + (v === 1 ? 'yes' : v === 0 ? 'no' : 'unset') + ' has-note" data-note="' + esc(note) + '" data-who="' + esc(p.name + ', ' + DAYS_LONG[i]) + '" aria-label="' + esc(p.name) + ', ' + DAYS_LONG[i] + ': ' + w + '. Note: ' + esc(note) + '">' + inner + '</button>'
          : '<span class="rp-avc ' + (v === 1 ? 'yes' : v === 0 ? 'no' : 'unset') + '" title="' + esc(p.name) + ', ' + DAYS_LONG[i] + ': ' + w + '">' + inner + '<span class="rp-vh">' + w + '</span></span>') + '</td>';
      }).join('') + '</tr>').join('') +
      '</tbody></table></div><p class="rp-legend"><span class="rp-avc yes" aria-hidden="true">✓</span> free <span class="rp-avc no" aria-hidden="true">✕</span> not free <span class="rp-avc unset" aria-hidden="true"></span> not set <span class="rp-avc unset has-note" aria-hidden="true"></span> has a note (hover or tap it)</p>';
    return h;
  }

  /* ---------- Weekly raids: what each character has done this week and what is left ---------- */
  const WEEKLY = 3; // raids per character per week that give gold
  const marked = (wk, cid, k) => (((S.marks || {})[wk] || {})[cid] || []).includes(k);
  const doneRaid = (wk, cid, k) => S.raids.find((r) => r.wk === wk && r.raid === k && r.st === 'done' && r.who.includes(cid));
  const didIt = (wk, cid, k) => marked(wk, cid, k) || !!doneRaid(wk, cid, k);
  const canDo = (c) => RAIDS.filter((r) => c.ilvl >= Math.min(...Object.values(r.d)));
  function weeklyOf(c) { // picked by the player, or else this week's done and planned raids, filled up with the hardest ones the character can enter
    if (c.pick) return c.pick.filter((k) => RAID[k]);
    const top = (r) => Math.max(...Object.entries(r.d).filter(([n, v]) => c.ilvl >= v && !/^Extreme/.test(n)).map(([, v]) => v), 0);
    const wk = startWeek(), sure = (k) => didIt(wk, c.id, k) ? 2 : S.raids.some((x) => x.wk === wk && x.raid === k && !x.st && x.who.includes(c.id)) ? 1 : 0;
    const hard = canDo(c).map((r) => [r.k, top(r)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const three = hard.slice().sort((a, b) => sure(b) - sure(a)).slice(0, WEEKLY); return hard.filter((k) => three.includes(k));
  }
  function weekRow(c, editable) {
    const wk = startWeek(), base = weeklyOf(c), ks = base.concat(RAIDS.map((r) => r.k).filter((k) => !base.includes(k) && didIt(wk, c.id, k)));
    const n = ks.filter((k) => didIt(wk, c.id, k)).length;
    return '<span class="rp-wk" role="group" aria-label="Raids of ' + esc(c.name) + ' this week">' + ks.map((k) => {
      const done = didIt(wk, c.id, k), r = !done && S.raids.find((x) => x.wk === wk && x.raid === k && !x.st && x.who.includes(c.id));
      const inner = '<i aria-hidden="true">' + (done ? '\u2713' : '') + '</i>' + esc(RAID[k].n) + (r ? ' <small>' + DAYS[r.day] + '</small>' : '');
      return editable ? '<button type="button" class="rp-wr' + (done ? ' done' : '') + '" data-act="mark" data-id="' + c.id + '" data-v="' + k + '" data-k="wr' + c.id + k + '" aria-pressed="' + done + '" title="' + (done ? 'Done this week' : 'Tap when it is done') + '">' + inner + '</button>'
        : '<span class="rp-wr' + (done ? ' done' : '') + '">' + inner + '<span class="rp-vh">' + (done ? ' done' : ' not done yet') + '</span></span>';
    }).join('') + (ks.length ? '<b class="rp-wn2">' + n + '/' + ks.length + '</b>' : '<span class="rp-empty">No raids picked</span>') +
      (editable ? '<button type="button" class="rp-mv rp-wpick" data-act="pickraids" data-id="' + c.id + '" data-k="pr' + c.id + '" aria-label="Choose the weekly raids of ' + esc(c.name) + '" title="Choose raids">\u270e</button>' : '') + '</span>';
  }
  function pickDialog(c) {
    const on = weeklyOf(c), full = on.length >= WEEKLY;
    openDlg(dHead('Weekly raids of ' + esc(c.name)) + '<p class="rp-dsub">Pick up to ' + WEEKLY + '. They reset every Wednesday.</p><form class="rp-dform" data-act="pickraids" data-id="' + c.id + '"><fieldset class="rp-wpicks"><legend class="rp-vh">Raids</legend>' +
      canDo(c).slice().reverse().map((r) => '<label class="rp-pick"><input type="checkbox" name="raid" value="' + r.k + '"' + (on.includes(r.k) ? ' checked' : full ? ' disabled' : '') + '><span>' + r.n + '<small>' + r.s + ' players</small></span></label>').join('') +
      '</fieldset><div class="rp-row"><button type="submit" class="rp-btn go">Save</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
    dlg.querySelector('input:checked, input').focus();
  }

  /* ---------- Rosters ---------- */
  const isMain = (c) => { const pl = P(c.pid); return !!pl && pl.main === c.id; };
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>';
  function charRow(c, editable, groups) { // groups = the tags under a friend's character
    const main = isMain(c);
    const star = editable
      ? '<button type="button" class="rp-star' + (main ? ' on' : '') + '" data-act="main" data-id="' + c.id + '" data-k="st' + c.id + '" aria-pressed="' + main + '" aria-label="' + esc(c.name) + (main ? ' is your main' : ': make this your main') + '" title="' + (main ? 'Your main' : 'Make this your main') + '">' + STAR + '</button>'
      : (main ? '<span class="rp-star on static" title="Main character">' + STAR + '<span class="rp-vh">Main character</span></span>' : '<span class="rp-star static"></span>');
    return '<li class="rp-ch' + (main ? ' main' : '') + '">' + classIcon(c.cls, 30) + (editable ? '<button type="button" class="rp-cn rp-edit" data-act="editchar" data-id="' + c.id + '" data-k="ed' + c.id + '" title="Change name, class or item level">' : '<span class="rp-cn">') + '<b>' + esc(c.name) + (main ? ' <span class="rp-mainlbl">Main</span>' : '') + '</b><small>' + esc(c.cls) + ' · ' + c.ilvl + (editable ? ' <span class="rp-pen" aria-hidden="true">\u270e</span><span class="rp-vh"> Change</span>' : '') + '</small>' + (editable ? '</button>' : '</span>') + weekRow(c, editable) + (groups || '') + star +
      (editable ? '<button type="button" class="rp-rolebtn ' + c.role + '" data-act="role" data-id="' + c.id + '" data-k="ro' + c.id + '" aria-label="' + esc(c.name) + ' is ' + (c.role === 'sup' ? 'Support' : 'DPS') + '. Tap to switch">' + roleIcon(c.role) + '<span class="rp-rbl">' + (c.role === 'sup' ? 'Support' : 'DPS') + '</span></button>' +
        '<button type="button" class="rp-x" data-act="delchar" data-id="' + c.id + '" data-k="x' + c.id + '" aria-label="Remove ' + esc(c.name) + '">×</button>'
        : '<span class="rp-rolelbl ' + c.role + '">' + roleIcon(c.role) + '<span class="rp-vh">' + (c.role === 'sup' ? 'Support' : 'DPS') + '</span></span>') + '</li>';
  }
  const charFields = (n, c1, i) =>
      '<label>Name<input name="name" required maxlength="16" autocomplete="off" placeholder="Character name" data-k="' + n + '"></label>' +
      '<label>Class<select name="cls" required data-k="' + c1 + '">' + SEL + '<option value="">Choose your class</option>' + CLASSES.map((c) => opt(c, false, classIcon(c), c)).join('') + '</select></label>' +
      '<label>Item level<input name="ilvl" type="number" inputmode="numeric" required min="1500" max="1800" value="1720" data-k="' + i + '"></label>' +
      '<fieldset class="rp-rolepick"><legend>Role</legend>' +
      '<label class="sup"><input type="radio" name="role" value="sup">' + roleIcon('sup') + 'Support</label>' +
      '<label class="dps"><input type="radio" name="role" value="dps" checked>' + roleIcon('dps') + 'DPS</label></fieldset>';
  function rRosters() {
    const mine = myChars();
    let h = mine.length || pending ? '' : '<div class="rp-box rp-hello"><h2 class="rp-h">Welcome, ' + esc(me().name) + '!</h2><p>Start by adding your characters. Then make a group and send your friends the invite link, or open a link they sent you.</p></div>';
    h += '<p class="rp-help"><b>All your characters.</b> Add each one once, then you can bring it to any group or raid. Tap a raid when that character has done it this week. Raids marked <b>Done</b> on the Raid planner are ticked for you. The star marks your main.</p><section class="rp-box"><h2 class="rp-h">Your characters</h2>';
    h += mine.length ? '<ul class="rp-chars">' + mine.map((c) => charRow(c, true)).join('') + '</ul>' : '<p class="rp-empty">No characters yet. Add your first one below.</p>';
    if (mine.length && !myGroups().length && !pending) h += '<div class="rp-next"><button type="button" class="rp-btn go big" data-act="nextgroup" data-k="next">Next: make a group</button><p>Then send your friends the link so they can join.</p></div>'; // gone as soon as you are in a group
    if (mine.length && !view.addChar) h += '<button type="button" class="rp-btn go big rp-openadd" data-act="openadd" data-k="openadd">' + PLUS_SVG + 'Add character</button></section>';
    else h += '<form class="rp-addform" data-act="addchar"><div class="rp-addhead"><h3>Add a character</h3>' + (mine.length ? '<button type="button" class="rp-x" data-act="closeadd" data-k="closeadd" aria-label="Cancel adding a character" title="Cancel">\u00d7</button>' : '') + '</div>' +
      charFields('an', 'ac', 'ai') +
      '<button type="submit" class="rp-btn go">' + PLUS_SVG + 'Add character</button></form></section>';
    const others = S.players.filter((p) => p.id !== S.me && shareGroup(p.id));
    h += '<h2 class="rp-h">People in your groups</h2>' + (others.length ? '' : '<p class="rp-empty">Join a group to see other people\u2019s characters here.</p>') + '<div class="rp-others">' + others.map((p) => {
      const cs = S.chars.filter((c) => c.pid === p.id).sort(byMain);
      return '<section class="rp-box small" style="--c:' + p.color + '"><h3>' + dot(p) + esc(p.name) + '<small>' + plural(cs.length, 'character') + '</small></h3>' +
        (cs.length ? '<ul class="rp-chars">' + cs.map((c) => charRow(c, false)).join('') + '</ul>' : '<p class="rp-empty">No characters yet</p>') + '</section>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- Groups ---------- */
  const GRIP = '<svg viewBox="0 0 10 16" aria-hidden="true" fill="currentColor"><circle cx="2.5" cy="2.5" r="1.5"/><circle cx="7.5" cy="2.5" r="1.5"/><circle cx="2.5" cy="8" r="1.5"/><circle cx="7.5" cy="8" r="1.5"/><circle cx="2.5" cy="13.5" r="1.5"/><circle cx="7.5" cy="13.5" r="1.5"/></svg>';
  let lift = null, drag = null, dragEnd = 0;
  function moveSeat(gid, user, to, quiet) { // whoever sits there takes the old spot
    const g = T(gid), i = g ? g.slots.findIndex((m) => m && m.p === user) : -1; lift = null;
    if (i < 0 || i === to || to < 0 || to >= g.slots.length) { render(); drawRaid(); return; }
    const m = g.slots[i], c = C(m.c);
    act(g.raid ? 'spot' : 'move', { id: gid, user, to }, { now: () => {
      if (g.raid) { const r = S.raids.find((x) => x.id === gid), q = g.slots.map((x) => x && x.c); [q[i], q[to]] = [q[to], q[i]]; r.seats = q; } else { const h = G(gid); [h.slots[i], h.slots[to]] = [h.slots[to], h.slots[i]]; }
    } });
    focusK('gr' + gid + m.c); const said = c && c.name + ' is now in spot ' + (to + 1) + '.', live2 = dlg.querySelector('.rp-said'); // a pop-up covers the toast
    if (g.raid) { if (live2) live2.textContent = said; } else if (!quiet && c) toast(said);
  }
  // Drag: the whole row with a mouse, the dots with a finger (so the page still scrolls)
  root.addEventListener('pointerdown', (e) => {
    const li = e.target.closest('.rp-slot:not(.empty):not(.fixed)'); if (!li || drag || e.button || lift || e.target.closest('.kick') || (e.pointerType !== 'mouse' && !e.target.closest('.rp-grip'))) return;
    const g = T(li.dataset.g), m = g && g.slots[+li.dataset.pos]; if (!m) return; const box = li.closest('dialog');
    drag = { li, g: g.id, user: m.p, id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, box, sy: box ? box.scrollTop : scrollY, on: false, over: null, late: false };
  });
  root.addEventListener('dragstart', (e) => { if (e.target.closest('.rp-slot')) e.preventDefault(); });
  function dragDraw() {
    const d = drag; if (!d || !d.on) return;
    const b = d.box && d.box.getBoundingClientRect(), top = b ? b.top + 50 : 90, end = b ? b.bottom - 50 : innerHeight - 100, el0 = d.box || window;
    if (d.cy < top) el0.scrollBy(0, -8); else if (d.cy > end) el0.scrollBy(0, 8); // near the edge: scroll along
    d.li.style.transform = 'translate(' + (d.cx - d.x) + 'px,' + (d.cy - d.y + (d.box ? d.box.scrollTop : scrollY) - d.sy) + 'px)';
    const el = document.elementFromPoint(d.cx, d.cy), t = el && el.closest('#raids .rp-slot'), over = t && t !== d.li && t.dataset.g === d.g ? t : null;
    if (over !== d.over) { if (d.over) d.over.classList.remove('over'); if (over) over.classList.add('over'); d.over = over; }
    requestAnimationFrame(dragDraw);
  }
  addEventListener('pointermove', (e) => {
    const d = drag; if (!d || e.pointerId !== d.id) return; d.cx = e.clientX; d.cy = e.clientY;
    if (!d.on && Math.hypot(d.cx - d.x, d.cy - d.y) > 5) { d.on = true; d.li.classList.add('drag'); root.classList.add('rp-dragging'); dragDraw(); }
  });
  function dragStop(drop) {
    const d = drag; if (!d) return; drag = null; if (!d.on) return;
    dragEnd = Date.now(); root.classList.remove('rp-dragging'); d.li.classList.remove('drag'); d.li.style.transform = '';
    const el = drop && document.elementFromPoint(d.cx, d.cy), t = el && el.closest('#raids .rp-slot');
    if (d.over) d.over.classList.remove('over');
    if (t && t !== d.li && t.dataset.g === d.g) moveSeat(d.g, d.user, +t.dataset.pos, true); else if (d.late) { render(); drawRaid(); }
  }
  addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) { drag.cx = e.clientX; drag.cy = e.clientY; dragStop(true); } });
  addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) dragStop(false); });
  addEventListener('blur', () => dragStop(false));
  root.addEventListener('click', (e) => { if (Date.now() - dragEnd < 60) { e.stopPropagation(); e.preventDefault(); } }, true); // letting go is not a tap
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drag && drag.on) { e.preventDefault(); dragStop(false); return; }
    if (e.key === 'Escape' && lift && !dlg.open) { lift = null; render(); return; }
    const b = e.target.closest && e.target.closest('.rp-grip'); if (!b || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    const g = T(b.dataset.id), i = +b.dataset.v, m = g && g.slots[i]; e.preventDefault(); if (m) moveSeat(g.id, m.p, i + (e.key === 'ArrowUp' ? -1 : 1));
  });
  // One spot of a group or raid. o.fixed = just show it, o.raid = no swapping or removing here
  const slotRow = (g, m, i, o = {}) => {
    const at = '" data-g="' + g.id + '" data-pos="' + i + '">', num = '<span class="rp-sn" aria-hidden="true">' + (i + 1) + '</span>';
    const up = lift && lift.g === g.id ? lift.user : null; // someone was picked up with a tap: every other spot says "Move here"
    const here = up && !(m && m.p === up) ? '<button type="button" class="rp-btn rp-here" data-act="dropat" data-id="' + g.id + '" data-v="' + i + '" aria-label="Move to spot ' + (i + 1) + '">Move here</button>' : '';
    if (!m) return '<li class="rp-slot empty' + at + (o.fixed ? '' : '<span class="rp-grip ghost" aria-hidden="true"></span>') + num + '' + (o.fixed || o.raid || here ? '<span class="rp-open2">Open spot</span>' : '<button type="button" class="rp-addfr" data-act="addfriend" data-id="' + g.id + '" data-v="' + i + '" data-k="af' + g.id + i + '" aria-label="Add a friend to spot ' + (i + 1) + ' of ' + esc(g.name) + '">+ Add a friend</button>') + here + '</li>';
    const c = C(m.c), pl = P(m.p); if (!c || !pl) return '';
    const me = m.p === S.me, k = g.id + c.id;
    const n = o.fixed ? num : '<button type="button" class="rp-grip" data-act="grip" data-id="' + g.id + '" data-v="' + i + '" data-k="gr' + k + '" aria-pressed="' + (up === m.p) + '" aria-label="Move ' + esc(c.name) + ', spot ' + (i + 1) + '" title="Drag to move">' + GRIP + '</button>' + num;
    const who = roleIcon(c.role) + classIcon(c.cls, 24) + '<span class="rp-cn"><b>' + esc(c.name) + '</b><small>' + dot(pl) + esc(pl.name) + ' · ' + c.ilvl + '</small></span>';
    if (o.raid) return '<li class="rp-slot' + (me ? ' me' : '') + (o.fixed ? ' fixed' : '') + (up === m.p ? ' up' : '') + at + n + who + here + '</li>';
    return '<li class="rp-slot' + (me ? ' me' : '') + (up === m.p ? ' up' : '') + at + n +
      (me ? '<button type="button" class="rp-swap" data-act="swap" data-id="' + g.id + '" data-v="' + i + '" data-k="sw' + g.id + '" aria-label="' + esc(c.name) + ', your character. Tap to swap to another character" title="Swap character">' + who + '<span class="rp-swapic" aria-hidden="true">\u21c4</span></button>' : who) +
      (here || '<span class="rp-slotbtns">' +
      (me ? '<span class="rp-mv ghost" aria-hidden="true"></span>' : '<button type="button" class="rp-mv kick" data-act="kick" data-id="' + g.id + '" data-v="' + i + '" data-k="kk' + k + '" aria-label="Remove ' + esc(pl.name) + ' (' + esc(c.name) + ') from ' + esc(g.name) + '" title="Remove from group">\u2715</button>') +
      '</span>') + '</li>';
  };
  const parties = (g, o) => {
    const party = (from, label) => '<div class="rp-party">' + (label ? '<h' + (o && o.raid ? 3 : 4) + '>' + label + '</h' + (o && o.raid ? 3 : 4) + '>' : '') + '<ol class="rp-slots" start="' + (from + 1) + '">' + g.slots.slice(from, from + 4).map((m, j) => slotRow(g, m, from + j, o)).join('') + '</ol></div>';
    return '<div class="rp-parties">' + (g.slots.length === 8 ? party(0, 'Party 1') + party(4, 'Party 2') : party(0, '')) + '</div>';
  };
  function rGroups() {
    const mine = myGroups();
    const card = (g) => {
      const size = gSize(g), n = gMembers(g).length, full = n >= size;
      const sup = gMembers(g).filter((m) => { const c = C(m.c); return c && c.role === 'sup'; }).length;
      return '<section class="rp-box group"' + gCol(g) + ' aria-label="' + esc(g.name) + '"><h3><span class="rp-gname">' + esc(g.name) + '</span>' +
        '<button type="button" class="rp-mv" data-act="rename" data-id="' + g.id + '" data-k="rn' + g.id + '" aria-label="Rename ' + esc(g.name) + '" title="Rename group">\u270e</button></h3>' +
        '<p class="rp-gcount2"><b>' + n + ' of ' + size + '</b> ' + (full ? '· Full' : '· ' + plural(size - n, 'spot') + ' open') +
        ' <span class="rp-cnt sup">' + roleIcon('sup') + sup + '/' + size / 4 + '<span class="rp-vh"> supports</span></span><span class="rp-cnt dps">' + roleIcon('dps') + (n - sup) + '/' + (size - size / 4) + '<span class="rp-vh"> DPS</span></span></p>' +
        parties(g) +
        '<button type="button" class="rp-dcbtn' + (g.discord ? ' on' : '') + '" data-act="discord" data-id="' + g.id + '" data-k="dc' + g.id + '">' + DISCORD + '<span>Discord reminders</span><b>' + (g.discord ? 'On' : 'Off') + '</b></button>' +
        '<div class="rp-cardbtns rp-gbtns">' + (full ? '' : '<button type="button" class="rp-btn invite" data-act="invite" data-id="' + g.id + '" data-k="iv' + g.id + '">' + LINK_SVG + 'Copy invite link</button>') +
        (full ? '' : '<button type="button" class="rp-link" data-act="newlink" data-id="' + g.id + '" data-k="nl' + g.id + '" title="Makes a new invite link. The old one stops working.">' + NEW_SVG + 'New link</button>') +
        '<button type="button" class="rp-link leave" data-act="leavegroup" data-id="' + g.id + '" data-k="lg' + g.id + '">' + LEAVE_SVG + 'Leave group</button></div></section>';
    };
    const col = (size) => {
      const gs = mine.filter((g) => gSize(g) === size);
      return '<section class="rp-gcol" aria-labelledby="rp-gc' + size + '"><h2 class="rp-h" id="rp-gc' + size + '">' + size + '-player groups <small>' + gs.length + '</small></h2>' +
        (gs.length ? gs.map(card).join('') : '<p class="rp-empty">No ' + size + '-player groups yet.</p>') + '</section>';
    };
    let h = '<p class="rp-help"><b>The teams you raid with.</b> Make a group of 4 or 8 and send your friends the invite link. Drag people to change their spot.</p><div class="rp-gtop">' + (view.addOpen ? '' : '<button type="button" class="rp-btn go big" data-act="opengroup" data-k="og">' + PLUS_SVG + 'Make a group</button>') +
      '<form class="rp-joinbar" data-act="joincode"><label for="rp-jc">Got an invite?</label><input id="rp-jc" name="code" required maxlength="80" autocomplete="off" placeholder="Paste link or code" data-k="jc"><button type="submit" class="rp-btn">Join</button></form></div>' +
      '<p class="rp-hint2">You can put a different character in each group. Invite links work for 7 days.</p>';
    const mc = myChars();
    if (view.addOpen && !mc.length) h += '<div class="rp-box rp-hello"><h2 class="rp-h">First, add a character</h2><p>A group is made of characters, so you need at least one.</p><div class="rp-row"><button type="button" class="rp-btn go" data-act="torosters">Go to Rosters</button><button type="button" class="rp-btn" data-act="closegroup">Cancel</button></div></div>';
    else if (view.addOpen) {
      h += '<form class="rp-box rp-newgroup" data-act="newgroup"><h3>Make a group</h3><div class="rp-ngrid"><label>Group name<input name="gname" required maxlength="24" placeholder="e.g. Thursday static" data-k="gn"></label>' +
        '<label>Your character<select name="char">' + SEL + mc.map((c) => opt(c.id, false, classIcon(c.cls), esc(c.name), '\u00b7 ' + esc(c.cls) + ' \u00b7 ' + (c.role === 'sup' ? 'Support' : 'DPS'))).join('') + '</select></label></div>' +
        '<fieldset><legend>How many players?</legend><div class="rp-seg rp-sizepick"><label><input type="radio" name="size" value="4"><span>4 players<small>Serca, Cathedral, Vestige</small></span></label><label><input type="radio" name="size" value="8" checked><span>8 players<small>Kazeros, Belgardin and more</small></span></label></div></fieldset>' +
        '<div class="rp-row"><button type="submit" class="rp-btn go">Make group</button><button type="button" class="rp-btn" data-act="closegroup">Cancel</button></div></form>';
    }
    h += '<div class="rp-gcols">' + col(4) + col(8) + '</div>';
    return h;
  }

  /* ---------- Dialogs (native <dialog>) ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'rp-dlg';
  dlg.setAttribute('aria-labelledby', 'rp-dlg-title');
  root.appendChild(dlg);
  let dlgReturn = null, confirmFn = null;
  const doneDlg = (...ks) => { dlgReturn = null; closeDlg(); if (ks.length) focusK(...ks); };
  function askSure(title, text, yes, fn) {
    openDlg(dHead(esc(title)) + '<p class="rp-dsub">' + text + '</p><div class="rp-row"><button type="button" class="rp-btn danger" data-act="yes">' + esc(yes) + '</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div>');
    confirmFn = fn; dlg.querySelector('.rp-row [data-act="close"]').focus();
  }
  function openDlg(html, back) {
    if (!dlg.open) dlgReturn = back || document.activeElement;
    root.appendChild(tEl); raidOpen = null; dlg.classList.remove('raid'); dlg.innerHTML = html;
    if (!dlg.open) dlg.showModal();
    const f = dlg.querySelector('form select, .rp-jc:not([disabled]), .rp-row button'); if (f) f.focus();
  }
  function closeDlg() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('cancel', (e) => { if (raidOpen && (lift || (drag && drag.on))) { e.preventDefault(); lift = null; dragStop(false); drawRaid(); } }); // Escape first puts the player back
  dlg.addEventListener('close', () => { if (dlg.open) return; moving = null; confirmFn = null; raidOpen = null; lift = null; root.appendChild(tEl); dlg.innerHTML = ''; const k = dlgReturn && dlgReturn.dataset && dlgReturn.dataset.k; render(); const el = k && root.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (el) el.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
  const dHead = (t) => '<div class="rp-dhead"><h2 id="rp-dlg-title">' + t + '</h2><button type="button" class="rp-x" data-act="close" aria-label="Close">×</button></div>';

  let planDraft = null, moving = null; // moving = the raid that gets another day or time
  /* Best day: who is free, from the Availability tab */
  const planPeople = () => { if (moving) { const r = S.raids.find((x) => x.id === moving.id), on = r ? r.who.map(C).filter(Boolean).map((c) => P(c.pid)).filter(Boolean) : []; if (on.length) return on; } const d = moving || planDraft, g = d.group && G(d.group); return g ? gMembers(g).map((m) => P(m.p)).filter(Boolean) : S.players.filter((p) => shareGroup(p.id)); };
  const freeOn = (i) => { const o = { yes: [], no: [], ask: [] }; planPeople().forEach((p) => { const v = freeOf(view.wk, p.id)[i]; o[v === 1 ? 'yes' : v === 0 ? 'no' : 'ask'].push(p.id === S.me ? 'You' : p.name); }); return o; };
  const firstDay = () => Math.max(0, wkOffset(view.wk) === 0 ? todayIdx(view.wk) : 0);
  function bestDay() { let b = -1, n = 0; for (let i = firstDay(); i < 7; i++) { const f = freeOn(i), v = f.yes.length * 100 - f.no.length; if (f.yes.length && v > n) { n = v; b = i; } } return b; }
  function dayPick() {
    const d = moving || planDraft, b = bestDay(), all = planPeople().length, f = freeOn(d.day), join = (l) => l.map(esc).join(', ');
    return '<div class="rp-seg days">' + DAYS.map((x, i) => { const n = freeOn(i).yes.length, old = i < firstDay();
      return '<label' + (i === b ? ' class="best"' : old ? ' class="over"' : '') + ' title="' + fmtDay(dayDate(view.wk, i)) + '"><input type="radio" name="day" value="' + i + '"' + (i === d.day ? ' checked' : '') + ' data-dl="day"><span>' + x + '<small>' + (old ? 'over' : n + '/' + all + '<i> free</i>') + '</small></span></label>'; }).join('') + '</div>' +
      '<div class="rp-best">' + (b < 0 ? '<p>Nobody has filled in Availability for this week yet.</p>' :
        (d.day === b ? '<p class="ok"><b>\u2713 ' + DAYS_LONG[b] + ' is the best day.</b> ' + f.yes.length + ' of ' + all + ' are free.</p>' :
          '<p><b>Best day: ' + DAYS_LONG[b] + '.</b> ' + freeOn(b).yes.length + ' of ' + all + ' are free.</p><button type="button" class="rp-btn" data-act="usebest" data-v="' + b + '">Pick ' + DAYS_LONG[b] + '</button>')) +
      (f.no.length ? '<p class="full">Not free on ' + DAYS_LONG[d.day] + ': ' + join(f.no) + '</p>' : '') + (b >= 0 && f.ask.length ? '<p class="full dim">Availability not set: ' + join(f.ask) + '</p>' : '') + '</div>';
  }
  /* Who still needs this raid */
  const canEnter = (c, k) => c.ilvl >= Math.min(...Object.values(RAID[k].d));
  const needs = (c, k) => canEnter(c, k) && !didIt(view.wk, c.id, k);
  const planChars = () => { const g = planDraft.group && G(planDraft.group); return g ? gMembers(g).map((m) => C(m.c)).filter(Boolean) : null; };
  const needN = (k) => { const cs = planChars(); return cs ? cs.filter((c) => needs(c, k)).length : new Set(S.chars.filter((c) => shareGroup(c.pid) && needs(c, k)).map((c) => c.pid)).size; };
  function needLine() {
    const d = planDraft, cs = planChars(), n = needN(d.raid), all = cs ? cs.length : planPeople().length;
    return '<p class="rp-need' + (n === all ? ' ok' : '') + '"><b>' + (n === all ? 'Everyone still needs ' : n + ' of ' + all + ' still need ') + esc(RAID[d.raid].n) + '</b> this week.</p>';
  }
  // Why a character can't go to a raid ('' = it can). s = the spots taken so far.
  const whyNot = (c, k, diff, booked, s, wk) => { const mil = RAID[k].d[diff]; return c.ilvl < mil ? 'Item level ' + mil + ' needed' : didIt(wk, c.id, k) ? 'Already did ' + RAID[k].n + ' this week' : booked.has(c.id) ? 'Already going to ' + RAID[k].n + ' this week' :
    c.role === 'sup' && s.sup >= s.supMax ? 'Support spots are full' : c.role === 'dps' && s.dps >= s.dpsMax ? 'DPS spots are full' : ''; };
  const bookedFor = (wk, k) => new Set(raidsOf(wk).filter((x) => x.raid === k && live(x)).flatMap((x) => x.who));
  function planTeam() { // who gets added when the whole group goes; the server picks in the same order
    const d = planDraft, g = d.group && G(d.group); if (!g) return needLine();
    let h = '<fieldset><legend>Who is going</legend><div class="rp-seg go">' + [['all', 'Everyone', 'Added right away'], ['open', 'People join themselves', 'One by one']].map(([k, n, s]) =>
      '<label><input type="radio" name="go" value="' + k + '"' + (k === d.go ? ' checked' : '') + ' data-dl="go"><span>' + n + '<small>' + s + '</small></span></label>').join('') + '</div></fieldset>';
    if (d.go !== 'all') return h + needLine();
    const size = RAID[d.raid].s, s = { sup: 0, dps: 0, supMax: size / 4, dpsMax: size - size / 4 }, booked = bookedFor(view.wk, d.raid);
    const rows = gMembers(g).slice().sort((a, b) => (b.p === S.me) - (a.p === S.me)).map((m) => { const c = C(m.c), why = whyNot(c, d.raid, d.diff, booked, s, view.wk); if (!why) s[c.role]++; return { c, why }; }).sort((a, b) => !!a.why - !!b.why);
    return h + needLine() + '<ul class="rp-who big rp-team" aria-label="Who is going">' + rows.map(({ c, why }) => '<li' + (why ? ' class="no"' : '') + '>' + roleIcon(c.role) + classIcon(c.cls, 26) +
      '<span class="rp-wn">' + esc(c.name) + (why ? ' <em>' + why + '</em>' : ' <small>' + c.ilvl + '</small>') + '</span>' + dot(P(c.pid)) + '<span class="rp-pn">' + esc(P(c.pid).name) + '</span></li>').join('') + '</ul>';
  }
  function redrawDays() { const s = dlg.querySelector('.rp-dayset'); s.innerHTML = '<legend>Day</legend>' + dayPick(); s.querySelector('input:checked').focus(); }
  function whenDialog(r) {
    moving = { id: r.id, day: r.day, time: r.time, group: r.group };
    openDlg(dHead('Move ' + raidTitle(r)) + '<p class="rp-dsub">Now: ' + DAYS_LONG[r.day] + ' ' + fmtDay(dayDate(r.wk, r.day)) + ', ' + r.time + '. Everyone stays in the raid.</p><form class="rp-dform" data-act="savewhen" data-id="' + r.id + '">' +
      '<fieldset class="rp-dayset"><legend>Day</legend>' + dayPick() + '</fieldset>' +
      '<label>Start time <span class="rp-hint">(server time)</span><input type="time" name="time" value="' + r.time + '" step="900" required data-dl="time"></label>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Move raid</button><button type="button" class="rp-btn" data-act="show" data-id="' + r.id + '">Back</button></div></form>');
    dlg.querySelector('[name="day"]:checked').focus();
  }
  function planDialog(day) {
    moving = null;
    if (!planDraft) planDraft = { raid: 'kazeros', diff: 'Hard', day, time: '20:00', group: (myGroups()[0] || {}).id || '', go: 'all', rep: false };
    const d = planDraft, R = RAID[d.raid];
    if (!R.d[d.diff]) d.diff = Object.keys(R.d)[0];
    openDlg(dHead('Plan a raid') + '<form class="rp-dform" data-act="doplan">' +
      '<label>Which group<select name="group" data-dl="group">' + SEL + myGroups().map((g) => opt(g.id, g.id === d.group, '<i class="rp-gd"' + gCol(g) + '></i>', esc(g.name))).join('') + opt('', false, '<i class="rp-gd any"></i>', 'Anyone in my groups') + '</select></label>' +
      '<label>Raid<select name="raid" data-dl="raid">' + SEL + RAIDS.map((r) => opt(r.k, r.k === d.raid, '', r.n, '(' + r.s + ' players) \u00b7 ' + (needN(r.k) ? needN(r.k) + ' still need it' : 'nobody needs it'))).join('') + '</select></label>' +
      '<fieldset><legend>Difficulty</legend><div class="rp-seg">' + Object.keys(R.d).map((k) => '<label><input type="radio" name="diff" value="' + k + '"' + (k === d.diff ? ' checked' : '') + ' data-dl="diff"><span>' + k + '<small>' + R.d[k] + '+</small></span></label>').join('') + '</div></fieldset>' +
      '<fieldset class="rp-dayset"><legend>Day</legend>' + dayPick() + '</fieldset>' +
      '<label>Start time <span class="rp-hint">(server time)</span><input type="time" name="time" value="' + d.time + '" step="900" required data-dl="time"></label>' +
      '<label class="rp-keep"><input type="checkbox" name="rep" data-dl="rep"' + (d.rep ? ' checked' : '') + '><span><b>Repeat every week</b><small>It is planned again each week until you stop it.</small></span></label>' +
      '<div class="rp-planteam">' + planTeam() + '</div>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Plan raid</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
  }
  // Friends who could fill a spot: they still need the raid, can enter it and did not say "not free". One character each.
  function standIns(r, without) {
    const s = spots(r), k = r.raid, booked = bookedFor(r.wk, k), inIt = new Set(r.who.map((x) => C(x) && C(x).pid)); if (without) s[without.role]--;
    const free = (p) => freeOf(r.wk, p)[r.day], wants = (c) => weeklyOf(c).includes(k), best = new Map();
    S.chars.filter((c) => isFriend(c.pid) && P(c.pid) && !inIt.has(c.pid) && free(c.pid) !== 0 && !whyNot(c, k, r.diff, booked, s, r.wk))
      .sort((a, b) => wants(b) - wants(a) || b.ilvl - a.ilvl).forEach((c) => { if (!best.has(c.pid)) best.set(c.pid, c); });
    return [...best.values()].sort((a, b) => (free(b.pid) === 1) - (free(a.pid) === 1)).slice(0, 5).map((c) => ({ c, free: free(c.pid) === 1 }));
  }
  const standRow = ({ c, free }, r, a, word) => '<li><button type="button" class="rp-jc rp-stand" data-act="' + a + '" data-id="' + r.id + '" data-v="' + c.id + '" data-k="si' + r.id + c.id + '">' + classIcon(c.cls, 34) +
    '<span class="rp-cn"><b>' + esc(P(c.pid).name) + '</b><small>' + roleIcon(c.role) + esc(c.name) + ' \u00b7 ' + c.ilvl + '</small><em class="' + (free ? 'yes' : 'ask') + '">' + (free ? '\u2713 Free on ' + DAYS_LONG[r.day] : 'Availability not set') + '</em></span><span class="rp-addit">' + word + '</span></button></li>';
  function cantDialog(r) {
    const mine = r.who.map(C).find((c) => c && c.pid === S.me), l = mine ? standIns(r, mine) : [];
    openDlg(dHead('Can\u2019t make it?') + '<p class="rp-dsub">' + raidTitle(r) + ', ' + DAYS_LONG[r.day] + ' ' + r.time + '. ' + (l.length ? 'Pick a friend to take your spot, or just open it.' : 'Your spot opens up, and everyone sees that someone is needed.') + '</p>' +
      (l.length ? '<h3 class="rp-sih">Friends who still need this raid</h3><ul class="rp-jlist">' + l.map((x) => standRow(x, r, 'doleave', 'Swap in')).join('') + '</ul>' : '') +
      '<div class="rp-row"><button type="button" class="rp-btn go" data-act="doleave" data-id="' + r.id + '">Just open my spot</button><button type="button" class="rp-btn" data-act="close">I\u2019m still going</button></div>');
    dlg.querySelector('.rp-x').focus();
  }
  function needBox(r) { // in the raid pop-up: who is missing, and who could come
    const s = spots(r); if (r.st || isPastWk(r.wk) || !s.n || s.n >= s.size) return '';
    const l = canTick(r) ? standIns(r) : [];
    return '<div class="rp-needbox"><p><b>' + openText(s) + '</b>' + (l.length ? ' Friends who still need this raid:' : '') + '</p>' + (l.length ? '<ul class="rp-jlist">' + l.map((x) => standRow(x, r, 'standin', '+ Add')).join('') + '</ul>' : '') + '</div>';
  }
  function repBox(r) {
    if (r.st || isPastWk(r.wk) || !canTick(r)) return '';
    const g = r.group && G(r.group), all = g && r.who.length > 1;
    return '<div class="rp-reprow"><p><b>' + (r.rep ? '\u21bb Repeats every week' : 'Same raid every week?') + '</b><small>' + (r.rep ? 'It is already planned for the coming weeks.' : all ? 'Plans it every week with everyone in ' + esc(g.name) + '.' : 'Plans it every week. Friends join again each week.') + '</small></p><button type="button" class="rp-btn" data-act="repeat" data-id="' + r.id + '" data-k="rp' + r.id + '">' + (r.rep ? 'Stop repeating' : 'Repeat every week') + '</button></div>';
  }
  function joinDialog(r, justMade) {
    const mil = RAID[r.raid].d[r.diff], s = spots(r);
    const booked = bookedFor(r.wk, r.raid);
    const g = r.group && G(r.group);
    const notInGroup = g && !inG(g, S.me);
    const opts = myChars().map((c) => {
      const why = whyNot(c, r.raid, r.diff, booked, s, r.wk);
      return '<li><button type="button" class="rp-jc" data-act="dojoin" data-id="' + r.id + '" data-v="' + c.id + '"' + (why ? ' disabled' : '') + '>' + classIcon(c.cls, 34) +
        '<span class="rp-cn"><b>' + esc(c.name) + '</b><small>' + esc(c.cls) + ' · ' + c.ilvl + '</small>' + (why ? '<em>' + why + '</em>' : '') + '</span>' + roleIcon(c.role) + '</button></li>';
    }).join('');
    openDlg(dHead(justMade ? 'Raid planned! Who are you bringing?' : 'Join ' + esc(RAID[r.raid].n) + ' ' + esc(r.diff)) +
      '<p class="rp-dsub">' + DAYS_LONG[r.day] + ' ' + r.time + ' · item level ' + mil + '+' + (g ? ' · ' + esc(g.name) : '') + '</p>' +
      (notInGroup ? '<p class="rp-warnline">This raid is for ' + esc(g.name) + '. You are not in that group.</p>' : '<ul class="rp-jlist">' + (opts || '<li class="rp-empty">Add characters on the Rosters tab first.</li>') + '</ul>') +
      '<div class="rp-row"><button type="button" class="rp-btn" data-act="close">' + (justMade ? 'I\u2019m not going myself' : 'Cancel') + '</button></div>');
  }
  const keepOn = (i) => { const from = (S.keep || {})[i]; return !!from && view.wk >= from; }; // this day's note comes back every week
  function setNote(wk, i, text) {
    ((S.notes[wk] = S.notes[wk] || {})[S.me] = (S.notes[wk][S.me] || Array(7).fill(null)).slice())[i] = text || null;
  }
  function saveNote(i, text, keep) {
    const wk = view.wk, old = noteOf(wk, S.me, i), was = keepOn(i), put = (t) => ({ now: () => setNote(wk, i, t) });
    setNote(wk, i, text); dlgReturn = null; closeDlg(); focusK('nt' + i);
    act('note', { wk, day: i, note: text, keep: keep ? 1 : 0 }, { msg: !text ? 'Note removed.' : keep ? 'Note saved for every ' + DAYS_LONG[i] + '.' : 'Note saved.', undo: () => act('note', { wk, day: i, note: old, keep: was ? 1 : 0 }, { ...put(old), msg: 'Undone.' }) });
  }
  function noteDialog(i) {
    const n = noteOf(view.wk, S.me, i);
    openDlg(dHead('Note for ' + DAYS_LONG[i] + ' ' + fmtDay(dayDate(view.wk, i))) + '<form class="rp-dform" data-act="savenote" data-v="' + i + '">' +
      '<label>Your note <span class="rp-hint">(everyone in your groups can see it)</span><textarea name="note" maxlength="200" rows="3" placeholder="e.g. Can only start after 21:00">' + esc(n) + '</textarea></label>' +
      '<p class="rp-count200" aria-live="polite"><span>' + n.length + '</span>/200</p>' +
      '<label class="rp-keep"><input type="checkbox" name="keep"' + (keepOn(i) ? ' checked' : '') + '><span><b>Keep this note every week</b><small>It shows on every ' + DAYS_LONG[i] + ' until you untick this.</small></span></label>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Save note</button>' + (n ? '<button type="button" class="rp-btn" data-act="delnote" data-v="' + i + '">Remove note</button>' : '') + '<button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
    const ta = dlg.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  function renameDialog(g) {
    openDlg(dHead('Rename group') + '<form class="rp-dform" data-act="rename" data-id="' + g.id + '"><label>Group name<input name="gname" required maxlength="24" value="' + esc(g.name) + '"></label>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Save name</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
    const i = dlg.querySelector('input'); i.focus(); i.select();
  }
  const otherGroups = (cid, g) => S.groups.filter((x) => x !== g && x.slots.some((m) => m && m.c === cid));
  const alsoIn = (cid, g) => { const o = otherGroups(cid, g); return o.length ? '<em class="rp-alsoin">' + PEOPLE_SVG + 'Also in ' + o.map((x) => esc(x.name)).join(', ') + '</em>' : ''; };
  function swapDialog(g, i) {
    const cur = g.slots[i] && g.slots[i].c;
    openDlg(dHead('Swap character in ' + esc(g.name)) + '<p class="rp-dsub">Pick the character you want in this group instead. You can use a character in more than one group.</p>' +
      '<ul class="rp-jlist">' + myChars().map((c) => '<li><button type="button" class="rp-jc' + (c.id === cur ? ' cur' : '') + '" data-act="doswap" data-id="' + g.id + '" data-v="' + c.id + '"' + (c.id === cur ? ' disabled' : '') + '>' + classIcon(c.cls, 34) +
        '<span class="rp-cn"><b>' + esc(c.name) + '</b><small>' + esc(c.cls) + ' · ' + c.ilvl + '</small>' + (c.id === cur ? '<em class="rp-curlbl">In this group now</em>' : '') + alsoIn(c.id, g) + '</span>' + roleIcon(c.role) + '</button></li>').join('') + '</ul>' +
      '<div class="rp-row"><button type="button" class="rp-btn" data-act="close">Cancel</button></div>');
  }
  function pickCharDialog(g, code) { // g = what the server says about the invite
    const mc = myChars();
    openDlg(dHead('Join ' + esc(g.name)) + '<p class="rp-dsub">' + g.size + '-player group · ' + g.n + ' of ' + g.size + ' in it. Which character are you bringing?</p>' +
      '<ul class="rp-jlist">' + (mc.map((c) => '<li><button type="button" class="rp-jc" data-act="pickchar" data-id="' + code + '" data-v="' + c.id + '">' + classIcon(c.cls, 34) +
        '<span class="rp-cn"><b>' + esc(c.name) + '</b><small>' + esc(c.cls) + ' · ' + c.ilvl + '</small>' + alsoIn(c.id, g) + '</span>' + roleIcon(c.role) + '</button></li>').join('')) + '</ul>' +
      '<div class="rp-row"><button type="button" class="rp-btn" data-act="torosters">Add another character</button><button type="button" class="rp-btn" data-act="close">Not now</button></div>');
  }
  function firstCharDialog(g, code) { // new here: one form, one button, and you're in
    openDlg(dHead('Join ' + esc(g.name)) + '<p class="rp-dsub">Which character are you bringing?</p>' +
      '<form class="rp-dform" data-act="firstchar" data-id="' + code + '">' + charFields('fn', 'fc', 'fi') + '<button type="submit" class="rp-btn go big">Join group</button></form>');
    dlg.querySelector('input').focus();
  }
  const joinWith = (code, char, btn) => act('joingroup', { code, char }, { btn, then: (j) => { const g = G(j.res.id); setPending(''); view.tab = 'groups'; doneDlg(); setTab('groups'); focusK('lg' + g.id); toast('You joined ' + g.name + ' with ' + C(char).name + '.'); } });
  /* Friends: the list (button at the top right), put one straight into a group */
  const openFr = new Set(), friends = () => S.players.filter((p) => isFriend(p.id)).sort((a, b) => a.name.localeCompare(b.name)); // openFr = friends whose full roster is open
  const inGroups = (cid) => { const l = myGroups().filter((g) => g.slots.some((m) => m && m.c === cid)); return l.length ? '<span class="rp-ingr"><span class="rp-vh">Groups: </span>' + l.map((g) => '<em' + gCol(g) + '>' + PEOPLE_SVG + esc(g.name) + '</em>').join('') + '</span>' : ''; }; // only groups I am in too
  function friendsDialog() {
    openDlg(dHead('Your friends') + '<p class="rp-dsub">Everyone you are in a group with is added here by itself. Tap a friend to see all their characters.</p><div class="rp-others"></div>');
    drawFriends(); dlg.querySelector('.rp-x').focus(); dlg.scrollTop = 0;
  }
  function drawFriends() { // also when something changed while the list is open
    const box = dlg.open && dlg.querySelector('.rp-others'); if (!box) return;
    const l = friends(), k = dlg.contains(document.activeElement) && document.activeElement.dataset.k;
    box.innerHTML = l.length ? l.map((p) => {
      const cs = S.chars.filter((c) => c.pid === p.id).sort(byMain), m = cs[0], on = openFr.has(p.id);
      return '<section class="rp-box small rp-fr" style="--c:' + p.color + '"><h3><button type="button" class="rp-frbtn" data-act="friend" data-id="' + p.id + '" data-k="fr-' + p.id + '" aria-expanded="' + on + '">' + (m ? classIcon(m.cls, 34) : dot(p)) + '<span class="rp-cn"><b>' + esc(p.name) + '</b><small>' + (m ? esc(m.name) + ' \u00b7 ' + m.ilvl : 'No characters yet') + '</small></span>' + (m ? roleIcon(m.role) : '') + '<span class="rp-chev" aria-hidden="true"></span></button></h3>' +
        (shareGroup(p.id) ? '' : '<button type="button" class="rp-x" data-act="unfriend" data-id="' + p.id + '" data-k="uf' + p.id + '" aria-label="Remove ' + esc(p.name) + ' from your friends" title="Remove friend">\u00d7</button>') +
        (on ? (cs.length ? '<ul class="rp-chars">' + cs.map((c) => charRow(c, false, inGroups(c.id))).join('') + '</ul>' : '<p class="rp-empty">No characters yet</p>') : '') + '</section>';
    }).join('') : '<p class="rp-empty">No friends yet. As soon as you are in a group with someone, they show up here.</p>';
    if (k) focusK(k);
  }
  function friendDialog(g, i) {
    const l = friends().filter((p) => !inG(g, p.id) && mainOf(p.id));
    const pick = (c, inner, k) => '<button type="button" class="rp-jc" data-act="doaddfriend" data-id="' + g.id + '" data-v="' + c.id + '" data-pos="' + i + '">' + inner + roleIcon(c.role) + (k || '') + '</button>';
    const face = (p, c) => classIcon(c.cls, 34) + '<span class="rp-cn"><b>' + esc(p.name) + '</b><small>' + esc(c.name) + ' \u00b7 ' + c.ilvl + '</small></span>';
    openDlg(dHead('Add a friend') + '<p class="rp-dsub">To <b>' + esc(g.name) + '</b>. ' + (l.length ? 'Pick a friend, then the character they should bring.' : S.players.some((p) => isFriend(p.id) && !inG(g, p.id)) ? 'Your other friends have no characters yet.' : 'You have no other friends on your list yet. Send someone the invite link.') + '</p>' + (l.length ? '<ul class="rp-jlist">' + l.map((p) => {
      const cs = S.chars.filter((c) => c.pid === p.id).sort(byMain);
      return '<li>' + (cs.length === 1 ? pick(cs[0], face(p, cs[0])) : '<details class="rp-frpick" name="rp-frpick"><summary class="rp-jc">' + face(p, cs[0]) + '<span class="rp-chev" aria-hidden="true"></span></summary><ul class="rp-jlist">' + cs.map((c) => '<li>' + pick(c, classIcon(c.cls, 30) + '<span class="rp-cn"><b>' + esc(c.name) + '</b><small>' + esc(c.cls) + ' \u00b7 ' + c.ilvl + '</small></span>') + '</li>').join('') + '</ul></details>') + '</li>';
    }).join('') + '</ul>' : '') +
      '<div class="rp-row"><button type="button" class="rp-btn" data-act="invite" data-id="' + g.id + '">Someone new? Copy invite link</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div>');
    dlg.querySelector('.rp-x').focus(); dlg.scrollTop = 0;
  }
  function editDialog(c) {
    openDlg(dHead('Change ' + esc(c.name)) + '<form class="rp-dform" data-act="editchar" data-id="' + c.id + '"><label>Item level<input name="ilvl" type="number" inputmode="numeric" required min="1500" max="1800" value="' + c.ilvl + '"></label>' +
      '<label>Name<input name="name" required maxlength="16" autocomplete="off" value="' + esc(c.name) + '"></label>' +
      '<label>Class<select name="cls">' + SEL + CLASSES.map((x) => opt(x, x === c.cls, classIcon(x), x)).join('') + '</select></label>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Save</button><button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
    const i = dlg.querySelector('input'); i.focus(); i.select();
  }
  const PRIVACY = '<p>We keep your Discord ID and name, plus what you type here: characters, groups, raids, free days and notes. If you turn on Discord reminders, we also keep the link to that channel, and nobody can see it. People in your groups can see those. Friends you no longer share a group with only see your name, characters, their weekly raids and open raids, until one of you removes the other. We never get your email, password or messages.</p>' +
    '<p>It is stored with Cloudflare and used only to run this planner. Past weeks are deleted after about a month. One cookie keeps you logged in for 90 days.</p>';
  function accountDialog() {
    openDlg(dHead('Your account') + '<form class="rp-dform" data-act="setname"><label>Name your friends see<input name="name" required maxlength="20" autocomplete="off" value="' + esc(me().name) + '"></label>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">Save name</button><button type="button" class="rp-btn" data-act="logout">Log out</button></div></form>' +
      '<details class="rp-priv"><summary>Privacy: what we keep</summary>' + PRIVACY + '</details>' +
      '<p class="rp-delme"><button type="button" class="rp-link danger" data-act="deleteme">Delete my data</button></p>');
    dlg.querySelector('input').focus();
  }
  function linkDialog(link) { // when the browser won't let us copy
    openDlg(dHead('Your invite link') + '<div class="rp-dform"><label>Copy this and send it to your friends<input readonly value="' + esc(link) + '"></label></div><div class="rp-row"><button type="button" class="rp-btn go" data-act="copylink">Copy</button><button type="button" class="rp-btn" data-act="close">Close</button></div>');
    const i = dlg.querySelector('input'); i.focus(); i.select();
  }
  const linkOf = (code) => { // the name is only for show, the code at the end is what counts
    const g = S && S.groups.find((x) => x.code === code), n = g ? g.name.normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') : '';
    return location.origin + '/join#' + (n ? n + '-' : '') + code;
  };
  function copyLink(code, msg) {
    const link = linkOf(code);
    try { navigator.clipboard.writeText(link).then(() => toast(msg || 'Invite link copied. Paste it to your friends in Discord. It works for 7 days.'), () => linkDialog(link)); } catch (e) { linkDialog(link); }
  }
  async function openInvite(code, quiet) { // from a link, or typed on the Groups tab. quiet: only bring the invite bar back
    try {
      const g = (await ask('/api/peek?code=' + encodeURIComponent(code))).group; invited = g;
      if (quiet) { if (g.mine || g.n >= g.size) setPending(''); render(); return; }
      if (g.mine) { setPending(''); setTab('groups'); toast('You are already in ' + g.name + '.'); return; }
      if (g.n >= g.size) { setPending(''); render(); toast(g.name + ' is full (' + g.size + ' players).'); return; }
      setPending(code); setTab('groups'); if (myChars().length) pickCharDialog(g, code); else firstCharDialog(g, code);
    } catch (e) { if (e.down) { if (!quiet) fail(e); return; } if (e.out) { fail(e); return; } if (e.status === 404) setPending(''); render(); if (!quiet) toast(e.message); }
  }
  let raidOpen = null; // the raid shown in the pop-up
  /* Discord reminders: a webhook link of the group's own channel. The link is sent once and never comes back to the page. */
  const ZONES = [['eu', 'Europe', 'Europe/Berlin'], ['nae', 'NA East', 'America/New_York'], ['naw', 'NA West', 'America/Los_Angeles']];
  const clock = (z) => new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  const dcMsg = (title, lines) => '<div class="rp-dcmsg"><div><b>Paragon Raid Planner</b> <small>APP</small><div class="rp-dcembed"><b>' + title + '</b>' + lines.map((l) => '<span>' + l + '</span>').join('') + '</div></div></div>';
  function discordDialog(g) {
    const on = g.discord, size = gSize(g), n = size === 4 ? 'Serca' : 'Kazeros';
    const box = (k, t) => '<label class="rp-keep"><input type="checkbox" name="' + k + '"' + (!on || on[k] ? ' checked' : '') + '><span><b>' + t + '</b></span></label>';
    openDlg(dHead('Discord reminders') + '<p class="rp-dsub">Posts in a channel of your own Discord server, for <b>' + esc(g.name) + '</b>. Only one person has to set it up.</p><form class="rp-dform" data-act="savediscord" data-id="' + g.id + '">' +
      (on ? '' : '<ol class="rp-steps"><li>In Discord, open <b>Edit Channel</b>, then <b>Integrations</b>, then <b>Webhooks</b>.</li><li>Tap <b>New Webhook</b>, then <b>Copy Webhook URL</b>.</li><li>Paste it here.</li></ol><label>Channel link<input name="hook" type="password" required maxlength="250" autocomplete="off" spellcheck="false" placeholder="https://discord.com/api/webhooks/..."></label>') +
      '<label>Your Lost Ark server<select name="tz">' + SEL + ZONES.map(([k, t, z]) => '<option value="' + k + '"' + (on && on.tz === k ? ' selected' : '') + '>' + t + ' (now ' + clock(z) + ')</option>').join('') + '</select></label>' +
      '<fieldset class="rp-dcopts"><legend>When should it post?</legend>' + box('new', 'When a raid is planned') + box('soon', '30 minutes before it starts') + '</fieldset>' +
      '<div class="rp-dcprev"><p>What your friends see</p>' + dcMsg(n + ' Hard', ['Sunday, 20:00 server time', esc(g.name) + ' \u00b7 ' + (size - 1) + ' of ' + size + ' going', 'Still open: 1 DPS']) + dcMsg(n + ' Hard starts in 30 minutes', [esc(g.name) + ' \u00b7 ' + (size - 1) + ' of ' + size + ' going', 'Still open: 1 DPS']) + '</div>' +
      '<div class="rp-row"><button type="submit" class="rp-btn go">' + (on ? 'Save' : 'Turn on') + '</button>' + (on ? '<button type="button" class="rp-btn" data-act="discordoff" data-id="' + g.id + '">Turn off</button>' : '') + '<button type="button" class="rp-btn" data-act="close">Cancel</button></div></form>');
    dlg.querySelector('.rp-x').focus(); dlg.scrollTop = 0;
  }
  function showDialog(r) {
    moving = null;
    openDlg(dHead(raidTitle(r)) + '<div class="rp-rbody"></div><p class="rp-vh rp-said" role="status"></p><div class="rp-row">' +
      (view.tab === 'planner' ? '' : '<button type="button" class="rp-btn go" data-act="toplanner">Open in Raid planner</button>') + '<button type="button" class="rp-btn" data-act="close">Close</button></div>');
    dlg.classList.add('raid'); raidOpen = r.id; drawRaid(); dlg.querySelector('.rp-x').focus(); dlg.scrollTop = 0;
  }
  function redraw() { drawFriends(); drawRaid(); }
  function drawRaid() { // (re)draws the parties in the open pop-up, also when a friend changed something
    if (!raidOpen || !dlg.open || (drag && drag.on)) { if (drag && drag.on) drag.late = true; return; }
    const r = S.raids.find((x) => x.id === raidOpen); if (!r) { lift = null; closeDlg(); toast('That raid is gone.'); return; }
    const g = r.group && G(r.group), t = raidTeam(r), fixed = !canTick(r) || !!r.st || isPastWk(r.wk) || !r.who.length, k = document.activeElement && dlg.contains(document.activeElement) && document.activeElement.dataset.k;
    dlg.querySelector('.rp-rbody').innerHTML = '<p class="rp-dsub">' + DAYS_LONG[r.day] + ' ' + fmtDay(dayDate(r.wk, r.day)) + ', ' + r.time + (canTick(r) && !r.st && !isPastWk(r.wk) ? ' <button type="button" class="rp-link rp-when" data-act="when" data-id="' + r.id + '" data-k="wh' + r.id + '">Change day or time</button>' : '') + '</p><div class="rp-rmeta">' + gLine(g, r) + countLine(r) + '</div>' +
      (r.st === 'done' ? '<p class="rp-closed"><span class="rp-st-done">\u2713 Completed</span></p>' : r.st === 'cancelled' ? '<p class="rp-closed"><span class="rp-st-cx">Cancelled</span></p>' : '') +
      parties(t, { raid: true, fixed }) + (fixed ? '' : '<p class="rp-hint2">' + (t.slots.length === 8 ? 'Drag people to change their spot or party.' : 'Drag people to change their spot.') + '</p>') + needBox(r) + repBox(r);
    if (k) focusK(k);
  }

  /* ---------- Render ---------- */
  const DISCORD = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M19.3 5.3A17 17 0 0 0 15.1 4l-.5 1a15.500 15.500 0 0 0-5.200 0L8.900 4a17 17 0 0 0-4.200 1.300C2 9.200 1.300 13 1.600 16.800A17 17 0 0 0 6.800 19.400l1.100-1.800-1.700-.8.4-.3a12.200 12.200 0 0 0 10.800 0l.4.3-1.700.8 1.100 1.800a17 17 0 0 0 5.200-2.600c.4-4.400-.7-8.200-3.100-11.500zM8.700 14.500c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900.9 1.900 2.100-.8 2.100-1.900 2.100zm6.600 0c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900.9 1.900 2.100-.8 2.100-1.900 2.100z"/></svg>';
  function rOut() {
    return '<div class="rp-box rp-login">' + (loginMsg ? '<p class="rp-warnline" role="alert">' + esc(loginMsg) + '</p>' : '') +
      '<h2>' + (invited ? 'You\u2019re invited to ' + esc(invited.name) + '!' : pending ? 'You\u2019re invited!' : 'Plan your raids with friends') + '</h2>' +
      (invited ? '<p>' + invited.size + '-player group, ' + invited.n + ' of ' + invited.size + ' in it. Log in, pick your character, done.</p>' : '') +
      '<a class="rp-btn discord" href="' + API + '/auth/login' + (pending ? '?join=' + pending : '') + '">' + DISCORD + 'Log in with Discord</a>' +
      (pending ? '' : '<ol class="rp-steps"><li><b>Log in</b> with your Discord account.</li><li><b>Add your characters</b> on the Rosters tab.</li><li><b>Make a group</b> and send your friends the link.</li></ol>') +
      '<details class="rp-priv"><summary>Privacy: what we keep</summary>' + PRIVACY + '<p>You can delete all of it yourself at any time: tap your name, then Delete my data.</p></details></div>';
  }
  const rDown = () => '<div class="rp-box rp-login"><h2>Can\u2019t reach the raid planner</h2><p>Check your internet, or try again in a minute. Nothing you saved is lost.</p><button type="button" class="rp-btn go" data-act="retry">Try again</button></div>';
  // What someone is typing survives a refresh. `drop` = the form that was just sent.
  function render(drop) {
    if (drag && drag.on) { drag.late = true; return; } // don't redraw under someone's hand
    const act1 = document.activeElement, fk = act1 && act1.dataset ? act1.dataset.k : null;
    let caret = null; try { caret = act1.selectionStart; } catch (e) { /* number fields */ }
    const typed = [...out.querySelectorAll('form')].filter((f) => f.dataset.act !== drop).map((f) => [f.dataset.act, [...f.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'radio' ? (x.checked ? x.value : null) : x.value, x.type])]);
    renderHead();
    if (mode === 'in') { out.setAttribute('role', 'tabpanel'); out.setAttribute('aria-labelledby', 'rp-tab-' + view.tab); out.tabIndex = 0; } else { out.removeAttribute('role'); out.removeAttribute('aria-labelledby'); out.removeAttribute('tabindex'); }
    out.innerHTML = mode === 'loading' ? '<p class="rp-empty rp-loading">Loading\u2026</p>' : mode === 'out' ? rOut() : mode === 'down' ? rDown() :
      ({ week: rWeek, planner: rPlanner, availability: rAvail, rosters: rRosters, groups: rGroups })[view.tab]();
    typed.forEach(([a, els]) => { const f = out.querySelector('form[data-act="' + a + '"]'); if (f) els.forEach(([n, v, ty]) => {
      if (v === null) return;
      if (ty === 'radio') { const x = f.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (x) x.checked = true; }
      else { const x = f.elements[n]; if (x && (x.tagName !== 'SELECT' || [...x.options].some((y) => y.value === v))) x.value = v; }
    }); });
    if (fk && !dlg.open) { const el = root.querySelector('[data-k="' + CSS.escape(fk) + '"]'); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); if (caret != null) try { el.setSelectionRange(caret, caret); } catch (e) { /* not a text field */ } } }
  }
  function setTab(t) { lift = null; showInfo(false); view.tab = t; try { history.replaceState(null, '', '#' + t); } catch (e) { /* sandboxed preview */ } render(); }

  /* ---------- Events ---------- */
  function setSt(r, st, msg) { // done / cancelled / open, with undo
    const id = r.id, old = r.st || null, put = (x) => () => { const y = S.raids.find((z) => z.id === id); if (y) { if (x) y.st = x; else delete y.st; } };
    act('status', { id, st }, { now: put(st), msg, undo: () => act('status', { id, st: old }, { now: put(old), msg: 'Undone.' }) });
  }
  root.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { setTab(tab.dataset.tab); return; }
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const a = b.dataset.act, id = b.dataset.id, v = b.dataset.v;
    const r = id && S && S.raids.find((x) => x.id === id), rn = r && RAID[r.raid].n + ' ' + r.diff;
    if (['show', 'when', 'join', 'dojoin', 'leave', 'cancel', 'uncancel'].includes(a) && !r) { closeDlg(); toast('That raid is gone.'); refresh(true); return; }
    if (['invite', 'newlink', 'leavegroup', 'kick', 'rename', 'swap', 'doswap'].includes(a) && !G(id)) { closeDlg(); toast('You are not in that group any more.'); refresh(true); return; }
    switch (a) {
      case 'undo': { const f = undoFn; undoFn = null; tEl.classList.remove('on'); if (f) f(); return; }
      case 'info': showInfo(info.hidden || !infoPin, true); return;
      case 'retry': mode = 'loading'; render(); boot(); return;
      case 'yes': if (confirmFn) confirmFn(b); return;
      case 'account': accountDialog(); return;
      case 'logout': case 'deleteme': {
        const bye = (btn) => act(a, {}, { btn, then: () => { S = null; mode = 'out'; loginMsg = ''; view.tab = 'week'; setPending(''); doneDlg(); render(); toast(a === 'logout' ? 'You are logged out.' : 'All your data is deleted.'); } });
        if (a === 'logout') bye(b); else askSure('Delete all your data?', 'Your characters, groups, free days and notes are deleted and you leave every raid. This can\u2019t be undone.', 'Delete everything', bye);
        return;
      }
      case 'openinvite': openInvite(pending); return;
      case 'friend': if (!openFr.delete(id)) openFr.add(id); drawFriends(); return;
      case 'friends': friendsDialog(); return;
      case 'addfriend': { const g = G(id); if (g) friendDialog(g, +v); return; }
      case 'doaddfriend': { const g = G(id), c = C(v); if (!g || !c || !P(c.pid)) { closeDlg(); return; } const n = P(c.pid).name; act('addfriend', { id, char: v, pos: +b.dataset.pos }, { btn: b, then: () => { doneDlg('gr' + id + v); toast(n + ' is now in ' + g.name + ' with ' + c.name + '.', () => act('kick', { id, user: c.pid }, { msg: 'Undone.' })); } }); return; }
      case 'unfriend': { const n = P(id).name; askSure('Remove ' + n + '?', 'You disappear from each other\u2019s friends list. You become friends again if you join a group together.', 'Remove friend', (btn) => act('unfriend', { id }, { btn, then: () => { openFr.delete(id); doneDlg('friends'); friendsDialog(); toast(n + ' was removed from your friends.'); } })); return; }
      case 'noinvite': setPending(''); render(); focusK('jc'); toast('Invite put away. Open the link again if you change your mind.'); return;
      case 'torosters': if (dlg.open) doneDlg(); view.addOpen = false; view.addChar = true; setTab('rosters'); focusK('an'); return;
      case 'copylink': { const i = dlg.querySelector('input'); i.select(); try { navigator.clipboard.writeText(i.value).then(() => { b.textContent = 'Copied'; }, () => document.execCommand('copy')); } catch (e) { document.execCommand('copy'); } return; }
      case 'close': closeDlg(); return;
      case 'wk': {
        const o = wkOffset(view.wk) + (+v); if (o < -WK_BACK || o > WK_AHEAD) return;
        view.wk = addWeeks(view.wk, +v); render();
        const at = wkOffset(view.wk), other = root.querySelector('[data-k="' + (+v > 0 ? 'wk-1' : 'wk1') + '"]');
        if ((at === WK_AHEAD || at === -WK_BACK) && other) other.focus(); // the pressed arrow is now disabled
        return;
      }
      case 'wknow': view.wk = startWeek(); render(); { const b = root.querySelector('[data-k="wk1"]'); if (b) b.focus(); } return;
      case 'show': showDialog(r); return;
      case 'toplanner': dlgReturn = null; closeDlg(); setTab('planner'); return;
      case 'when': whenDialog(r); return;
      case 'usebest': (moving || planDraft).day = +v; redrawDays(); return;
      case 'discord': discordDialog(G(id)); return;
      case 'discordoff': act('discord', { id, on: 0 }, { btn: b, then: () => { doneDlg('dc' + id); toast('Discord reminders are off for ' + G(id).name + '.'); } }); return;
      case 'plan': planDraft = null; planDialog(+v); return;
      case 'join': joinDialog(r); return;
      case 'dojoin': act('join', { id, char: v }, { btn: b, then: () => { doneDlg('lv' + id); toast(C(v).name + ' joined ' + rn + ' on ' + DAYS_LONG[r.day] + '.', () => act('leave', { id }, { msg: 'Undone.' })); } }); return;
      case 'leave': cantDialog(r); return;
      case 'doleave': {
        const cid = r.who.find((x) => C(x) && C(x).pid === S.me), who = v && P(C(v).pid).name;
        act('leave', { id, ...(v ? { sub: v } : {}) }, { btn: b, then: () => { doneDlg('jn' + id, 'op' + id); if (v) toast(who + ' takes your spot in ' + rn + '. Let them know!'); else toast('You left ' + rn + '. Your spot is open.', () => act('join', { id, char: cid }, { msg: 'Undone.' })); } }); return;
      }
      case 'standin': { const c = C(v), n = P(c.pid).name; act('standin', { id, char: v }, { btn: b, then: () => { drawRaid(); const x = dlg.querySelector('.rp-x'); if (x) x.focus(); toast('Added ' + n + ' to ' + rn + '. Let them know!', () => act('standin', { id, char: v, off: 1 }, { msg: 'Undone.' })); } }); return; }
      case 'repeat':
        if (!r.rep) { act('repeat', { id, on: 1 }, { btn: b, then: () => { drawRaid(); focusK('rp' + id); toast(rn + ' now repeats every week.'); } }); return; }
        askSure('Stop repeating ' + rn + '?', 'This raid stays. The ones in later weeks are removed.', 'Stop repeating', (btn) => act('repeat', { id, on: 0 }, { btn, then: () => { doneDlg('sh' + id, 'op' + id); toast(rn + ' no longer repeats.'); } })); return;
      case 'cancel': setSt(r, 'cancelled', rn + ' cancelled.'); focusK('ux' + id); return;
      case 'uncancel': setSt(r, null, rn + ' is back on.'); focusK('cx' + id); return;
      case 'copyweek': {
        const nx = addWeeks(view.wk, 1);
        act('copyweek', { wk: view.wk }, { btn: b, then: (j) => {
          const ids = j.res.ids, n = ids.length; if (n) { view.wk = nx; render(); focusK('wk-1'); } else render();
          toast(n ? 'Copied ' + plural(n, 'raid') + ' to ' + weekLabel(nx) + '. Your characters are in, the others join again.' : 'Those raids are already in next week.', n ? () => act('undocopy', { ids }, { msg: 'Undone.' }) : null);
        } }); return;
      }
      case 'free': { // blank -> free -> not free -> blank
        const wk = view.wk, arr = freeOf(wk, S.me).slice(), nv = arr[+v] === 1 ? 0 : arr[+v] === 0 ? null : 1; arr[+v] = nv;
        act('free', { wk, day: +v, v: nv }, { now: () => { (S.free[wk] = S.free[wk] || {})[S.me] = arr; } }); return;
      }
      case 'allfree': {
        const wk = view.wk, old = freeOf(wk, S.me).slice(), put = (x) => () => { (S.free[wk] = S.free[wk] || {})[S.me] = x; }, all = [1, 1, 1, 1, 1, 1, 1];
        act('freeweek', { wk, v: all }, { now: put(all), msg: 'Marked free all week.', undo: () => act('freeweek', { wk, v: old }, { now: put(old), msg: 'Undone.' }) }); return;
      }
      case 'note': noteDialog(+v); return;
      case 'delnote': saveNote(+v, ''); return;
      case 'invite': {
        const g = G(id);
        if (g.codeExp > Date.now() + 6e4) { copyLink(g.code); act('invite', { id }); } // copying keeps the link alive for another 7 days
        else act('invite', { id }, { btn: b, then: (j) => { render(); copyLink(j.res.code); } });
        return;
      }
      case 'newlink': act('invite', { id, fresh: 1 }, { btn: b, then: (j) => { render(); focusK('nl' + id); copyLink(j.res.code, 'New invite link copied. The old link no longer works.'); } }); return;
      case 'main': {
        const c = C(id), old = me().main, nv = old === id ? null : id, put = (x) => () => { me().main = x; };
        act('main', { id: nv }, { now: put(nv), msg: nv ? c.name + ' is now your main.' : c.name + ' is no longer your main.', undo: () => act('main', { id: old }, { now: put(old), msg: 'Undone.' }) }); return;
      }
      case 'role': { const c = C(id), role = c.role === 'sup' ? 'dps' : 'sup'; act('editchar', { ...c, role }, { now: () => { C(id).role = role; } }); return; }
      case 'openadd': view.addChar = true; render(); focusK('an'); return;
      case 'closeadd': view.addChar = false; render('addchar'); focusK('openadd'); return;
      case 'editchar': editDialog(C(id)); return;
      case 'pickraids': pickDialog(C(id)); return;
      case 'mark': {
        const wk = startWeek(), x = doneRaid(wk, id, v), on = !marked(wk, id, v);
        if (x) { toast(RAID[v].n + ' was marked as done on the Raid planner (' + DAYS_LONG[x.day] + '). Untick it there to change it.'); return; }
        const put = (y) => () => { const m = ((S.marks = S.marks || {})[wk] = S.marks[wk] || {}), l = (m[id] || []).filter((q) => q !== v); m[id] = y ? l.concat(v) : l; };
        act('mark', { id, wk, raid: v, v: on ? 1 : 0 }, { now: put(on) }); focusK('wr' + id + v); return;
      }
      case 'delchar': {
        const c = C(id), gs = S.groups.filter((g) => g.slots.some((m) => m && m.c === id));
        askSure('Remove ' + c.name + '?', 'It is taken out of your roster and every raid.' + (gs.length ? ' You also leave <b>' + gs.map((g) => esc(g.name)).join(', ') + '</b>, because you are in it with this character.' : ''), 'Remove', (btn) =>
          act('delchar', { id }, { btn, then: () => { doneDlg('an'); toast('Removed ' + c.name + '.'); } })); return;
      }
      case 'nextgroup': view.addOpen = true; setTab('groups'); root.querySelector('.rp-newgroup input').focus(); return;
      case 'opengroup': view.addOpen = true; render(); { const f = root.querySelector('.rp-newgroup input'); if (f) f.focus(); } return;
      case 'closegroup': view.addOpen = false; break;
      case 'leavegroup': { const g = G(id); askSure('Leave ' + g.name + '?', gMembers(g).length > 1 ? 'You also leave its coming raids. You need a new invite link to come back.' : 'You are the last one in it, so the group and its raids are deleted.', 'Leave group', (btn) => act('leavegroup', { id }, { btn, then: () => { doneDlg('jc'); toast('You left ' + g.name + '.'); } })); return; }
      case 'kick': {
        const g = G(id), m = g.slots[+v]; if (!m) return; const n = P(m.p).name;
        askSure('Remove ' + n + ' from ' + g.name + '?', 'They also leave its coming raids. They can come back with an invite link.', 'Remove', (btn) => act('kick', { id, user: m.p }, { btn, then: () => { doneDlg('iv' + id, 'lg' + id); toast(n + ' was removed from ' + g.name + '.'); } })); return;
      }
      case 'grip': { const g = T(id), m = g && g.slots[+v]; if (!m) return; lift = lift && lift.g === id && lift.user === m.p ? null : { g: id, user: m.p }; if (g.raid) { drawRaid(); focusK('gr' + id + m.c); } else render(); return; }
      case 'dropat': if (lift && lift.g === id) moveSeat(id, lift.user, +v); return;
      case 'rename': renameDialog(G(id)); return;
      case 'swap': swapDialog(G(id), +v); return;
      case 'doswap': {
        const g = G(id), c = C(v), cur = g.slots.find((m) => m && m.p === S.me); if (!cur || !c) return;
        const old = C(cur.c);
        act('swap', { id, char: v }, { btn: b, then: () => { doneDlg('sw' + id); toast(old.name + ' swapped for ' + c.name + ' in ' + g.name + '.', () => act('swap', { id, char: old.id }, { msg: 'Undone.' })); } }); return;
      }
      case 'pickchar': joinWith(id, v, b); return;
      default: return;
    }
    render();
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.act === 'usual') {
      const v = freeOf(view.wk, S.me).slice(), on = t.checked;
      if (on && v.every((x) => x === null)) { t.checked = false; toast('Tap your free days first, then tick this.'); return; }
      act('usual', { wk: view.wk, on: on ? 1 : 0, v }, { msg: on ? 'Saved. These days are now filled in every week.' : 'Turned off. Later weeks are empty again.' }); return;
    }
    if (t.dataset.act === 'done') {
      const r = S.raids.find((x) => x.id === t.dataset.id); if (!r) return;
      setSt(r, t.checked ? 'done' : null, RAID[r.raid].n + ' ' + r.diff + (t.checked ? ' marked as done.' : ' is open again.')); return;
    }
    if (t.dataset.dl && moving) { const k = t.dataset.dl; moving[k] = k === 'day' ? +t.value : t.value; if (k === 'day') redrawDays(); return; }
    if (t.dataset.dl && planDraft) { // plan form keeps its choices; changing the raid refreshes the difficulty buttons
      const k = t.dataset.dl; planDraft[k] = k === 'day' ? +t.value : k === 'rep' ? t.checked : t.value;
      if (k === 'day') { redrawDays(); return; }
      if (k === 'group') { planDialog(planDraft.day); return; }
      if (k === 'raid') planDialog(planDraft.day);
      else if (k === 'go' || k === 'diff') { dlg.querySelector('.rp-planteam').innerHTML = planTeam(); if (k === 'go') dlg.querySelector('[name="go"]:checked').focus(); }
      return;
    }
    if (t.name === 'raid' && t.type === 'checkbox') { // no more than three
      const all = [...t.form.querySelectorAll('[name="raid"]')], full = all.filter((x) => x.checked).length >= WEEKLY; all.forEach((x) => { x.disabled = full && !x.checked; }); return;
    }
    if (t.name === 'cls' && t.form) { // supports default to the green cross
      const want = SUPPORT_CLASSES.includes(t.value) ? 'sup' : 'dps';
      t.form.querySelector('input[name="role"][value="' + want + '"]').checked = true;
    }
  });
  root.addEventListener('submit', (e) => {
    const f = e.target; e.preventDefault();
    const fd = new FormData(f), btn = f.querySelector('[type="submit"]'); if (btn && btn.disabled) return;
    if (f.dataset.act === 'addchar') {
      const name = String(fd.get('name') || '').trim(), il = Math.round(+fd.get('ilvl'));
      if (!name || !(il >= 1500 && il <= 1800)) { toast('Type a name and an item level between 1500 and 1800.'); return; }
      const first = !myChars().length;
      act('addchar', { name, ilvl: il, cls: fd.get('cls'), role: fd.get('role') }, { btn, then: () => {
        view.addChar = false; render('addchar');
        if (pending) { openInvite(pending); return; }
        toast(first ? 'Added ' + name + '. Add more, or make a group.' : 'Added ' + name + '.'); focusK('openadd');
      } });
    } else if (f.dataset.act === 'firstchar') {
      act('addchar', { name: fd.get('name'), ilvl: Math.round(+fd.get('ilvl')), cls: fd.get('cls'), role: fd.get('role') }, { btn, then: async (j) => {
        if (!await joinWith(f.dataset.id, j.res.id)) { closeDlg(); openInvite(f.dataset.id); } // e.g. it just filled up: the character is kept
      } });
    } else if (f.dataset.act === 'pickraids') {
      const id = f.dataset.id; act('pickraids', { id, raids: fd.getAll('raid') }, { btn, then: () => { doneDlg('pr' + id); toast('Saved.'); } });
    } else if (f.dataset.act === 'editchar') {
      const c = C(f.dataset.id); if (!c) { closeDlg(); return; }
      act('editchar', { id: c.id, role: c.role, name: fd.get('name'), ilvl: fd.get('ilvl'), cls: fd.get('cls') }, { btn, then: () => { doneDlg('ed' + c.id); toast('Saved.'); } });
    } else if (f.dataset.act === 'setname') {
      act('setname', { name: fd.get('name') }, { btn, then: () => { doneDlg('acct'); toast('Your friends now see you as ' + me().name + '.'); } });
    } else if (f.dataset.act === 'doplan') {
      const d = planDraft;
      act('plan', { wk: view.wk, day: d.day, time: d.time || '20:00', raid: d.raid, diff: d.diff, group: d.group || null, ...(d.group && d.go === 'all' ? { all: 1 } : {}), ...(d.rep ? { rep: 1 } : {}) }, { btn, then: (j) => {
        planDraft = null; const r = S.raids.find((x) => x.id === j.res.id), n = j.res.added;
        if (r && n) { doneDlg('lv' + r.id, 'jn' + r.id); toast('Planned ' + RAID[r.raid].n + ' ' + r.diff + ' for ' + DAYS_LONG[r.day] + '. ' + (n === j.res.of ? 'Everyone in ' + G(r.group).name + ' is in.' : n + ' of ' + j.res.of + ' from ' + G(r.group).name + ' are in.') + (r.rep ? ' It repeats every week.' : '')); }
        else if (r) { render(); joinDialog(r, true); } else closeDlg();
      } });
    } else if (f.dataset.act === 'savewhen') {
      const r = moving && S.raids.find((x) => x.id === moving.id); if (!r) { closeDlg(); toast('That raid is gone.'); return; }
      const id = r.id, old = { id, day: r.day, time: r.time }, to = { id, day: moving.day, time: moving.time || r.time };
      if (to.day === old.day && to.time === old.time) { closeDlg(); return; }
      act('when', to, { btn, then: () => { doneDlg('sh' + id, 'op' + id); toast(RAID[r.raid].n + ' ' + r.diff + ' is now on ' + DAYS_LONG[to.day] + ' at ' + to.time + '.', () => act('when', old, { msg: 'Undone.' })); } });
    } else if (f.dataset.act === 'savediscord') {
      const id = f.dataset.id, had = !!(G(id) && G(id).discord);
      act('discord', { id, on: 1, new: fd.get('new') ? 1 : 0, soon: fd.get('soon') ? 1 : 0, tz: fd.get('tz'), ...(fd.get('hook') ? { hook: String(fd.get('hook')).trim() } : {}) }, { btn, then: () => { doneDlg('dc' + id); toast(had ? 'Saved.' : 'Discord reminders are on. Check your channel for the first message.'); } });
    } else if (f.dataset.act === 'newgroup') {
      const name = String(fd.get('gname') || '').trim();
      if (!name) { toast('Give the group a name.'); return; }
      act('newgroup', { name, size: +fd.get('size'), char: fd.get('char') }, { btn, then: (j) => { view.addOpen = false; render('newgroup'); focusK('iv' + j.res.id); toast('Made ' + name + '. Copy the invite link and send it to your friends.'); } });
    } else if (f.dataset.act === 'joincode') {
      const m = String(fd.get('code') || '').trim().match(/(?:join=|join\/?#(?:[A-Za-z0-9-]*-)?|^)([A-Za-z0-9]{8})(?![A-Za-z0-9-])/);
      if (!m) { toast('That doesn\u2019t look like an invite link. Ask your friend to copy it again.'); return; }
      f.reset(); openInvite(m[1].toUpperCase());
    } else if (f.dataset.act === 'rename') {
      const g = G(f.dataset.id), name = String(fd.get('gname') || '').trim(); if (!g || !name) return;
      const old = g.name; act('rename', { id: g.id, name }, { btn, then: () => { doneDlg('rn' + g.id); toast(old + ' is now called ' + name + '.', () => act('rename', { id: g.id, name: old }, { msg: 'Undone.' })); } });
    } else if (f.dataset.act === 'savenote') saveNote(+f.dataset.v, String(fd.get('note') || '').replace(/\s+/g, ' ').trim().slice(0, 200), !!fd.get('keep'));
  });
  head.addEventListener('keydown', (e) => {
    const t = e.target.closest('[role="tab"]');
    if (!t || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const ks = TABS.map((x) => x[0]);
    let i = ks.indexOf(t.dataset.tab);
    i = e.key === 'Home' ? 0 : e.key === 'End' ? ks.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ks.length) % ks.length;
    setTab(ks[i]); root.querySelector('#rp-tab-' + ks[i]).focus();
  });
  /* ---------- Note popups on the Everyone table (hover, keyboard focus or tap) ---------- */
  const tip = document.createElement('div');
  tip.className = 'rp-tip'; tip.id = 'rp-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  root.appendChild(tip);
  let tipFor = null;
  function showTip(el) {
    tipFor = el; tip.innerHTML = '<b>' + esc(el.dataset.who) + '</b>' + esc(el.dataset.note); tip.hidden = false;
    const r = el.getBoundingClientRect(), tw = Math.min(260, innerWidth - 16);
    tip.style.maxWidth = tw + 'px';
    const w = tip.offsetWidth, hgt = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(x, innerWidth - w - 8));
    let y = r.top - hgt - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; tipFor = null; }
  root.addEventListener('mouseover', (e) => { const n = e.target.closest('.has-note[data-note]'); if (n && n !== tipFor) showTip(n); });
  root.addEventListener('mouseout', (e) => { const n = e.target.closest('.has-note[data-note]'); if (n && !n.contains(e.relatedTarget)) hideTip(); });
  root.addEventListener('focusin', (e) => { const n = e.target.closest('.has-note[data-note]'); if (n && n.matches(':focus-visible')) showTip(n); else if (tipFor && !n) hideTip(); });
  root.addEventListener('focusout', (e) => { if (e.target === tipFor) hideTip(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tipFor) hideTip(); });
  addEventListener('scroll', () => { if (tipFor) hideTip(); }, { passive: true, capture: true });
  dlg.addEventListener('input', (e) => { if (e.target.name === 'note') { const c = dlg.querySelector('.rp-count200 span'); if (c) c.textContent = e.target.value.length; } });

  window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TABS.some((x) => x[0] === t) && t !== view.tab) { view.tab = t; render(); } });

  /* ---------- Start, and keep up with what friends change ---------- */
  async function boot() {
    render();
    await refresh(true);
    if (mode === 'out' && pending) { // say which group the link is for
      try { invited = (await ask('/api/peek?code=' + pending)).group; } catch (e) { if (e.status === 404) { setPending(''); loginMsg = e.message; } } render();
    }
    if (mode !== 'in') return;
    if (!myChars().length && !pending && view.tab !== 'groups') setTab('rosters'); // first visit starts with adding characters
    if (pending) openInvite(pending, !fromLink);
    fromLink = false;
  }
  const wake = () => { if (!document.hidden && mode !== 'loading' && mode !== 'out') refresh(); };
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { lastTouch = Date.now(); }, { passive: true }));
  document.addEventListener('visibilitychange', wake); addEventListener('focus', wake); addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
  setInterval(() => { if (Date.now() - lastTouch < 18e5) wake(); }, 60000); // every minute while the page is open and in use
  boot();
})();

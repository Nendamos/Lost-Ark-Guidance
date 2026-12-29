
/* Bracelet effect calculator: plain sum of the "Total Damage Value" column in the DPS Bracelet table below. */
(function () {
  let BR_CUSTOM = false;
  const EFFECTS = [
    ['a3', 'Crit Rate + Crit Hit Damage', 3.83, 4.43, 5.03],
    ['a1', 'Additional Damage + Demon/Archdemon bonus', 4.23, 4.61, 4.99],
    ['a2', 'Crit Damage + Crit Hit Damage', 3.64, 4.19, 4.75],
    ['a5', 'Outgoing Damage (with Skill Cooldown +2%)', 3.10, 3.60, 4.10],
    ['a8', 'Crit Rate', 2.49, 3.07, 3.66],
    ['a7', 'Crit Damage', 2.32, 2.87, 3.41],
    ['a13', 'Outgoing Damage + Staggered bonus', 2.20, 2.73, 3.25],
    ['a10', 'Non-Directional Skill Damage', 2.25, 2.70, 3.15],
    ['a11', 'Back Attack Damage', 2.25, 2.70, 3.15],
    ['a12', 'Front Attack Damage', 2.25, 2.70, 3.15],
    ['a14', 'Outgoing Damage', 2.00, 2.50, 3.00],
    ['a15', 'Additional Damage', 2.22, 2.59, 2.96],
    ['a4', 'Weapon Power + HP above 50% on-hit buff', 1.57, 1.76, 1.94],
    ['a6', 'Weapon Power + 30-stack on-hit buff', 1.46, 1.64, 1.81],
    ['a9', 'Weapon Power', 1.24, 1.39, 1.54],
    ['a16', 'On-hit Weapon Power + Attack/Move Speed', 1.00, 1.13, 1.27],
    ['a17', 'Dexterity / Intelligence / Strength', 0.75, 0.88, 1.00]
  ];
  /* Effect wording (with the coloured per-grade values) is taken from the DPS Bracelet table, so the two never drift apart. */
  const tableRows = [...document.querySelectorAll('.table-bracelet-dps tbody tr')];
  EFFECTS.forEach((e, i) => {
    const td = tableRows[i] && tableRows[i].children[1];
    if (td) {
      const c = td.cloneNode(true); c.querySelectorAll('.footnote, .info-tip, .info-pop').forEach((x) => x.remove());
      e.html = c.innerHTML.replace(/(<br\s*\/?>\s*)+$/i, '').trim(); e[1] = c.textContent.replace(/\s+/g, ' ').trim();
    } else { e.html = e[1]; }
  });
  window.__BRACELET_EFFECTS = EFFECTS;
  const GRADE = { R: [2, 'Rare'], E: [3, 'Epic'], L: [4, 'Legendary'] };
  const $ = (id) => document.getElementById(id);
  const sels = [1, 2, 3].map((n) => $('br-e' + n));
  if (!sels.every(Boolean)) return;
  sels.forEach((sel) => {
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = '\u2014 Choose an effect \u2014'; sel.appendChild(o0);
    EFFECTS.forEach((e) => { const o = document.createElement('option'); o.value = e[0]; o.textContent = e[1]; sel.appendChild(o); });
  });
  const grade = (n) => { const r = document.querySelector('input[name="br-g' + n + '"]:checked'); return r ? r.value : 'L'; };
  const update = () => {
    const chosen = sels.map((s) => s.value);
    sels.forEach((s, i) => { [...s.options].forEach((o) => { o.disabled = !!o.value && chosen.some((c, j) => j !== i && c === o.value); }); });
    let cents = 0, count = 0;
    const notes = [];
    chosen.forEach((key, i) => {
      if (!key) return;
      const e = EFFECTS.find((x) => x[0] === key); if (!e) return;
      const g = grade(i + 1), v = e[GRADE[g][0]];
      cents += Math.round(v * 100); count++;
      if (key === 'a1') notes.push('Total value, applicable only against Demon and Archdemon bosses (such as Kazeros and Legion raids).');
    });
    if (BR_CUSTOM && count) notes.push('Totals use your custom baseline (see the DPS Bracelet section).');
    $('br-total').textContent = (cents / 100).toFixed(2) + '%';
    $('br-count').textContent = count === 0 ? 'No effects selected' : count + (count === 1 ? ' effect selected' : ' effects selected');
    const box = $('br-notes'); box.innerHTML = '';
    notes.forEach((m) => { const p = document.createElement('p'); p.textContent = m; box.appendChild(p); });
  };
  /* Custom dropdown mirroring each native select (the select stays as the source of truth for saved state and links). */
  const buildDD = (sel, n) => {
    sel.classList.add('br-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    const wrap = document.createElement('div'); wrap.className = 'br-dd';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'br-dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Effect ' + n);
    const txt = document.createElement('span'); txt.className = 'br-dd-text'; btn.appendChild(txt);
    const list = document.createElement('ul'); list.className = 'br-dd-list'; list.id = 'br-dd-list' + n; list.setAttribute('role', 'listbox'); list.tabIndex = -1; list.hidden = true;
    list.setAttribute('aria-label', 'Effect ' + n + ' options'); btn.setAttribute('aria-controls', list.id);
    wrap.appendChild(btn); wrap.appendChild(list);
    let items = [], active = -1;
    const label = () => { const o = sel.options[sel.selectedIndex]; const has = !!(o && o.value); const e = has && EFFECTS.find((x) => x[0] === o.value); if (e && e.html) txt.innerHTML = e.html; else txt.textContent = has ? o.textContent : 'Choose an effect'; btn.classList.toggle('is-empty', !has); };
    const setActive = (i, scroll) => {
      if (items[active]) items[active].classList.remove('is-active');
      active = i; const it = items[i];
      if (it) { it.classList.add('is-active'); list.setAttribute('aria-activedescendant', it.id); if (scroll) it.scrollIntoView({ block: 'nearest' }); }
    };
    const render = () => {
      list.innerHTML = ''; items = [];
      [...sel.options].forEach((o, i) => {
        const li = document.createElement('li'); li.className = 'br-dd-opt' + (o.value ? '' : ' is-none'); li.id = 'br-dd' + n + '-' + i; li.setAttribute('role', 'option');
        li.dataset.value = o.value; li.setAttribute('aria-selected', String(sel.selectedIndex === i)); if (o.disabled) li.setAttribute('aria-disabled', 'true');
        const e = EFFECTS.find((x) => x[0] === o.value); const t = document.createElement('span'); if (e && e.html) t.innerHTML = e.html; else t.textContent = 'None'; li.appendChild(t);
        list.appendChild(li); items.push(li);
      });
    };
    const isOpen = () => !list.hidden;
    const open = () => {
      render(); list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      list.classList.remove('flip'); const r = list.getBoundingClientRect(); if (r.bottom > innerHeight && btn.getBoundingClientRect().top > r.height + 12) list.classList.add('flip');
      setActive(Math.max(0, sel.selectedIndex), true); list.focus({ preventScroll: true });
    };
    const close = (refocus) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
    const choose = (i) => {
      const o = sel.options[i]; if (!o || o.disabled) return;
      sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); close(true);
    };
    const move = (d) => { let i = active; do { i += d; } while (items[i] && items[i].getAttribute('aria-disabled') === 'true'); if (items[i]) setActive(i, true); };
    btn.addEventListener('click', () => { isOpen() ? close(false) : open(); });
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) open(); } });
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0, true); }
      else if (e.key === 'End') { e.preventDefault(); setActive(items.length - 1, true); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') { close(false); }
      else if (e.key.length === 1) {
        const q = e.key.toLowerCase(); const from = active + 1;
        const order = items.map((_, i) => (from + i) % items.length).find((i) => sel.options[i].textContent.toLowerCase().startsWith(q) && sel.options[i].value && !sel.options[i].disabled);
        if (order !== undefined) setActive(order, true);
      }
    });
    list.addEventListener('mousemove', (e) => { const li = e.target.closest('.br-dd-opt'); if (li) { const i = items.indexOf(li); if (i !== active) setActive(i, false); } });
    list.addEventListener('click', (e) => { const li = e.target.closest('.br-dd-opt'); if (li) choose(items.indexOf(li)); });
    document.addEventListener('mousedown', (e) => { if (isOpen() && !wrap.contains(e.target)) close(false); });
    sel.addEventListener('change', label);
    label();
  };
  sels.forEach((sel, i) => buildDD(sel, i + 1));
  sels.forEach((s) => s.addEventListener('change', update));
  document.querySelectorAll('input[name^="br-g"]').forEach((r) => r.addEventListener('change', update));
  update();

  /* ---- Custom baseline: recomputes every bracelet value from five inputs. Default baseline = the published table. ---- */
  const BASE_DEF = { wp: 230000, ms: 630000, add: 35, cr: 70, cd: 250 };
  const LIM = { wp: [10000, 999000, 'Weapon Power'], ms: [10000, 999000, 'STR/DEX/INT'], add: [10, 100, 'Additional Damage'], cr: [0, 300, 'Total crit rate'], cd: [100, 999, 'Crit Damage'] };
  const compute = (b) => {
    const c = b.cr / 100, cd = b.cd / 100, add = b.add / 100;
    const sup = Math.sqrt(b.wp * b.ms / 6) * 1.088 * 0.3447;
    const ap = (wp, ms) => Math.floor((Math.sqrt(wp * ms / 6) * 1.088 + 3990 + sup) * 1.1234);
    const base = ap(b.wp, b.ms);
    const wpg = (d) => ap(b.wp + d * 1.09, b.ms) / base - 1;
    const sg = (d) => ap(b.wp, b.ms + d * 1.09) / base - 1;
    /* Average hit. Since Dec 16, 2026 crit above 100% can crit again (Stacked Crit Hit); Crit Hit Damage still counts once per hit. */
    const hit = (q, d, bonus) => q <= 1 ? 1 + q * (d * bonus - 1) : (1 + q * (d - 1)) * bonus;
    const den = hit(c, cd, 1);
    const rate = (x, dual) => hit(c + x, cd, dual ? 1.015 : 1) / den - 1;
    const dmg = (y, dual) => hit(c, cd + y, dual ? 1.015 : 1) / den - 1;
    const p = (f, arr) => arr.map((v) => f(v) * 100);
    const addAlone = p((x) => x / (1 + add), [0.025, 0.03, 0.035]);
    const out = {
      a3: p((x) => rate(x, true), [0.034, 0.042, 0.05]),
      a1: addAlone.map((a) => ((a / 100 + 1) * (0.025 / 1.07 + 1) - 1) * 100),
      a2: p((y) => dmg(y, true), [0.068, 0.084, 0.10]),
      a5: [4.5 - 1.4, 5 - 1.4, 5.5 - 1.4],
      a8: p((x) => rate(x, false), [0.034, 0.042, 0.05]),
      a7: p((y) => dmg(y, false), [0.068, 0.084, 0.10]),
      a13: [2 + 4 * 0.05, 2.5 + 4.5 * 0.05, 3 + 5 * 0.05],
      a10: [2.25, 2.7, 3.15], a11: [2.25, 2.7, 3.15], a12: [2.25, 2.7, 3.15],
      a14: [2, 2.5, 3],
      a15: p((x) => x / (1 + add), [0.03, 0.035, 0.04]),
      a4: p(wpg, [7200 + 2000 * 0.99, 8100 + 2200 * 0.99, 9000 + 2400 * 0.99]),
      a6: p(wpg, [6900 + 12.5 * 130, 7800 + 12.5 * 140, 8700 + 12.5 * 150]),
      a9: p(wpg, [7200, 8100, 9000]),
      a16: p(wpg, [1160 * 5, 1320 * 5, 1480 * 5]),
      a17: p(sg, [12000, 14000, 16000])
    };
    const r2 = (v) => Math.round((v + 1e-9) * 100) / 100;
    Object.keys(out).forEach((k) => { out[k] = out[k].map(r2); });
    out.__add = addAlone.map(r2);
    return out;
  };
  window.__brCompute = compute;
  EFFECTS.forEach((e, i) => { e.idx = i; });
  const tbody = document.querySelector('.table-bracelet-dps tbody');
  const rowOf = {}; tableRows.forEach((tr) => { rowOf[tr.dataset.eid] = tr; });
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const tidy = (v) => String(Math.round(v * 1000) / 1000);
  let cur = Object.assign({}, BASE_DEF);
  const applyValues = (b) => {
    const v = compute(b);
    EFFECTS.forEach((e) => { const x = v[e[0]]; if (x) { e[2] = x[0]; e[3] = x[1]; e[4] = x[2]; } });
    EFFECTS.sort((a, z) => (Math.round(z[4] * 100) - Math.round(a[4] * 100)) || (a.idx - z.idx));
    let rank = 0, prev = null;
    EFFECTS.forEach((e) => {
      const tr = rowOf[e[0]]; if (!tr) return;
      const l = Math.round(e[4] * 100); if (l !== prev) { rank++; prev = l; }
      tr.querySelector('.rank-badge').textContent = String(rank);
      tr.children[2].textContent = e[2].toFixed(2) + '%'; tr.children[3].textContent = e[3].toFixed(2) + '%'; tr.children[4].textContent = e[4].toFixed(2) + '%';
      tbody.appendChild(tr);
    });
    const addEl = $('tip-add-vals');
    if (addEl) addEl.innerHTML = '<span class="t-blue">' + v.__add[0].toFixed(2) + '%</span> / <span class="t-purple">' + v.__add[1].toFixed(2) + '%</span> / <span class="t-orange">' + v.__add[2].toFixed(2) + '%</span>';
    sels.forEach((sel) => {
      const keep = sel.value;
      [...sel.options].forEach((o) => { if (o.value) o.remove(); });
      EFFECTS.forEach((e) => { const o = document.createElement('option'); o.value = e[0]; o.textContent = e[1]; sel.appendChild(o); });
      sel.value = keep; sel.dispatchEvent(new Event('change'));
    });
    $('tb-wp').textContent = fmt(b.wp); $('tb-ms').textContent = fmt(b.ms);
    $('tb-add').textContent = tidy(b.add) + '%'; $('tb-cr').textContent = tidy(b.cr) + '%'; $('tb-cd').textContent = tidy(b.cd) + '%';
  };
  const chk = $('br-custom'), wrap = $('br-base-wrap'), box = $('br-base'), msg = $('br-base-msg');
  const inputs = [...document.querySelectorAll('#br-base [data-k]')];
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('lopg-br-baseline') || 'null'); } catch (e) { return null; } },
    set(o) { try { localStorage.setItem('lopg-br-baseline', JSON.stringify(o)); } catch (e) {} },
    del() { try { localStorage.removeItem('lopg-br-baseline'); } catch (e) {} }
  };
  const save = () => { const same = Object.keys(BASE_DEF).every((k) => cur[k] === BASE_DEF[k]); if (!chk.checked && same) store.del(); else store.set({ on: chk.checked, v: cur }); };
  const refresh = () => {
    BR_CUSTOM = chk.checked;
    wrap.inert = !chk.checked; box.classList.toggle('is-custom', chk.checked); $('br-chip').hidden = !chk.checked; $('br-tip-custom').hidden = !chk.checked;
    applyValues(chk.checked ? cur : BASE_DEF);
    update(); save();
  };
  const setMsg = (t) => { msg.textContent = t || ''; };
  const parse = (txt) => { const n = parseFloat(String(txt).replace(/[,\s]/g, '')); return isFinite(n) ? n : null; };
  const inRange = (k, n) => n !== null && n >= LIM[k][0] && n <= LIM[k][1];
  inputs.forEach((inp) => {
    const k = inp.dataset.k;
    inp.addEventListener('input', () => { const n = parse(inp.value); if (inRange(k, n)) { cur[k] = n; setMsg(''); if (chk.checked) refresh(); } });
    inp.addEventListener('change', () => {
      const n = parse(inp.value), lim = LIM[k];
      if (n === null) { inp.value = cur[k]; setMsg(lim[2] + ' needs a number, so your last value was kept.'); }
      else if (n < lim[0] || n > lim[1]) { cur[k] = Math.min(lim[1], Math.max(lim[0], n)); inp.value = cur[k]; setMsg(lim[2] + ' must be between ' + fmt(lim[0]) + ' and ' + fmt(lim[1]) + '. It was set to ' + fmt(cur[k]) + '.'); }
      else { cur[k] = n; setMsg(''); }
      if (chk.checked) refresh(); else save();
    });
  });
  chk.addEventListener('change', () => { setMsg(''); refresh(); });
  $('br-base-reset').addEventListener('click', () => {
    cur = Object.assign({}, BASE_DEF); inputs.forEach((i) => { i.value = cur[i.dataset.k]; });
    chk.checked = false; setMsg('Default baseline restored.'); refresh();
  });
  try {
    const sv = store.get();
    if (sv && sv.v) {
      Object.keys(BASE_DEF).forEach((k) => { const n = parse(sv.v[k]); cur[k] = inRange(k, n) ? n : BASE_DEF[k]; });
      inputs.forEach((i) => { i.value = cur[i.dataset.k]; });
      chk.checked = !!sv.on;
    }
  } catch (e) {}
  refresh();
})();


/* Standard dropdown: any <select data-dd> becomes the same modern custom dropdown used on Bracelets.
   The native select stays as the source of truth (saved state, links and Reset keep working). */
(function () {
  document.querySelectorAll('select[data-dd]').forEach((sel, n) => {
    const lab = document.querySelector('label[for="' + sel.id + '"]');
    sel.classList.add('br-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    const wrap = document.createElement('div'); wrap.className = 'br-dd';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'br-dd-btn'; btn.id = sel.id + '-dd';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    if (lab) lab.setAttribute('for', btn.id); if (lab) sel.setAttribute('aria-label', lab.textContent.trim());
    const txt = document.createElement('span'); txt.className = 'br-dd-text'; btn.appendChild(txt);
    const list = document.createElement('ul'); list.className = 'br-dd-list'; list.id = sel.id + '-list'; list.setAttribute('role', 'listbox'); list.tabIndex = -1; list.hidden = true;
    if (lab) list.setAttribute('aria-label', lab.textContent.trim());
    btn.setAttribute('aria-controls', list.id);
    wrap.appendChild(btn); wrap.appendChild(list);
    let items = [], active = -1;
    const label = () => { const o = sel.options[sel.selectedIndex]; txt.textContent = o ? o.textContent : ''; };
    const setActive = (i, scroll) => {
      if (items[active]) items[active].classList.remove('is-active');
      active = i; const it = items[i];
      if (it) { it.classList.add('is-active'); list.setAttribute('aria-activedescendant', it.id); if (scroll) it.scrollIntoView({ block: 'nearest' }); }
    };
    const render = () => {
      list.innerHTML = ''; items = [];
      [...sel.options].forEach((o, i) => {
        const li = document.createElement('li'); li.className = 'br-dd-opt'; li.id = sel.id + '-o' + i; li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(sel.selectedIndex === i)); if (o.disabled) li.setAttribute('aria-disabled', 'true');
        const t = document.createElement('span'); t.textContent = o.textContent; li.appendChild(t); list.appendChild(li); items.push(li);
      });
    };
    const isOpen = () => !list.hidden;
    const open = () => {
      render(); list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      list.classList.remove('flip'); const r = list.getBoundingClientRect(); if (r.bottom > innerHeight && btn.getBoundingClientRect().top > r.height + 12) list.classList.add('flip');
      setActive(Math.max(0, sel.selectedIndex), true); list.focus({ preventScroll: true });
    };
    const close = (refocus) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
    const choose = (i) => { const o = sel.options[i]; if (!o || o.disabled) return; sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); close(true); };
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
        const hit = items.map((_, i) => (from + i) % items.length).find((i) => sel.options[i].textContent.toLowerCase().startsWith(q) && !sel.options[i].disabled);
        if (hit !== undefined) setActive(hit, true);
      }
    });
    list.addEventListener('mousemove', (e) => { const li = e.target.closest('.br-dd-opt'); if (li) { const i = items.indexOf(li); if (i !== active) setActive(i, false); } });
    list.addEventListener('click', (e) => { const li = e.target.closest('.br-dd-opt'); if (li) choose(items.indexOf(li)); });
    document.addEventListener('mousedown', (e) => { if (isOpen() && !wrap.contains(e.target)) close(false); });
    sel.addEventListener('change', label); label();
  });
})();

;

/* Info tooltips: <button class="info-tip" data-tip="ID"> shows <div class="info-pop" id="ID" hidden>. Hover or focus previews it; click or tap pins it open; Esc or an outside tap closes. */
(function () {
  const btns = [...document.querySelectorAll('.info-tip[data-tip]')];
  let openBtn = null, pinned = false, hoverTimer = null;
  const pop = (b) => document.getElementById(b.dataset.tip);
  const place = (b, p) => {
    p.style.left = '0px'; p.style.top = '0px';
    const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, m = 12, g = 8;
    const left = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), innerWidth - w - m);
    let top = r.bottom + g; if (top + h > innerHeight - m && r.top - g - h > m) top = r.top - g - h;
    p.style.left = Math.round(left) + 'px'; p.style.top = Math.round(top) + 'px';
  };
  const close = () => { if (!openBtn) return; const p = pop(openBtn); if (p) { p.hidden = true; p.style.left = '-9999px'; }  openBtn.setAttribute('aria-expanded', 'false'); openBtn.removeAttribute('aria-describedby'); openBtn = null; pinned = false; };
  const open = (b) => { if (openBtn === b) return; close(); const p = pop(b); if (!p) return; p.style.visibility = 'hidden'; p.hidden = false; place(b, p); p.style.visibility = ''; b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-describedby', p.id); openBtn = b; };
  btns.forEach((b) => {
    b.addEventListener('click', (e) => { e.stopPropagation(); if (openBtn === b && pinned) close(); else { open(b); pinned = true; } });
    b.addEventListener('mouseenter', () => { clearTimeout(hoverTimer); if (!pinned) open(b); });
    b.addEventListener('mouseleave', () => { hoverTimer = setTimeout(() => { if (openBtn === b && !pinned) close(); }, 150); });
    b.addEventListener('focus', () => { if (!pinned) open(b); });
    b.addEventListener('blur', () => { setTimeout(() => { if (openBtn === b && !pinned && !b.matches(':hover')) close(); }, 0); });
  });
  const reposition = () => { if (!openBtn) return; const r = openBtn.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) close(); else place(openBtn, pop(openBtn)); };
  document.addEventListener('click', (e) => { if (openBtn && !e.target.closest('.info-pop')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openBtn) { const b = openBtn; close(); b.focus(); } });
  addEventListener('scroll', reposition, { passive: true, capture: true });
  addEventListener('resize', reposition);
  document.querySelectorAll('nav.tabs button, .group-nav button').forEach((x) => x.addEventListener('click', close));
})();

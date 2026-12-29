
(function () {
  const btn = document.querySelector('#cn-bar button'), more = document.getElementById('cn-more');
  if (btn) btn.addEventListener('click', () => { more.hidden = !more.hidden; btn.setAttribute('aria-expanded', String(!more.hidden)); });
})();

  const PAGE_URL = {"home": "/", "auction": "/auction-calculator/", "ssb": "/ssb-calculator/", "bluntthorn": "/blunt-thorn-calculator/", "honing": "/honing-calculator/", "accessories": "/accessories/", "arkgrid": "/ark-grid/", "bracelets": "/bracelets/", "positional": "/positional-attack/", "buffpriority": "/buff-icon-priority/", "synergy": "/synergy/", "paradise": "/paradise/", "resources": "/resources/", "raids": "/raid-planner/"};
  const PAGE_LABEL = {"home": "Home", "auction": "Auction Calculator", "ssb": "SSB Calculator", "bluntthorn": "BT Calculator", "honing": "Honing Calculator", "accessories": "Accessories", "arkgrid": "Ark Grid", "bracelets": "Bracelets", "positional": "Positional Attack", "buffpriority": "Buff Icon Priority", "synergy": "Synergy", "paradise": "Paradise", "resources": "Resources", "raids": "Raid Planner"};
  const PAGE = document.body.dataset.page;

  function safePushHash(newHash) {
    if (location.hash === newHash) return;
    try {
      history.replaceState(null, '', newHash);
    } catch (e) {
      // Some embedded/sandboxed preview contexts (e.g. about:srcdoc) don't
      // allow URL changes — fail silently, the tab/category switch itself
      // still works fine, only the shareable-link URL won't update there.
    }
  }

  // Phones only: scroll the tab strip so the active tab is fully visible
  function keepTabInView(btn, smooth) {
    try {
      if (!window.matchMedia('(max-width: 640px)').matches) return;
      const nav = btn.closest('nav');
      if (!nav || nav.scrollWidth <= nav.clientWidth) return;
      const nr = nav.getBoundingClientRect(), br = btn.getBoundingClientRect();
      const left = nav.scrollLeft + (br.left - nr.left) - (nr.width - br.width) / 2;
      nav.scrollTo({ left: Math.max(0, left), behavior: (smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'smooth' : 'auto' });
    } catch (e) { /* purely cosmetic */ }
  }

  // Keep focused / scrolled-to elements clear of the sticky header
  (function () {
    const header = document.querySelector('header');
    if (!header) return;
    const sync = () => { document.documentElement.style.scrollPaddingTop = (header.offsetHeight + 12) + 'px'; };
    if (window.ResizeObserver) new ResizeObserver(sync).observe(header);
    else { sync(); window.addEventListener('resize', sync); }
  })();

  (function () {
    const id = location.hash.replace(/^#/, '');
    if (!id) return;
    const cat = document.querySelector('.syn-cat[data-syn-id="' + CSS.escape(id) + '"]');
    if (!cat) return;
    cat.classList.add('active');
    const hbtn = cat.querySelector('.syn-cat-header');
    if (hbtn) hbtn.setAttribute('aria-expanded', 'true');
  })();
  window.addEventListener('load', () => { const a = document.querySelector('nav.tabs a.active'); if (a) keepTabInView(a, false); });

  // Skip link: jump to the content without adding #main to the address
  document.getElementById('skip-link').addEventListener('click', function (e) {
    e.preventDefault();
    const m = document.getElementById('main');
    m.focus({ preventScroll: true });
    m.scrollIntoView({ block: 'start' });
  });

  const subButtons = document.querySelectorAll('.subtabs button');
  const subPages = document.querySelectorAll('.subpage');
  subButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      subButtons.forEach(b => b.classList.remove('active'));
      subPages.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.subtarget).classList.add('active');
    });
  });

  document.querySelectorAll('.syn-cat-header').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.closest('.syn-cat');
      const isActive = cat.classList.contains('active');
      cat.classList.toggle('active', !isActive);
      btn.setAttribute('aria-expanded', String(!isActive));
      if (!isActive) {
        const newHash = '#' + cat.dataset.synId;
        safePushHash(newHash);
      }
    });
  });

  (function() {
    const dropdown = document.querySelector('.syn-filter-dropdown');
    const toggleBtn = document.getElementById('syn-filter-toggle');
    const toggleLabel = document.getElementById('syn-filter-toggle-label');
    const panel = document.getElementById('syn-filter-panel');
    const checkboxes = panel ? Array.from(panel.querySelectorAll('input[type="checkbox"]')) : [];
    const clearBtn = document.getElementById('syn-filter-clear');
    const resultEl = document.getElementById('syn-filter-result');
    if (!toggleBtn) return;
    const allCards = document.querySelectorAll('#synergy .syn-card[data-class]');
    const allCats = document.querySelectorAll('#synergy .syn-cat');

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (dropdown.classList.contains('open') && !dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
      }
    });

    function updateToggleLabel(selectedLabels) {
      if (!selectedLabels.length) {
        toggleLabel.textContent = 'Find your class';
      } else if (selectedLabels.length === 1) {
        toggleLabel.textContent = selectedLabels[0];
      } else {
        toggleLabel.textContent = `${selectedLabels.length} classes selected`;
      }
    }

    function clearFilter() {
      checkboxes.forEach(cb => { cb.checked = false; });
      allCards.forEach(c => c.classList.remove('syn-match', 'syn-dim'));
      allCats.forEach(cat => {
        cat.classList.remove('active');
        const hbtn = cat.querySelector('.syn-cat-header');
        if (hbtn) hbtn.setAttribute('aria-expanded', 'false');
      });
      resultEl.textContent = '';
      clearBtn.style.display = 'none';
      updateToggleLabel([]);
    }

    function applyFilter() {
      const checked = checkboxes.filter(cb => cb.checked);
      const selected = checked.map(cb => cb.value);
      const labels = checked.map(cb => cb.closest('.syn-filter-option').textContent.trim());
      updateToggleLabel(labels);

      if (!selected.length) {
        allCards.forEach(c => c.classList.remove('syn-match', 'syn-dim'));
        allCats.forEach(cat => {
          cat.classList.remove('active');
          const hbtn = cat.querySelector('.syn-cat-header');
          if (hbtn) hbtn.setAttribute('aria-expanded', 'false');
        });
        resultEl.textContent = '';
        clearBtn.style.display = 'none';
        return;
      }

      const matches = [];
      allCards.forEach(c => {
        if (selected.includes(c.dataset.class)) {
          c.classList.add('syn-match');
          c.classList.remove('syn-dim');
          matches.push(c);
        } else {
          c.classList.remove('syn-match');
          c.classList.add('syn-dim');
        }
      });

      allCats.forEach(cat => {
        const hasMatch = cat.querySelector('.syn-card.syn-match');
        const hbtn = cat.querySelector('.syn-cat-header');
        if (hasMatch) {
          cat.classList.add('active');
          if (hbtn) hbtn.setAttribute('aria-expanded', 'true');
        } else {
          cat.classList.remove('active');
          if (hbtn) hbtn.setAttribute('aria-expanded', 'false');
        }
      });

      clearBtn.style.display = 'inline-flex';
      const labelText = labels.length > 2
        ? `${labels.slice(0, 2).join(', ')} +${labels.length - 2} more`
        : labels.join(' & ');
      const catCount = new Set(matches.map(c => c.closest('.syn-cat').dataset.synId)).size;
      resultEl.textContent = matches.length
        ? `${labelText} appear${labels.length === 1 ? 's' : ''} in ${catCount} categor${catCount === 1 ? 'y' : 'ies'} below`
        : `No listed DPS synergy for ${labelText}`;
    }

    checkboxes.forEach(cb => cb.addEventListener('change', applyFilter));
    clearBtn.addEventListener('click', clearFilter);
  })();

  document.querySelectorAll('.subtabs2 button').forEach(btn => {
    btn.addEventListener('click', () => {
      const scope = btn.closest('.subpage');
      scope.querySelectorAll('.subtabs2 button').forEach(b => b.classList.remove('active2'));
      scope.querySelectorAll('.subpage2').forEach(p => p.classList.remove('active2'));
      btn.classList.add('active2');
      document.getElementById(btn.dataset.subtarget2).classList.add('active2');
    });
  });

  /* ================= SITE SEARCH ================= */
  (function() {
    const TAB_LABELS = {
      home: 'Home', ssb: 'SSB Calculator', bluntthorn: 'BT Calculator', auction: 'Auction Calculator', honing: 'Honing Calculator', accessories: 'Accessories', arkgrid: 'Ark Grid',
      bracelets: 'Bracelets', positional: 'Positional Attack',
      buffpriority: 'Buff Icon Priority', paradise: 'Paradise',
      synergy: 'Synergy', resources: 'Resources'
    };

    const TAB_ALIASES = { honing: 'Honing Calculator (Calculators)', bluntthorn: 'Blunt Thorn Calculator (Calculators)', auction: 'Auction bid Calculator (Calculators)', ssb: 'Supersonic Breakthrough Calculator (Calculators)', positional: 'Combat', buffpriority: 'Combat' };

    function extractText(el) {
      let text = '';
      el.childNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
        else if (node.nodeType === Node.ELEMENT_NODE) text += ' ' + extractText(node) + ' ';
      });
      return text;
    }

    const SEL = 'li, tr, .syn-card, .resource-card, .astro-card, .buff-row';
    function rows(pageEl) {
      return Array.from(pageEl.querySelectorAll(SEL)).filter(el => {
        if (el.tagName === 'TR' && !el.querySelector('td')) return false; // header rows
        if (el.closest('.syn-filter-panel')) return false;
        if (el.tagName === 'LI' && el.closest('tr, .syn-card, .resource-card, .astro-card')) return false;
        return true;
      });
    }
    async function loadPages() {
      const parser = new DOMParser();
      const out = [document.querySelector('.page')];
      await Promise.all(Object.keys(PAGE_URL).filter(id => id !== PAGE).map(async id => {
        try {
          const r = await fetch(PAGE_URL[id]);
          if (!r.ok) return;
          const d = parser.parseFromString(await r.text(), 'text/html');
          const p = d.getElementById(id);
          if (p) out.push(p);
        } catch (e) { /* offline: search this page only */ }
      }));
      return out;
    }
    function buildIndex(pageEls) {
      const index = [];

      // Tab names themselves, so typing a tab name finds it
      Object.keys(TAB_LABELS).forEach(id => {
        index.push({ el: null, tabId: id, title: TAB_LABELS[id], context: TAB_ALIASES[id] ? 'Jump to tab — ' + TAB_ALIASES[id] : 'Jump to tab' });
      });

      pageEls.forEach(pageEl => {
        const tabId = pageEl.id;
        const tabLabel = TAB_LABELS[tabId] || tabId;

        rows(pageEl).forEach((el, n) => {

          let title = extractText(el).trim().replace(/\s+/g, ' ');
          if (!title) return;
          if (title.length > 140) title = title.slice(0, 140) + '…';

          let context = tabLabel;
          const synCat = el.closest('.syn-cat');
          if (synCat) {
            const nameEl = synCat.querySelector('.syn-cat-name');
            if (nameEl) context = `${tabLabel} — ${nameEl.textContent.trim()}`;
          } else {
            const block = el.closest('section.block, .table-wrap, .priority-card, .resource-card, .astro-card, .pos-card');
            if (block && block !== el) {
              const heading = block.querySelector('h2, h3');
              if (heading) context = `${tabLabel} — ${heading.textContent.trim()}`;
            }
          }

          index.push({ el: tabId === PAGE ? el : null, n, tabId, title, context, syn: synCat ? synCat.dataset.synId : '' });
        });
      });

      return index;
    }

    let SEARCH_INDEX = null;

    const searchWrap = document.querySelector('.site-search');
    const toggleBtn = document.getElementById('search-toggle');
    const panel = document.getElementById('search-panel');
    const input = document.getElementById('search-input');
    const resultsEl = document.getElementById('search-results');
    if (!searchWrap || !toggleBtn) return;

    toggleBtn.setAttribute('aria-controls', 'search-panel');
    toggleBtn.setAttribute('aria-expanded', 'false');

    let LOADING = null;
    function openSearch() {
      if (!SEARCH_INDEX && !LOADING) {
        SEARCH_INDEX = buildIndex([document.querySelector('.page')]);
        LOADING = loadPages().then(els => { SEARCH_INDEX = buildIndex(els); if (input.value) renderResults(input.value); });
      }
      searchWrap.classList.add('open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      input.value = '';
      resultsEl.innerHTML = '';
      setTimeout(() => input.focus(), 50);
    }

    function closeSearch() {
      searchWrap.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (searchWrap.classList.contains('open')) closeSearch();
      else openSearch();
    });

    document.addEventListener('click', (e) => {
      if (searchWrap.classList.contains('open') && !searchWrap.contains(e.target)) closeSearch();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchWrap.classList.contains('open')) {
        const hadFocus = searchWrap.contains(document.activeElement);
        closeSearch();
        if (hadFocus) toggleBtn.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        if (searchWrap.classList.contains('open')) closeSearch(); else openSearch();
      }
    });

    function highlight(text, query) {
      const i = text.toLowerCase().indexOf(query.toLowerCase());
      if (i === -1) return text;
      return text.slice(0, i) + '<mark>' + text.slice(i, i + query.length) + '</mark>' + text.slice(i + query.length);
    }

    function renderResults(query) {
      resultsEl.innerHTML = '';
      if (!query.trim()) return;
      if (!SEARCH_INDEX) return;
      const q = query.trim().toLowerCase();
      const matches = SEARCH_INDEX.filter(item =>
        item.title.toLowerCase().includes(q) || item.context.toLowerCase().includes(q)
      ).slice(0, 8);

      if (!matches.length) {
        resultsEl.innerHTML = '<div class="search-empty">No matches found.</div>';
        return;
      }

      matches.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-result-item';
        btn.innerHTML = `<div class="search-result-title">${highlight(item.title, query)}</div><div class="search-result-context">${item.context}</div>`;
        btn.addEventListener('click', () => jumpTo(item));
        resultsEl.appendChild(btn);
      });
    }

    function flash(el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        el.classList.add('search-match-flash');
        setTimeout(() => el.classList.remove('search-match-flash'), 1700);
      }, 120);
    }
    function openCat(el) {
      const synCat = el.closest('.syn-cat');
      if (synCat && !synCat.classList.contains('active')) {
        synCat.classList.add('active');
        const hbtn = synCat.querySelector('.syn-cat-header');
        if (hbtn) hbtn.setAttribute('aria-expanded', 'true');
      }
      if (synCat) safePushHash('#' + synCat.dataset.synId);
    }
    function jumpTo(item) {
      closeSearch();
      if (item.tabId !== PAGE) {
        if (item.n !== undefined) { try { sessionStorage.setItem('lopg-jump', JSON.stringify({ t: item.tabId, n: item.n })); } catch (e) {} }
        location.href = PAGE_URL[item.tabId] + (item.syn ? '#' + item.syn : '');
        return;
      }
      if (!item.el) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      openCat(item.el);
      flash(item.el);
    }
    // Arrived from a search on another page: highlight the row
    (function () {
      let j = null;
      try { j = JSON.parse(sessionStorage.getItem('lopg-jump') || 'null'); sessionStorage.removeItem('lopg-jump'); } catch (e) {}
      if (!j || j.t !== PAGE) return;
      const el = rows(document.querySelector('.page'))[j.n];
      if (el) { openCat(el); flash(el); }
    })();

    input.addEventListener('input', () => renderResults(input.value));

    // Keyboard: Enter opens the top result, Down/Up move through the results
    input.addEventListener('keydown', (e) => {
      const items = Array.from(resultsEl.querySelectorAll('.search-result-item'));
      if (!items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); items[0].focus(); }
      else if (e.key === 'Enter') { e.preventDefault(); items[0].click(); }
    });
    resultsEl.addEventListener('keydown', (e) => {
      const items = Array.from(resultsEl.querySelectorAll('.search-result-item'));
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[i]).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : input).focus(); }
    });
  })();

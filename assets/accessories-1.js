
/* Accessory calculator: reads the Value -> Damage Conversion tables above, so the numbers can never drift from them. */
(function () {
  const root = document.getElementById('acc-calc'); if (!root) return;
  const $ = (id) => document.getElementById(id);
  const readTable = (cls) => {
    const t = document.querySelector('#accessories .table-pair table.' + cls); if (!t) return [];
    const groups = [];
    t.querySelectorAll('tbody tr').forEach((tr) => {
      if (tr.classList.contains('group-header')) { groups.push({ name: tr.textContent.trim(), tiers: {} }); return; }
      const c = tr.children, g = groups[groups.length - 1]; if (!g || c.length < 3) return;
      g.tiers[c[0].textContent.trim().toLowerCase()] = { val: c[1].textContent.trim(), cents: Math.round(parseFloat(c[2].textContent) * 100) };
    });
    return groups;
  };
  const DATA = { necklace: readTable('tv-necklace'), earring: readTable('tv-earring'), ring: readTable('tv-ring') };
  const common = readTable('tv-common');
  const COMMON = { wp: common[0], ap: common[1] };
  window.__ACC_DATA = { DATA, COMMON };
  const val = (name) => { const r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; };
  const setTier = (n, group) => {
    const box = $('acc-tier' + n);
    box.classList.toggle('is-off', !group);
    box.querySelectorAll('input').forEach((i) => { i.disabled = !group; });
    box.querySelectorAll('span[data-tier]').forEach((sp) => {
      const t = group && group.tiers[sp.dataset.tier];
      sp.textContent = ''; sp.appendChild(document.createTextNode(sp.dataset.tier.charAt(0).toUpperCase() + sp.dataset.tier.slice(1)));
      if (t) { const b = document.createElement('b'); b.textContent = t.val; sp.appendChild(b); }
    });
  };
  const update = () => {
    DATA.necklace = readTable('tv-necklace'); DATA.earring = readTable('tv-earring'); DATA.ring = readTable('tv-ring'); { const c = readTable('tv-common'); COMMON.wp = c[0]; COMMON.ap = c[1]; }
    const type = val('acc-type') || 'necklace', g = DATA[type] || [];
    const cm = val('acc-c'), cg = COMMON[cm] || null;
    $('acc-l1').textContent = g[0] ? g[0].name : ''; $('acc-l2').textContent = g[1] ? g[1].name : '';
    setTier(1, g[0]); setTier(2, g[1]); setTier(3, cg);
    if (!cg) { const z = document.querySelector('input[name="acc-t3"][value="0"]'); if (z && !z.checked) z.checked = true; }
    const parts = [];
    [[g[0], val('acc-t1')], [g[1], val('acc-t2')], [cg, val('acc-t3')]].forEach(([grp, tier]) => {
      const t = grp && grp.tiers[tier]; if (t) parts.push(t.cents);
    });
    const total = parts.reduce((a, b) => a + b, 0);
    $('acc-total').textContent = (total / 100).toFixed(2) + '%';
    $('acc-count').textContent = parts.length ? parts.map((c) => (c / 100).toFixed(2) + '%').join(' + ') : 'Nothing selected';
  };
  root.addEventListener('change', update);
  window.__accUpdate = update;
  update();
})();

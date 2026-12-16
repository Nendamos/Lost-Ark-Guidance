
/* Auction calculator: bid amounts for 4 / 8 / 16 player parties. */
(function () {
  const $ = (id) => document.getElementById(id);
  const valueEl = $('au-value'), profitEl = $('au-profit');
  if (!valueEl || !profitEl) return;
  const SIZES = [4, 8, 16];
  const fmt = (n) => n.toLocaleString('en-US');
  const breakEven = (v, n) => Math.floor(0.95 * v / n * (n - 1));
  const profitBid = (v, n) => Math.floor(0.92 * breakEven(v, n));
  const read = () => {
    const raw = parseFloat(valueEl.value);
    return Number.isFinite(raw) && raw > 0 ? Math.min(Math.floor(raw), 999999999) : 0;
  };
  const current = {};
  const update = () => {
    const v = read(), profit = profitEl.checked;
    $('au-mode').textContent = profit ? 'Profit bid (8% below break-even)' : 'Break-even bid';
    SIZES.forEach((n) => {
      const be = breakEven(v, n), main = profit ? profitBid(v, n) : be;
      current[n] = main;
      const out = v ? fmt(main) : '-';
      $('au-r' + n).textContent = out;
      $('au-r' + n).dataset.len = out.length > 7 ? 'long' : '';
      $('au-b' + n).textContent = 'Break-even: ' + (v ? fmt(be) : '-');
    });
    const box = $('au-callouts'); box.innerHTML = '';
    if (!v) { const p = document.createElement('p'); p.textContent = 'Enter a market value to see the bid amounts.'; box.appendChild(p); }
  };
  document.querySelectorAll('[data-au-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = btn.dataset.auCopy, text = String(current[n] || 0);
      const done = () => { const old = btn.textContent; btn.textContent = 'Copied'; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => window.prompt('Copy this amount:', text));
      else window.prompt('Copy this amount:', text);
    });
  });
  valueEl.addEventListener('input', update);
  profitEl.addEventListener('change', update);
  update();
})();

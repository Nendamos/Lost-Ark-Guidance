
/* Accessories: Support buffs switch (earring Attack Power % / Weapon Power % values + earring combo ranking) */
(function(){
  const sw = document.getElementById('acc-sup'); if (!sw) return;
  const KEY = 'lopg-acc-support';
  try { const v = localStorage.getItem(KEY); if (v !== null) sw.checked = v === '1'; } catch (e) {}
  const T = ['t-orange','t-orange','t-orange','t-purple','t-purple','t-purple','t-blue','t-blue','t-blue'];
  const NAMES = ['Low','Mid','High'];
  const vals = (on, name) => { const h = [...document.querySelectorAll('#accessories .table-pair tr.group-header')].find(r => r.textContent.trim() === name); const out = []; let r = h && h.nextElementSibling; while (r && !r.classList.contains('group-header') && out.length < 3) { const td = r.querySelector('td[data-sup]'); if (td) out.push(parseFloat(on ? td.dataset.sup : td.dataset.nosup)); r = r.nextElementSibling; } return out; };
  function combo(id, A, W){
    const tb = document.getElementById(id); if (!tb || A.length < 3 || W.length < 3) return;
    const rows = [];
    for (let a = 2; a >= 0; a--) for (let w = 2; w >= 0; w--) rows.push({a, w, t: Math.round((A[a] + W[w]) * 100)});
    rows.sort((x, y) => y.t - x.t || y.a - x.a);
    tb.innerHTML = rows.map((r, i) => '<tr><td><span class="rank-badge">' + (i + 1) + '</span></td><td><span class="t-stat-a">' + NAMES[r.a] + '</span> + <span class="t-stat-b">' + NAMES[r.w] + '</span></td><td class="' + T[i] + '">' + (r.t / 100).toFixed(2) + '%</td></tr>').join('');
  }
  function apply(){
    const on = sw.checked;
    document.querySelectorAll('#accessories td[data-sup]').forEach(td => { td.textContent = (on ? td.dataset.sup : td.dataset.nosup) + '%'; });
    combo('acc-neck-combo', vals(on, 'Additional Damage'), vals(on, 'Outgoing Damage'));
    combo('acc-ring-combo', vals(on, 'Crit Rate'), vals(on, 'Crit Damage'));
    combo('acc-ear-combo', vals(on, 'Attack Power %'), vals(on, 'Weapon Power %'));
    const n = document.getElementById('acc-ear-note');
    if (n) n.textContent = on
      ? 'Per point, Attack Power % is worth more than twice as much as Weapon Power %, because Weapon Power sits inside a square root. With a support, Weapon Power % loses a little more value.'
      : 'Per point, Attack Power % is worth more than twice as much as Weapon Power %, because Weapon Power sits inside a square root. These values are without a support.';
    if (window.__accUpdate) window.__accUpdate();
  }
  sw.addEventListener('change', () => { try { localStorage.setItem(KEY, sw.checked ? '1' : '0'); } catch (e) {} apply(); });
  apply();
})();

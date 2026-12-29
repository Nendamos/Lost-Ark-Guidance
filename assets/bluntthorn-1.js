
/* Blunt Thorn Calculator: values from the official Dec 16, 2026 notes (Crit the Halls). No cap on Evolution Damage since then. */
(function () {
  const CRIT_CAP = 80;
  const STAT_PER_PCT = 27.944;
  const MAX_CRIT_INPUT = 300;
  const BACK_ATTACK = 10;
  const SYNERGY = 10;
  const MASTER = 7;
  const LEVELS = {
    1: { flat: 9.5, rate: 1.2 },
    2: { flat: 19, rate: 1.4 },
  };
  const $ = (id) => document.getElementById("bt-" + id);
  const num = (v) => { const n = Number.parseFloat(v); return Number.isFinite(n) ? Math.max(n, 0) : 0; };
  const r2 = (v) => (Math.round((v + 1e-9) * 100) / 100);
  const fmt = (v) => r2(v).toFixed(2).replace(/\.?0+$/, "");
  const pct = (v) => fmt(v) + "%";

  const getLevel = () => {
    const el = document.querySelector("input[name='bt-level']:checked");
    const l = el ? Number(el.value) : 2;
    return LEVELS[l] ? l : 2;
  };

  const update = () => {
    const L = LEVELS[getLevel()];
    const critField = $("other");
    if (critField.value !== "" && num(critField.value) > MAX_CRIT_INPUT) critField.value = MAX_CRIT_INPUT;
    if (critField.value !== "" && Number.parseFloat(critField.value) < 0) critField.value = 0;
    const adr = $("adr").checked ? num($("adr-book").value) : 0;
    const pd = $("pd").checked ? num($("pd-book").value) + num($("pd-stone").value) : 0;
    const total = Math.min(num($("other").value), MAX_CRIT_INPUT) + ($("back").checked ? BACK_ATTACK : 0) + ($("synergy").checked ? SYNERGY : 0) + ($("master").checked ? MASTER : 0) + adr + pd;
    $("adr-sub").hidden = !$("adr").checked;
    $("pd-sub").hidden = !$("pd").checked;
    const above = Math.max(total - CRIT_CAP, 0);
    const converted = above * L.rate;
    const missing = Math.max(CRIT_CAP - total, 0);

    $("totalEvo").textContent = pct(L.flat + converted);
    $("totalCrit").textContent = pct(total);
    $("aboveCap").textContent = pct(above) + " above the " + CRIT_CAP + "% cap";
    $("per").textContent = "+" + pct(L.rate);
    $("missing").textContent = pct(missing);
    $("missingStat").textContent = Math.ceil(missing * STAT_PER_PCT - 1e-9) + " crit stat";
    $("flat").textContent = pct(L.flat);
    $("conv").textContent = pct(converted);
    $("above").textContent = pct(above);

    const msgs = [];
    if (total < CRIT_CAP) msgs.push("Below the " + CRIT_CAP + "% crit cap there is no conversion yet, only the flat " + pct(L.flat) + ".");
    const box = $("callouts");
    box.innerHTML = "";
    msgs.forEach((m) => { const p = document.createElement("p"); p.textContent = m; box.appendChild(p); });
  };

  $("other").addEventListener("input", update);
  ["back", "synergy", "master", "adr", "pd", "adr-book", "pd-book", "pd-stone"].forEach((id) => $(id).addEventListener("change", update));
  document.querySelectorAll("input[name='bt-level']").forEach((i) => i.addEventListener("change", update));
  update();
})();

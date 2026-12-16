
/* Blunt Thorn Calculator: values from the in-game Blunt Thorn tooltip. */
(function () {
  const CRIT_CAP = 80;
  const STAT_PER_PCT = 27.944;
  const MAX_CRIT_INPUT = 150;
  const BACK_ATTACK = 10;
  const SYNERGY = 10;
  const MASTER = 7;
  const LEVELS = {
    1: { flat: 7.5, rate: 1.25, cap: 52.5 },
    2: { flat: 15, rate: 1.5, cap: 75 },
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
    const converted = Math.min(above * L.rate, L.cap - L.flat);
    const evo = Math.min(L.flat + above * L.rate, L.cap);
    const needAbove = (L.cap - L.flat) / L.rate;
    const target = CRIT_CAP + needAbove;
    const capped = total >= target - 1e-9;
    const missing = capped ? 0 : target - total;
    const over = capped ? total - target : 0;

    $("totalEvo").textContent = pct(evo);
    $("totalCap").textContent = "Max " + pct(L.cap);
    $("totalCrit").textContent = pct(total);
    $("aboveCap").textContent = pct(above) + " above the " + CRIT_CAP + "% cap";
    $("progressBar").style.width = Math.min((evo / L.cap) * 100, 100) + "%";
    $("progressText").textContent = pct(evo) + " of " + pct(L.cap) + " cap";
    $("target").textContent = pct(target);
    $("targetNote").textContent = CRIT_CAP + "% cap + " + fmt(needAbove) + "% converted";
    $("missing").textContent = pct(missing);
    $("missingStat").textContent = Math.ceil(missing * STAT_PER_PCT - 1e-9) + " crit stat";
    $("over").textContent = pct(over);
    $("flat").textContent = pct(L.flat);
    $("conv").textContent = pct(converted);
    $("cap").textContent = pct(L.cap);

    const msgs = [];
    if (capped) {
      msgs.push("Blunt Thorn is maxed." + (over > 0.005 ? " " + pct(over) + " of crit is over the max and is wasted. Move it into other stats." : ""));
    } else if (total < CRIT_CAP) {
      msgs.push("Below the " + CRIT_CAP + "% crit cap there is no conversion yet, only the flat " + pct(L.flat) + ".");
    }
    const box = $("callouts");
    box.innerHTML = "";
    msgs.forEach((m) => { const p = document.createElement("p"); p.textContent = m; box.appendChild(p); });
  };

  $("other").addEventListener("input", update);
  ["back", "synergy", "master", "adr", "pd", "adr-book", "pd-book", "pd-stone"].forEach((id) => $(id).addEventListener("change", update));
  document.querySelectorAll("input[name='bt-level']").forEach((i) => i.addEventListener("change", update));
  update();
})();

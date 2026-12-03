// Which tests matter: aggregate numbers only (no patient-level data).
// Source: server script experiments/recommended_site_aggregates_2026-11-30.py (30 Nov 2026).
// "halved" = share of cases where, after the removal, the model finds the diagnosis at most half as likely
// (log-probability change below -0.69). Means and medians are log-probability changes (natural log).
const TI = {
  removal: {
    reference: {
      at: { rec: { n: 2854, halved: 0.206, mean: -0.509, lo: -0.601, hi: -0.419, median: -0.072 },
            ctrl: { n: 1787, halved: 0.091, mean: -0.046, lo: -0.083, hi: -0.013, median: -0.019 },
            all: { n: 589, halved: 0.486, mean: -2.876, lo: -3.418, hi: -2.378, median: -0.629 },
            paired: { n: 606, k: 358, p: "9 × 10⁻⁶" } },
      sw: { rec: { n: 478, halved: 0.429, mean: -1.012, lo: -1.291, hi: -0.743, median: -0.407 },
            ctrl: { n: 662, halved: 0.231, mean: -0.184, lo: -0.362, hi: -0.047, median: -0.040 },
            paired: { n: 183, k: 127, p: "2 × 10⁻⁷" } },
    },
    model: {
      at: { rec: { n: 2854, halved: 0.171, mean: -0.564, lo: -0.648, hi: -0.485, median: -0.110 },
            ctrl: { n: 1787, halved: 0.060, mean: -0.114, lo: -0.150, hi: -0.084, median: -0.040 },
            all: { n: 589, halved: 0.550, mean: -3.043, lo: -3.497, hi: -2.606, median: -0.914 },
            paired: { n: 606, k: 395, p: "7 × 10⁻¹⁴" } },
      sw: { rec: { n: 478, halved: 0.381, mean: -1.705, lo: -2.206, hi: -1.257, median: -0.382 },
            ctrl: { n: 662, halved: 0.174, mean: -0.369, lo: -0.511, hi: -0.240, median: -0.093 },
            paired: { n: 183, k: 133, p: "7 × 10⁻¹⁰" } },
    },
  },
  // 186 patients with 2+ recommended tests, all removed and then added back in random order (correct diagnosis)
  addBack: [
    { label: "None", n: 186, halved: 0.484, mean: -2.909, median: -0.634 },
    { label: "Up to a third", n: 155, halved: 0.400, mean: -2.300, median: -0.377 },
    { label: "A third to two thirds", n: 186, halved: 0.323, mean: -1.661, median: -0.196 },
    { label: "Over two thirds", n: 126, halved: 0.206, mean: -0.888, median: -0.130 },
    { label: "All (full prompt)", n: 186, halved: 0, mean: 0, median: 0 },
  ],
  // Fisher test, "none" vs all other patients: Top-1 p=0.034, Top-3 p=0.003
  accuracy: [ // all tests at once, 671 patients with an answer
    { label: "None of them", n: 48, top1: 21, top3: 26 },
    { label: "Less than half", n: 23, top1: 9, top3: 14 },
    { label: "Half or more", n: 168, top1: 82, top3: 113 },
    { label: "All of them", n: 432, top1: 280, top3: 342 },
  ],
  rounds: [ // stepwise, correct diagnosis
    { round: 2, rec: { n: 339, halved: 0.407, median: -0.370 }, ctrl: { n: 254, halved: 0.276, median: -0.044 } },
    { round: 3, rec: { n: 99, halved: 0.475, median: -0.593 }, ctrl: { n: 257, halved: 0.230, median: -0.110 } },
    { round: 4, rec: { n: 40, halved: 0.500, median: -0.637 }, ctrl: { n: 151, halved: 0.159, median: 0.018 } },
  ],
};

(() => {
  const pct = x => Math.round(x * 100) + "%";
  const f2 = x => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(2);
  const $ = id => document.getElementById(id);
  const bar = (label, value, max, color, tip, opts = {}) =>
    `<div class="ti-row${opts.strong ? " strong" : ""}"><div class="ti-lab">${label}${opts.sub ? `<small>${opts.sub}</small>` : ""}</div>` +
    `<div class="ti-track"><div class="ti-fill" style="width:${Math.max(value / max * 100, 0.6)}%;background:${color}" data-tip="${tip}"></div></div>` +
    `<div class="ti-val">${opts.text || pct(value)}</div></div>`;
  const axis = (max, step) => {
    let t = "";
    for (let v = 0; v <= max + 1e-9; v += step) t += `<span style="left:${v / max * 100}%">${Math.round(v * 100)}%</span>`;
    return `<div class="ti-row ti-axisrow"><div></div><div class="ti-axis">${t}</div><div></div></div>`;
  };

  // Invented example
  if ($("ti-idea")) $("ti-idea").innerHTML =
    bar("Full prompt", 1, 1, "var(--m-at)", "Starting point", { text: "100%" }) +
    bar("Without lipase", 0.22, 1, "var(--m-at)", "Invented example", { sub: "recommended" }) +
    bar("Without thyroid panel", 0.95, 1, "var(--muted)", "Invented example", { sub: "not recommended" });

  // Step 1: accuracy (Top-1)
  if ($("ti-acc")) $("ti-acc").innerHTML = TI.accuracy.map(g => bar(
    { "None of them": "None of their recommended results", "Less than half": "Less than half", "Half or more": "Half or more", "All of them": "All of them" }[g.label],
    g.top1 / g.n, 1, "var(--m-at)", `Top-1: ${g.top1} of ${g.n}. Top-3: ${g.top3} of ${g.n}`, { sub: `${g.n} patients`, strong: g.label === "All of them" || g.label === "None of them" })).join("") + axis(1, 0.25);

  const tip = v => `${pct(v.halved)} of ${v.n.toLocaleString("en")} removals. Average change ${f2(v.mean)} (95% CI ${f2(v.lo)} to ${f2(v.hi)}), median ${f2(v.median)}`;
  const R = TI.removal.reference;

  // Step 2: one at a time
  if ($("ti-r1")) $("ti-r1").innerHTML =
    bar("One recommended test", R.at.rec.halved, 0.6, "var(--m-at)", tip(R.at.rec)) +
    bar("One random other test", R.at.ctrl.halved, 0.6, "var(--muted)", tip(R.at.ctrl)) +
    `<div class="ti-sep"></div>` +
    bar("All recommended tests together", R.at.all.halved, 0.6, "var(--m-at)", tip(R.at.all), { strong: true }) +
    axis(0.6, 0.2);

  // Step 3: staircase
  if ($("ti-r2")) $("ti-r2").innerHTML = TI.addBack.map((p, i) =>
    `<div class="ti-col"><div class="ti-col-v">${pct(p.halved)}</div><div class="ti-col-track"><div class="ti-col-fill" style="height:${Math.max(p.halved / 0.5 * 100, 1)}%" data-tip="${pct(p.halved)} of ${p.n} patients. Average change ${f2(p.mean)}, median ${f2(p.median)}"></div></div>` +
    `<div class="ti-col-l">${["None", "Up to ⅓", "⅓ to ⅔", "Over ⅔", "All"][i]}</div></div>`).join("");

  // Step 4: stepwise overall + by round
  if ($("ti-r3")) {
    const S = R.sw, pair = (lab, rec, ctrl, strong) =>
      `<div class="ti-row ti-pair${strong ? " strong" : ""}"><div class="ti-lab">${lab}</div><div class="ti-dual">` +
      `<div class="ti-track"><div class="ti-fill" style="width:${rec.halved / 0.6 * 100}%;background:var(--m-sw)" data-tip="Recommended: ${pct(rec.halved)} of ${rec.n}"></div></div>` +
      `<div class="ti-track"><div class="ti-fill" style="width:${ctrl.halved / 0.6 * 100}%;background:var(--muted)" data-tip="Other test: ${pct(ctrl.halved)} of ${ctrl.n}"></div></div></div>` +
      `<div class="ti-val">${pct(rec.halved)}<small>${pct(ctrl.halved)}</small></div></div>`;
    $("ti-r3").innerHTML = pair("All rounds", S.rec, S.ctrl, true) + `<div class="ti-sep"></div>` +
      TI.rounds.map(r => pair(`Round ${r.round}`, r.rec, r.ctrl)).join("") + axis(0.6, 0.2);
  }

  // All numbers
  const nt = $("ti-numbers");
  if (nt) {
    const row = (setup, what, v) => `<tr><td>${setup}</td><td>${what}</td><td class="num">${v.n.toLocaleString("en")}</td><td class="num">${pct(v.halved)}</td><td class="num">${f2(v.mean)} <small>[${f2(v.lo)}, ${f2(v.hi)}]</small></td><td class="num">${f2(v.median)}</td></tr>`;
    let h = "";
    for (const [k, name] of [["reference", "Correct diagnosis"], ["model", "Model's own answer"]]) {
      const d = TI.removal[k];
      h += `<tr class="ti-sub"><td colspan="6">${name} · within-patient: ${d.at.paired.k}/${d.at.paired.n} (p = ${d.at.paired.p}) at once, ${d.sw.paired.k}/${d.sw.paired.n} (p = ${d.sw.paired.p}) stepwise</td></tr>` +
        row("All tests at once", "One recommended test", d.at.rec) + row("All tests at once", "One random other test", d.at.ctrl) +
        row("All tests at once", "All recommended together", d.at.all) + row("Stepwise", "Recommended, just arrived", d.sw.rec) +
        row("Stepwise", "Other test, same round", d.sw.ctrl);
    }
    nt.innerHTML = `<thead><tr><th>Setup</th><th>Removed</th><th class="num">n</th><th class="num">At most half as likely</th><th class="num">Average change [95% CI]</th><th class="num">Median change</th></tr></thead><tbody>${h}</tbody>`;
  }
  if ($("ti-rounds")) $("ti-rounds").innerHTML = `<thead><tr><th>Stepwise round</th><th class="num">Recommended: n</th><th class="num">At most half</th><th class="num">Median</th><th class="num">Other test: n</th><th class="num">At most half</th><th class="num">Median</th></tr></thead><tbody>` +
    TI.rounds.map(r => `<tr><td>Round ${r.round}</td><td class="num">${r.rec.n}</td><td class="num"><b>${pct(r.rec.halved)}</b></td><td class="num">${f2(r.rec.median)}</td><td class="num">${r.ctrl.n}</td><td class="num">${pct(r.ctrl.halved)}</td><td class="num">${f2(r.ctrl.median)}</td></tr>`).join("") + "</tbody>";
  if ($("ti-r2-table")) $("ti-r2-table").innerHTML = `<thead><tr><th>Recommended tests back</th><th class="num">n</th><th class="num">At most half as likely</th><th class="num">Average change</th><th class="num">Median change</th></tr></thead><tbody>` +
    TI.addBack.map(p => `<tr><td>${p.label}</td><td class="num">${p.n}</td><td class="num">${pct(p.halved)}</td><td class="num">${f2(p.mean)}</td><td class="num">${f2(p.median)}</td></tr>`).join("") + "</tbody>";
  if ($("ti-acc-table")) $("ti-acc-table").innerHTML = `<thead><tr><th>Recommended results in the prompt</th><th class="num">n</th><th class="num">Top-1</th><th class="num">Top-3</th></tr></thead><tbody>` +
    TI.accuracy.map(g => `<tr><td>${g.label}</td><td class="num">${g.n}</td><td class="num">${(100 * g.top1 / g.n).toFixed(1)}%</td><td class="num">${(100 * g.top3 / g.n).toFixed(1)}%</td></tr>`).join("") + "</tbody>";

})();

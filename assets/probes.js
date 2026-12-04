// Probe page (probe-results.html): a table per experiment (cells at the chosen block), the chosen probe's accuracy at every
// block 15-31, a detail panel for the chosen block, and the first-design table.
// Data: assets/probe-layers.js (PROBE_LAYERS, all blocks) and assets/probe-data.js (PROBE_SPLIT, first design). Aggregates only.
(function () {
  const RUN_NAME = { all_tests: "All-tests", thinking: "All-tests + thinking", stepwise: "Stepwise (results only)" };
  const TARGET_NAME = { ref_cancer: "Cancer", ref_infection: "Infection", success: "Answer correct" };
  const POS_NAME = { input_mean: "Input average", last_input: "Last input token" };
  const SET_NAME = { baseline: "All-tests", thinking: "All-tests + thinking", stepwise_all: "Stepwise · all rounds", stepwise_final: "Stepwise · final rounds" };
  const REF_RUNS = { all_tests: "All-tests", stepwise: "Stepwise (results only)" };
  const CAT_NAME = {
    cause: { CAN: "Cancer / mass", INF: "Infection", TRA: "Trauma / fracture", VAS: "Vascular", INFL: "Inflammatory", MET: "Metabolic / toxic",
             STR: "Structural / organ failure", FUN: "Functional / psychiatric", OTH: "Other" },
    system: { CV: "Cardiovascular", NEU: "Neurological", RES: "Respiratory", GI: "Gastrointestinal", REN: "Renal / urinary", MSK: "Musculoskeletal",
              OBG: "Obstetric / gynaecological", PSY: "Psychiatric", SKN: "Skin / soft tissue", HEM: "Haematology", END: "Endocrine / metabolic", SYS: "Systemic", OTH: "Other" },
  };
  const CAT_ORDER = { cause: ["INF", "VAS", "STR", "TRA", "MET", "FUN", "CAN", "INFL", "OTH"], system: ["GI", "NEU", "CV", "MSK", "REN", "RES", "SKN", "END", "HEM", "OBG", "PSY", "SYS", "OTH"] };
  const f3 = v => (v === null || v === undefined || Number.isNaN(v)) ? "–" : v.toFixed(3).replace(/^0\./, ".").replace(/^-0\./, "−.");
  const pct = v => (v === null || v === undefined) ? "–" : (v * 100).toFixed(1) + "%";
  const pts = v => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

  function seg(options, value) {
    return `<div class="seg-ctl" role="radiogroup">` + options.map(o =>
      `<button type="button" role="radio" data-v="${o.v}" aria-checked="${o.v === value}">${esc(o.label)}</button>`).join("") + `</div>`;
  }

  const LAYER_DATA = typeof PROBE_LAYERS !== "undefined" ? PROBE_LAYERS : [];
  const RUN_COLS = { A: { all_tests: "All-tests", stepwise: "Stepwise (results only)" }, B: SET_NAME };
  const POS_COLOR = { input_mean: "var(--accent)", last_input: "var(--s-9b)" };

  function recOf(key) {
    const [exp, run, axis, cat] = key.split("|");
    return LAYER_DATA.find(r => r.exp === exp && r.run === run && r.axis === axis && r.category === cat) || null;
  }
  const catName = (r) => r.exp === "A" && r.src === "target" ? "Cancer (incl. masses, treatment-related)" : CAT_NAME[r.axis][r.category];

  function describe(r) {
    const name = catName(r).toLowerCase(), n = r.n_per_repeat, half = n / 2;
    if (r.exp === "A") {
      const lab = r.src === "target" ? "the hand-checked cancer label (cancer, mass or treatment-related)" : `the hand-labelled ${r.axis === "cause" ? "cause" : "organ system"} of the patient's reference diagnosis`;
      return { label: `True diagnosis: ${name} · ${RUN_COLS.A[r.run]}`,
               meta: `${n} patients per repeat: all ${half} whose true diagnosis is ${esc(name)} (label: ${lab}), and ${half} others drawn at random.`,
               unit: "Counts summed over the 5 repeats (each patient appears once per repeat)." };
    }
    return { label: `Model's diagnosis: ${name} · ${SET_NAME[r.run]}`,
             meta: `${n} answers per repeat: all ${half} where the model's first diagnosis is ${esc(name)} (from ${r.positives} patients), and ${half} others drawn at random.` +
                   (r.run.startsWith("stepwise") ? " Each round is one answer; all rounds of a patient stay in the same fold." : ""),
             unit: "Counts summed over the 5 repeats." };
  }

  // ---------- Main view ----------
  const root = document.getElementById("probe-view");
  if (root && LAYER_DATA.length) {
    const st = { kind: "A", axis: "cause", pick: "A|all_tests|cause|CAN", layer: 15, pos: "input_mean", zoom: true };
    const ctl = root.querySelector(".pr-ctls"), tableBox = root.querySelector(".pr-tablebox"),
          chartBox = root.querySelector(".pr-layers"), detail = root.querySelector(".pr-out");
    const li = (r) => r.layers.indexOf(st.layer);

    function heatTd(key, r) {
      if (!r) return `<td class="pr-heat-none" data-tip="Fewer than 40 patients in this setup, so no probe was trained">–</td>`;
      const i = li(r), d = r[st.pos], a = d.accuracy[i], g = a - r.keywords.accuracy, level = Math.max(0, Math.min(1, (a - 0.5) / 0.45));
      return `<td class="pr-heat pr-pick${key === st.pick ? " on" : ""}" style="--lvl:${level.toFixed(2)}" data-key="${key}" tabindex="0" role="button" aria-pressed="${key === st.pick}"` +
        ` data-tip="${esc(`Block ${st.layer} · accuracy ${pct(a)} · keywords ${pct(r.keywords.accuracy)} · random labels ${pct(d.control[i])} · click for the layer curve`)}">` +
        `<b>${pct(a)}</b><small class="${g < 0 ? "neg" : ""}">${pts(g)} vs words</small></td>`;
    }

    function renderControls() {
      ctl.innerHTML = `<div class="controls"><div class="opt"><span>Probe predicts</span><div data-ctl="kind">` +
        seg([{ v: "A", label: "A · True diagnosis" }, { v: "B", label: "B · Model's own diagnosis" }], st.kind) + `</div></div>` +
        `<div class="opt"><span>Grouped by</span><div data-ctl="axis">` +
        seg([{ v: "cause", label: "Cause" }, { v: "system", label: "Organ system" }], st.axis) + `</div></div></div>`;
    }

    function renderTable() {
      const runs = Object.keys(RUN_COLS[st.kind]), axis = st.axis;
      const cats = CAT_ORDER[axis].filter(c => LAYER_DATA.some(r => r.exp === st.kind && r.axis === axis && r.category === c));
      tableBox.innerHTML = `<p class="pr-tnote pr-tstate">Cells show <b>block ${st.layer}</b>, ${POS_NAME[st.pos].toLowerCase()}. Click a cell to see that probe at every block; click a point on the curve to change the block.</p>` +
        `<table class="data pr-table pr-heatmap"><thead><tr><th>${axis === "cause" ? "Cause" : "Organ system"}</th>${runs.map(s => `<th class="num">${RUN_COLS[st.kind][s]}</th>`).join("")}</tr></thead><tbody>` +
        cats.map(c => { const any = LAYER_DATA.find(r => r.exp === st.kind && r.axis === axis && r.category === c);
          return `<tr><td>${catName(any)}</td>${runs.map(s => { const key = `${st.kind}|${s}|${axis}|${c}`; return heatTd(key, recOf(key)); }).join("")}</tr>`; }).join("") +
        `</tbody></table><p class="pr-tnote">` + (st.kind === "A"
          ? `Every reference diagnosis was labelled by hand with one cause and one organ system, the same codes used for the model's answers. A category needs at least 40 patients. The strict cause label gives only 37 cancer patients, so the cancer row uses the earlier hand-checked label that also counts masses and treatment-related cases (57). The thinking setup is not shown: its patient text is identical to All-tests, and the probe reads before anything is generated.`
          : `Every answer of the model got one cause and one organ-system label, so any category can be probed. A dash means fewer than 40 patients had that category in that setup, too few to train on.`) + `</p>`;
    }

    function renderChart() {
      const r = recOf(st.pick);
      if (!r) { chartBox.innerHTML = ""; return; }
      const d = describe(r), Ls = r.layers;
      const W = 1100, H = 440, l = 58, rt = 130, t = 18, b = 44;
      const curves = [];
      for (const p of ["input_mean", "last_input"]) curves.push(...r[p].accuracy.map((v, i) => v + r[p].accuracy_sd[i] * (p === "input_mean" ? 1 : 0)), ...r[p].accuracy.map((v, i) => v - r[p].accuracy_sd[i] * (p === "input_mean" ? 1 : 0)));
      const all = st.zoom ? [...curves, r.keywords.accuracy] : [...curves, ...r.input_mean.control, ...r.last_input.control, r.keywords.accuracy, r.length.accuracy, 0.5];
      const span0 = Math.max(...all) - Math.min(...all), step = st.zoom ? (span0 < 0.12 ? 0.01 : 0.02) : 0.05;
      const lo = Math.max(0, Math.floor((Math.min(...all) - step * 0.6) / step) * step), hi = Math.min(1, Math.ceil((Math.max(...all) + step * 0.6) / step) * step);
      const x = L => l + (L - Ls[0]) / (Ls[Ls.length - 1] - Ls[0]) * (W - l - rt), y = v => t + (hi - v) / (hi - lo) * (H - t - b);
      const inR = v => v >= lo - 1e-9 && v <= hi + 1e-9;
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Probe accuracy at every block"><defs><clipPath id="pr-clip"><rect x="${l}" y="${t}" width="${W - l - rt}" height="${H - t - b}"/></clipPath></defs>`;
      for (let k = 0, v = lo; v <= hi + 1e-9; k++, v = lo + k * step) s += `<line x1="${l}" x2="${W - rt}" y1="${y(v)}" y2="${y(v)}" class="pr-grid"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" class="pr-axis">${Math.round(v * 100)}%</text>`;
      for (const L of Ls) s += `<line x1="${x(L)}" x2="${x(L)}" y1="${t}" y2="${H - b}" class="pr-grid pr-vgrid"/><text x="${x(L)}" y="${H - b + 18}" text-anchor="middle" class="pr-axis">${L}</text>`;
      s += `<text x="${(l + W - rt) / 2}" y="${H - 4}" text-anchor="middle" class="pr-axis">Block (layer) · the model has 32 blocks, 0–31</text>`;
      const labs = [[0.5, "pr-ref", "Majority 50%"], [r.keywords.accuracy, "pr-kw", `Keywords ${pct(r.keywords.accuracy)}`], [r.length.accuracy, "pr-len", `Length ${pct(r.length.accuracy)}`]].filter(q => inR(q[0])).sort((a, b2) => b2[0] - a[0]);
      let lastY = -99;
      for (const [v, cls, lab] of labs) { let yy = Math.max(y(v), lastY + 14); s += `<line x1="${l}" x2="${W - rt}" y1="${y(v)}" y2="${y(v)}" class="${cls}"/><text x="${W - rt + 8}" y="${yy + 4}" class="pr-hlab">${lab}</text>`; lastY = yy; }
      s += `<g clip-path="url(#pr-clip)">`;
      for (const p of ["last_input", "input_mean"]) {
        const dd = r[p], col = POS_COLOR[p];
        s += `<polyline points="${Ls.map((L, i) => `${x(L)},${y(dd.control[i])}`).join(" ")}" class="pr-ctrl" style="stroke:${col}"/>`;
        if (p === "input_mean") s += `<path d="M${Ls.map((L, i) => `${x(L)},${y(dd.accuracy[i] + dd.accuracy_sd[i])}`).join(" L")} L${Ls.map((L, i) => `${x(L)},${y(dd.accuracy[i] - dd.accuracy_sd[i])}`).reverse().join(" L")} Z" class="pr-band"/>`;
        s += `<polyline points="${Ls.map((L, i) => `${x(L)},${y(dd.accuracy[i])}`).join(" ")}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      }
      s += `</g>`;
      for (const p of ["last_input", "input_mean"]) {
        const dd = r[p];
        Ls.forEach((L, i) => {
          const on = L === st.layer && p === st.pos;
          s += `<circle cx="${x(L)}" cy="${y(dd.accuracy[i])}" r="${on ? 8 : 5.5}" class="pr-node${on ? " on" : ""}" style="fill:${col(p, on)};stroke:${POS_COLOR[p]}" data-layer="${L}" data-pos="${p}" tabindex="0" role="button"` +
               ` data-tip="${esc(`${POS_NAME[p]} · block ${L}: ${pct(dd.accuracy[i])} ± ${(dd.accuracy_sd[i] * 100).toFixed(1)} · AUROC ${f3(dd.auroc[i])} · random labels ${pct(dd.control[i])}`)}"/>`;
        });
      }
      s += `</svg>`;
      const best = p => { const a = r[p].accuracy; const i = a.indexOf(Math.max(...a)); return `${pct(a[i])} at block ${Ls[i]}`; };
      const ctrls = [...r.input_mean.control, ...r.last_input.control];
      const hidden = [[0.5, "majority 50%"], [r.length.accuracy, `length baseline ${pct(r.length.accuracy)}`]].filter(q => !inR(q[0])).map(q => q[1]);
      if (ctrls.some(v => !inR(v))) hidden.push(`random-label controls ${pct(Math.min(...ctrls))}–${pct(Math.max(...ctrls))}`);
      chartBox.innerHTML = `<div class="pr-chead"><h4 class="pr-dhead">${d.label}</h4><div data-ctl="zoom">` +
        seg([{ v: "1", label: "Zoom to the curves" }, { v: "0", label: "Full scale (with chance)" }], st.zoom ? "1" : "0") + `</div></div>` +
        `<div class="pr-legend"><span><i style="background:${POS_COLOR.input_mean}"></i>Input average (± sd over repeats shaded)</span><span><i style="background:${POS_COLOR.last_input}"></i>Last input token</span><span><i class="dash"></i>Random-label controls (thin)</span><span><i class="kw"></i>Keyword baseline</span></div>` +
        `<div class="pr-chart pr-lchart">${s}</div>` +
        (hidden.length ? `<p class="pr-tnote">Below the zoomed range, not drawn: ${hidden.join(", ")}.</p>` : "") +
        `<p class="pr-tnote">Highest accuracy: input average ${best("input_mean")}, last token ${best("last_input")}. Input average at block 15 → 31: ${pct(r.input_mean.accuracy[0])} → ${pct(r.input_mean.accuracy[Ls.length - 1])}; last token: ${pct(r.last_input.accuracy[0])} → ${pct(r.last_input.accuracy[Ls.length - 1])}. Picking the best block after looking flatters it slightly; block 15 was fixed in advance. Keyword and length baselines do not use activations, so they are the same at every block.</p>`;
    }
    const col = (p, on) => on ? POS_COLOR[p] : "var(--surface)";

    function renderDetail() {
      const r = recOf(st.pick);
      if (!r) { detail.innerHTML = ""; return; }
      const d = describe(r), i = li(r), p = r[st.pos], a = p.accuracy[i], gain = a - r.keywords.accuracy;
      const [tp, fp, fn, tn] = p.confusion[i];
      const row = (name, acc, sd, prec, rec, auc, cls) => `<tr class="${cls || ""}"><td>${name}</td><td class="num">${pct(acc)}${sd != null ? ` <small>± ${(sd * 100).toFixed(1)}</small>` : ""}</td><td class="num">${prec == null ? "–" : pct(prec)}</td><td class="num">${rec == null ? "–" : pct(rec)}</td><td class="num">${auc == null ? "–" : f3(auc)}</td></tr>`;
      detail.innerHTML = `<h4 class="pr-dhead">Block ${st.layer} · ${POS_NAME[st.pos]}</h4>` +
        `<p class="pr-meta">${d.meta} 5 repeats × 5 folds; every case is scored by a probe that never saw it. Threshold 0.5.</p>` +
        `<div class="pr-grid2"><div><table class="pr-conf" aria-label="Confusion counts"><tr><th></th><th>Probe says yes</th><th>Probe says no</th></tr>` +
        `<tr><th>Truly yes</th><td class="ok" data-tip="True positives">${tp}</td><td class="bad" data-tip="False negatives (missed)">${fn}</td></tr>` +
        `<tr><th>Truly no</th><td class="bad" data-tip="False positives (false alarms)">${fp}</td><td class="ok" data-tip="True negatives">${tn}</td></tr></table><p class="pr-unit">${d.unit}</p></div>` +
        `<div><table class="data pr-table pr-mtable"><thead><tr><th></th><th class="num">Accuracy</th><th class="num">Precision</th><th class="num">Recall</th><th class="num">AUROC</th></tr></thead><tbody>` +
        row(`<b>Probe</b> (block ${st.layer}, ${POS_NAME[st.pos].toLowerCase()})`, a, p.accuracy_sd[i], p.precision[i], p.recall[i], p.auroc[i], "pr-best") +
        row("Keyword baseline", r.keywords.accuracy, r.keywords.accuracy_sd, r.keywords.precision, r.keywords.recall, r.keywords.auroc) +
        row("Length baseline", r.length.accuracy, r.length.accuracy_sd, r.length.precision, r.length.recall, r.length.auroc) +
        row("Random-label control", p.control[i], null, null, null, p.control_auroc[i]) +
        row("Majority baseline", 0.5, null, null, null, 0.5) +
        `</tbody></table><p class="pr-unit">F1 ${f3(p.f1[i])}. Mean over the 5 repeats (± sd). The majority baseline is 50% because both classes are equal in size.</p></div></div>` +
        `<p class="pr-read">At this block the probe is <b>${Math.abs(gain * 100).toFixed(1)} points ${gain >= 0 ? "above" : "below"}</b> the keyword baseline and <b>${((a - p.control[i]) * 100).toFixed(1)} points</b> above the random-label control. ` +
        (gain >= 0.05 ? "The activations carry something the input words alone do not give a simple classifier." : "Most of what the probe reads is also in the input words.") + `</p>`;
    }

    function render() { renderControls(); renderTable(); renderChart(); renderDetail(); }

    ctl.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      st[b.closest("[data-ctl]").dataset.ctl] = b.dataset.v;
      const [k, run, ax] = st.pick.split("|");
      if (k !== st.kind || ax !== st.axis) {
        const first = LAYER_DATA.find(r => r.exp === st.kind && r.axis === st.axis && r.run === Object.keys(RUN_COLS[st.kind])[0] &&
                                           r.category === CAT_ORDER[st.axis].find(c => LAYER_DATA.some(q => q.exp === st.kind && q.axis === st.axis && q.category === c && q.run === Object.keys(RUN_COLS[st.kind])[0])));
        st.pick = `${first.exp}|${first.run}|${first.axis}|${first.category}`;
      }
      render();
    });
    const choose = e => {
      const td = e.target.closest("td.pr-pick");
      if (!td) return;
      st.pick = td.dataset.key;
      render();
      chartBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    tableBox.addEventListener("click", choose);
    tableBox.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(e); } });
    const node = e => {
      const c = e.target.closest("circle.pr-node");
      if (!c) return;
      st.layer = +c.dataset.layer; st.pos = c.dataset.pos;
      renderTable(); renderChart(); renderDetail();
    };
    chartBox.addEventListener("click", e => {
      const z = e.target.closest("[data-ctl=zoom] button");
      if (z) { st.zoom = z.dataset.v === "1"; renderChart(); return; }
      node(e);
    });
    chartBox.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); node(e); } });
    render();
  }

  // ---------- First design: full data, one 70/30 split (input average) ----------
  const splitEl = document.getElementById("probe-table-split");
  if (splitEl) {
    const order = ["success", "ref_cancer", "ref_infection"];
    const rows = PROBE_SPLIT.filter(r => r.position === "input_mean").sort((a, b) => order.indexOf(a.target) - order.indexOf(b.target));
    splitEl.innerHTML = `<table class="data pr-table"><thead><tr><th>Target</th><th>Setup</th><th class="num">Accuracy</th><th class="num">Majority guess</th><th class="num">Recall</th><th class="num">Confusion (TP / FP / FN / TN)</th><th class="num">AUROC [95% CI]</th><th class="num">Keyword AUROC</th><th class="num">Random-label AUROC</th></tr></thead><tbody>` +
      rows.map(r => { const t = r.test, c = t.confusion_05; return `<tr><td>${TARGET_NAME[r.target]}</td><td>${RUN_NAME[r.run]}</td>` +
        `<td class="num"><b>${pct(t.accuracy_05)}</b></td><td class="num">${pct(t.majority_accuracy)}</td><td class="num">${pct(t.recall_05)}</td><td class="num">${c.join(" / ")}</td>` +
        `<td class="num">${f3(t.auroc)} <small>[${f3(t.auroc_low)}, ${f3(t.auroc_high)}]</small></td><td class="num">${f3(r.keywords.auroc)}</td><td class="num">${f3(r.control_auroc)}</td></tr>`; }).join("") + `</tbody></table>`;
  }
})();

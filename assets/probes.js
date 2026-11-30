// Probe page (probe-results.html): one table per experiment, a detail panel for the chosen cell, and the first-design table.
// Data: assets/probe-data.js (PROBE_SPLIT, PROBE_BALANCED) and assets/probe-coarse.js (PROBE_COARSE). Aggregates only.
// Shown: the balanced 5 repeats × 5 folds design with the input-average token. Last-token and thinking-run reference
// results stay in the data files but are not shown (input average wins 53 of 54 comparisons; thinking = All-tests for reference).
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
  const coarse = typeof PROBE_COARSE !== "undefined" ? PROBE_COARSE : [];

  function seg(options, value) {
    return `<div class="seg-ctl" role="radiogroup">` + options.map(o =>
      `<button type="button" role="radio" data-v="${o.v}" aria-checked="${o.v === value}">${esc(o.label)}</button>`).join("") + `</div>`;
  }

  // One cell record: { label, meta, unit, probe, control, keywords, length, clean? }
  function refCell(run, target) {
    const d = PROBE_BALANCED.find(r => r.run === run && r.target === target && r.position === "input_mean");
    const n = d.probe.n[0], pos = d.probe.positives[0];
    let clean = "";
    if (d.clean) {
      const cp = d.clean.positives.reduce((a, b) => a + b, 0) / d.clean.positives.length;
      const cn = d.clean.n.reduce((a, b) => a + b, 0) / d.clean.n.length;
      clean = `Clean subset (no giveaway word; about ${Math.round(cn)} patients and ${Math.round(cp)} positives per repeat): AUROC ${f3(d.clean.auroc)}, recall ${pct(d.clean.recall)}${cp < 8 ? ", too few positives to interpret" : ""}.`;
    }
    return { label: `True diagnosis is ${TARGET_NAME[target].toLowerCase()} · ${REF_RUNS[run]}`,
             meta: `${n} patients per repeat: all ${pos} whose true diagnosis is ${TARGET_NAME[target].toLowerCase()}, and ${n - pos} others drawn at random.`,
             unit: "Counts summed over the 5 repeats (each patient appears once per repeat).",
             probe: d.probe, control: d.control, keywords: d.keywords, length: d.length, clean };
  }

  function modelCell(set, axis, cat) {
    const d = coarse.find(r => r.set === set && r.axis === axis && r.category === cat);
    if (!d) return null;
    const half = d.n_per_repeat / 2;
    return { label: `Model's diagnosis is ${CAT_NAME[axis][cat].toLowerCase()} · ${SET_NAME[set]}`,
             meta: `${d.n_per_repeat} answers per repeat: all ${half} where the model's first diagnosis is ${esc(CAT_NAME[axis][cat].toLowerCase())} (from ${d.positive_patients} patients), and ${half} others drawn at random.` +
                   (set.startsWith("stepwise") ? " Each round is one answer; all rounds of a patient stay in the same fold." : ""),
             unit: "Counts summed over the 5 repeats.",
             probe: d.input_mean, control: d.input_mean.control, keywords: d.keywords, length: d.length, clean: "" };
  }

  // ---------- Main view ----------
  const root = document.getElementById("probe-view");
  if (root) {
    const st = { kind: "reference", axis: "cause", pick: "ref|all_tests|ref_cancer" };
    const ctl = root.querySelector(".pr-ctls"), tableBox = root.querySelector(".pr-tablebox"), detail = root.querySelector(".pr-out");

    function heatTd(key, c, extraTip) {
      if (!c) return `<td class="pr-heat-none" data-tip="${esc(extraTip || "Fewer than 40 patients in this setup, so no probe was trained")}">–</td>`;
      const a = c.probe.accuracy, g = a - c.keywords.accuracy, level = Math.max(0, Math.min(1, (a - 0.5) / 0.45));
      return `<td class="pr-heat pr-pick${key === st.pick ? " on" : ""}" style="--lvl:${level.toFixed(2)}" data-key="${key}" tabindex="0" role="button" aria-pressed="${key === st.pick}"` +
        ` data-tip="${esc(`Accuracy ${pct(a)} · keywords ${pct(c.keywords.accuracy)} · random labels ${pct(c.control.accuracy)} · click for details`)}">` +
        `<b>${pct(a)}</b><small class="${g < 0 ? "neg" : ""}">${pts(g)} vs words</small></td>`;
    }

    function cellOf(key) {
      const [k, a, b, c] = key.split("|");
      return k === "ref" ? refCell(a, b) : modelCell(a, b, c);
    }

    function render() {
      let html = `<div class="controls"><div class="opt"><span>Probe predicts</span><div data-ctl="kind">` +
        seg([{ v: "reference", label: "A · True diagnosis" }, { v: "model", label: "B · Model's own diagnosis" }], st.kind) + `</div></div>`;
      if (st.kind === "model") html += `<div class="opt"><span>Grouped by</span><div data-ctl="axis">` +
        seg([{ v: "cause", label: "Cause" }, { v: "system", label: "Organ system" }], st.axis) + `</div></div>`;
      ctl.innerHTML = html + `</div>`;

      let t;
      if (st.kind === "reference") {
        const runs = Object.keys(REF_RUNS);
        t = `<table class="data pr-table pr-heatmap pr-heat-ref"><thead><tr><th>True diagnosis</th>${runs.map(r => `<th class="num">${REF_RUNS[r]}</th>`).join("")}</tr></thead><tbody>` +
          ["ref_cancer", "ref_infection"].map(tg => `<tr><td>${TARGET_NAME[tg]}</td>${runs.map(r => heatTd(`ref|${r}|${tg}`, refCell(r, tg))).join("")}</tr>`).join("") +
          `</tbody></table><p class="pr-tnote">Only cancer and infection have hand-checked labels for the true diagnosis, so these are the only two rows. All-tests + thinking gives the same numbers as All-tests here: the patient text is identical, and the probe reads before anything is generated.</p>`;
      } else {
        const sets = Object.keys(SET_NAME), axis = st.axis;
        const cats = CAT_ORDER[axis].filter(c => coarse.some(r => r.axis === axis && r.category === c));
        t = `<table class="data pr-table pr-heatmap"><thead><tr><th>${axis === "cause" ? "Cause" : "Organ system"}</th>${sets.map(s => `<th class="num">${SET_NAME[s]}</th>`).join("")}</tr></thead><tbody>` +
          cats.map(c => `<tr><td>${CAT_NAME[axis][c]}</td>${sets.map(s => heatTd(`model|${s}|${axis}|${c}`, modelCell(s, axis, c))).join("")}</tr>`).join("") +
          `</tbody></table><p class="pr-tnote">Every answer of the model got one cause and one organ-system label, so any category can be probed. A dash means fewer than 40 patients had that category in that setup, too few to train on.</p>`;
      }
      tableBox.innerHTML = t;
      drawDetail();
    }

    function drawDetail() {
      const c = cellOf(st.pick);
      if (!c) { detail.innerHTML = ""; return; }
      const p = c.probe, gain = p.accuracy - c.keywords.accuracy;
      const [tp, fp, fn, tn] = p.confusion;
      const tile = (label, value, note, tip) => `<div class="tile pr-tile" data-tip="${esc(tip)}"><div class="v">${value}</div><div class="l">${label}</div><div class="pr-note">${note}</div></div>`;
      const W = 560, rowH = 32, left = 170, right = 60, top = 8;
      const rows = [{ label: "Probe (activations)", v: p.accuracy, sd: p.accuracy_sd, main: true },
                    { label: "Keyword baseline", v: c.keywords.accuracy, sd: c.keywords.accuracy_sd },
                    { label: "Length baseline", v: c.length.accuracy, sd: c.length.accuracy_sd },
                    { label: "Random-label control", v: c.control.accuracy, sd: c.control.accuracy_sd }];
      const h = top + rows.length * rowH + 22, x = v => left + v * (W - left - right);
      let s = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Accuracy of the probe and its checks">`;
      for (const v of [0, .25, .5, .75, 1]) s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${h - 18}" class="pr-grid"/><text x="${x(v)}" y="${h - 4}" text-anchor="middle" class="pr-axis">${v * 100}%</text>`;
      rows.forEach((r, i) => {
        const y = top + i * rowH + 6;
        s += `<text x="${left - 10}" y="${y + 14}" text-anchor="end" class="pr-lab${r.main ? " main" : ""}">${r.label}</text>` +
             `<rect x="${left}" y="${y}" width="${Math.max(2, x(r.v) - left)}" height="20" rx="4" class="${r.main ? "pr-bar-main" : "pr-bar"}" data-tip="${esc(`${r.label}: ${pct(r.v)}${r.sd != null ? " ± " + (r.sd * 100).toFixed(1) : ""}`)}"/>` +
             `<text x="${x(r.v) + 6}" y="${y + 14}" class="pr-val">${pct(r.v)}</text>`;
      });
      s += `<line x1="${x(.5)}" x2="${x(.5)}" y1="${top}" y2="${h - 18}" class="pr-ref"/><text x="${x(.5) + 4}" y="${top + 8}" class="pr-reflab">chance</text></svg>`;

      detail.innerHTML = `<h4 class="pr-dhead">${c.label}</h4><p class="pr-meta">${c.meta} 5 repeats × 5 folds; every case is scored by a probe that never saw it. Threshold 0.5, so guessing scores 50%.</p>` +
        `<div class="pr-tiles">` +
        tile("Accuracy", pct(p.accuracy), `chance 50% · ±${(p.accuracy_sd * 100).toFixed(1)} over repeats`, "Share of cases the probe labels correctly. With balanced classes, guessing gives 50%.") +
        tile("Precision", pct(p.precision), "of its 'yes' calls, correct", "When the probe says yes, how often it is right.") +
        tile("Recall", pct(p.recall), "of true cases, found", "Of the cases that truly are positive, how many the probe finds.") +
        tile("AUROC", f3(p.auroc), "ranking quality · 0.5 = chance", "Chance that a random positive case scores higher than a random negative one.") + `</div>` +
        `<div class="pr-grid2"><div><table class="pr-conf" aria-label="Confusion counts"><tr><th></th><th>Probe says yes</th><th>Probe says no</th></tr>` +
        `<tr><th>Truly yes</th><td class="ok" data-tip="True positives">${tp}</td><td class="bad" data-tip="False negatives (missed)">${fn}</td></tr>` +
        `<tr><th>Truly no</th><td class="bad" data-tip="False positives (false alarms)">${fp}</td><td class="ok" data-tip="True negatives">${tn}</td></tr></table><p class="pr-unit">${c.unit}</p></div>` +
        `<div class="pr-chart"><h4>Accuracy: probe vs its checks <span class="pr-gain${gain < 0 ? " neg" : ""}">${pts(gain)} pts over keywords</span></h4>${s}</div></div>` +
        `<p class="pr-read">The probe is <b>${Math.abs(gain * 100).toFixed(1)} points ${gain >= 0 ? "above" : "below"}</b> the keyword baseline and <b>${((p.accuracy - c.control.accuracy) * 100).toFixed(1)} points</b> above the random-label control. ` +
        (gain >= 0.05 ? "The activations carry something the input words alone do not give a simple classifier." : "Most of what the probe reads is also in the input words.") +
        (c.clean ? ` <span class="pr-clean">${c.clean}</span>` : "") + `</p>`;
    }

    ctl.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      st[b.closest("[data-ctl]").dataset.ctl] = b.dataset.v;
      if (st.kind === "reference" && !st.pick.startsWith("ref")) st.pick = "ref|all_tests|ref_cancer";
      if (st.kind === "model" && !st.pick.startsWith(`model|`) || (st.kind === "model" && st.pick.split("|")[2] !== st.axis))
        st.pick = st.axis === "cause" ? "model|baseline|cause|CAN" : "model|baseline|system|GI";
      render();
    });
    const choose = e => {
      const td = e.target.closest("td.pr-pick");
      if (!td) return;
      st.pick = td.dataset.key;
      render();
      detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    tableBox.addEventListener("click", choose);
    tableBox.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(e); } });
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

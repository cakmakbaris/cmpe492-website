// Probe pages: the explorer on probe-results.html and the tables on probe-summary.html.
// Data: assets/probe-data.js (PROBE_SPLIT, PROBE_BALANCED) and assets/probe-coarse.js (PROBE_COARSE). Aggregates only.
(function () {
  const RUN_NAME = { all_tests: "All-tests", thinking: "All-tests + thinking", stepwise: "Stepwise (results only)" };
  const TARGET_NAME = { ref_cancer: "Cancer", ref_infection: "Infection", success: "Answer correct" };
  const POS_NAME = { input_mean: "Input average", last_input: "Last input token" };
  const SET_NAME = { baseline: "All-tests", thinking: "All-tests + thinking", stepwise_all: "Stepwise · all calls", stepwise_final: "Stepwise · final calls" };
  const CAT_NAME = {
    cause: { CAN: "Cancer / mass", INF: "Infection", TRA: "Trauma / fracture", VAS: "Vascular", INFL: "Inflammatory", MET: "Metabolic / toxic",
             STR: "Structural / organ failure", FUN: "Functional / psychiatric", OTH: "Other" },
    system: { CV: "Cardiovascular", NEU: "Neurological", RES: "Respiratory", GI: "Gastrointestinal", REN: "Renal / urinary", MSK: "Musculoskeletal",
              OBG: "Obstetric / gynaecological", PSY: "Psychiatric", SKN: "Skin / soft tissue", HEM: "Haematology", END: "Endocrine / metabolic", SYS: "Systemic", OTH: "Other" },
  };
  const CAT_ORDER = { cause: ["INF", "VAS", "STR", "TRA", "MET", "FUN", "CAN", "INFL", "OTH"], system: ["GI", "NEU", "CV", "MSK", "REN", "RES", "SKN", "END", "HEM", "OBG", "PSY", "SYS", "OTH"] };
  const f3 = v => (v === null || v === undefined || Number.isNaN(v)) ? "–" : v.toFixed(3).replace(/^0\./, ".").replace(/^-0\./, "−.");
  const pct = v => (v === null || v === undefined) ? "–" : (v * 100).toFixed(1) + "%";
  const sd = v => (v === null || v === undefined) ? "" : ` ± ${(v * 100).toFixed(1)}`;
  const pts = v => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const coarse = typeof PROBE_COARSE !== "undefined" ? PROBE_COARSE : [];

  function seg(options, value) {
    return `<div class="seg-ctl" role="radiogroup">` + options.map(o =>
      `<button type="button" role="radio" data-v="${o.v}" aria-checked="${o.v === value}"${o.off ? ` disabled data-tip="${esc(o.tip || "Not measured for this setup")}"` : ""}>${esc(o.label)}</button>`).join("") + `</div>`;
  }

  // ---------- Explorer ----------
  const root = document.getElementById("probe-explorer");
  if (root) {
    const st = { kind: "reference", target: "ref_cancer", design: "balanced", run: "all_tests", axis: "cause", category: "CAN", set: "baseline",
                 position: "input_mean", threshold: "05" };
    const ctlBox = root.querySelector(".pr-ctls");

    function available(set, axis) { return coarse.filter(r => r.set === set && r.axis === axis).map(r => r.category); }

    function fix() {
      if (st.kind === "correct") st.design = "split";
      if (st.kind === "model") {
        const cats = available(st.set, st.axis);
        if (!cats.includes(st.category)) st.category = CAT_ORDER[st.axis].find(c => cats.includes(c));
      }
      if (st.design !== "split") st.threshold = "05";
    }

    function controls() {
      fix();
      const row = (label, name, opts, value) => `<div class="opt"><span>${label}</span><div data-ctl="${name}">${seg(opts, value)}</div></div>`;
      let html = `<div class="controls">` + row("What is predicted", "kind", [
        { v: "reference", label: "Reference diagnosis" }, { v: "model", label: "Model's diagnosis" }, { v: "correct", label: "Answer correct" }], st.kind) + `</div>`;
      html += `<div class="controls">`;
      if (st.kind === "reference") {
        html += row("Target", "target", [{ v: "ref_cancer", label: "Cancer" }, { v: "ref_infection", label: "Infection" }], st.target);
        html += row("Design", "design", [{ v: "balanced", label: "Balanced · 5×5 CV" }, { v: "split", label: "Full data · 70/30" }], st.design);
        html += row("Setup", "run", Object.keys(RUN_NAME).map(v => ({ v, label: RUN_NAME[v] })), st.run);
      } else if (st.kind === "model") {
        html += row("Axis", "axis", [{ v: "cause", label: "Cause" }, { v: "system", label: "Organ system" }], st.axis);
        html += row("Setup", "set", Object.keys(SET_NAME).map(v => ({ v, label: SET_NAME[v] })), st.set);
        html += `</div><div class="controls">`;
        const cats = available(st.set, st.axis);
        html += row("Category", "category", CAT_ORDER[st.axis].filter(c => coarse.some(r => r.axis === st.axis && r.category === c)).map(c => ({
          v: c, label: CAT_NAME[st.axis][c], off: !cats.includes(c), tip: "Fewer than 40 patients in this setup, so no probe was trained" })), st.category);
      } else {
        html += row("Setup", "run", Object.keys(RUN_NAME).map(v => ({ v, label: RUN_NAME[v] })), st.run);
      }
      html += `</div><div class="controls">` + row("Token", "position", Object.keys(POS_NAME).map(v => ({ v, label: POS_NAME[v] })), st.position);
      if (st.design === "split" && st.kind !== "model")
        html += row("Threshold", "threshold", [{ v: "05", label: "0.5" }, { v: "train", label: "Chosen on train" }], st.threshold);
      ctlBox.innerHTML = html + `</div>`;
    }

    ctlBox.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const name = b.closest("[data-ctl]").dataset.ctl;
      st[name] = b.dataset.v;
      controls(); draw();
    });

    function tile(label, value, note, tip) {
      return `<div class="tile pr-tile"${tip ? ` data-tip="${esc(tip)}"` : ""}><div class="v">${value}</div><div class="l">${label}</div>${note ? `<div class="pr-note">${note}</div>` : ""}</div>`;
    }

    function matrix(c, unit) {
      const [tp, fp, fn, tn] = c;
      return `<table class="pr-conf" aria-label="Confusion counts">
        <tr><th></th><th>Probe says yes</th><th>Probe says no</th></tr>
        <tr><th>Truly yes</th><td class="ok" data-tip="True positives">${tp}</td><td class="bad" data-tip="False negatives (missed)">${fn}</td></tr>
        <tr><th>Truly no</th><td class="bad" data-tip="False positives (false alarms)">${fp}</td><td class="ok" data-tip="True negatives">${tn}</td></tr>
      </table><p class="pr-unit">${unit}</p>`;
    }

    // Horizontal bars on one 0–1 scale with a reference line; an optional badge above the chart.
    function bars(title, rows, ref, refLabel, badge) {
      const W = 560, rowH = 34, left = 170, right = 60, top = 8, h = top + rows.length * rowH + 22;
      const x = v => left + v * (W - left - right);
      let s = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(title)}">`;
      for (const t of [0, .25, .5, .75, 1]) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${h - 18}" class="pr-grid"/><text x="${x(t)}" y="${h - 4}" text-anchor="middle" class="pr-axis">${t}</text>`;
      rows.forEach((r, i) => {
        const y = top + i * rowH + 6;
        s += `<text x="${left - 10}" y="${y + 14}" text-anchor="end" class="pr-lab${r.main ? " main" : ""}">${esc(r.label)}</text>`;
        if (r.v === null || r.v === undefined) { s += `<text x="${left + 6}" y="${y + 14}" class="pr-axis">not measured</text>`; return; }
        s += `<rect x="${left}" y="${y}" width="${Math.max(2, x(r.v) - left)}" height="20" rx="4" class="${r.main ? "pr-bar-main" : "pr-bar"}" data-tip="${esc(r.label)}: ${f3(r.v)}${r.sd !== undefined && r.sd !== null ? " ± " + f3(r.sd) : ""}"/>`;
        s += `<text x="${x(r.v) + 6}" y="${y + 14}" class="pr-val">${f3(r.v)}</text>`;
      });
      if (ref !== null && ref !== undefined) s += `<line x1="${x(ref)}" x2="${x(ref)}" y1="${top}" y2="${h - 18}" class="pr-ref"/><text x="${x(ref) + 4}" y="${top + 8}" class="pr-reflab">${esc(refLabel)}</text>`;
      return `<div class="pr-chart"><h4>${esc(title)}${badge ? ` <span class="pr-gain${badge.v < 0 ? " neg" : ""}">${esc(badge.text)}</span>` : ""}</h4>${s}</svg></div>`;
    }

    function checksBox(rows, metric) {
      return `<details class="pr-checkbox"><summary>Checks: keyword and length baselines</summary><table class="data pr-table pr-mini"><thead><tr><th>Check</th><th class="num">${metric === "auroc" ? "AUROC" : "Accuracy"}</th><th>What it tells</th></tr></thead><tbody>` +
        rows.map(r => `<tr><td>${r.label}</td><td class="num">${f3(r.v)}${r.sd !== undefined && r.sd !== null ? `<small> ± ${f3(r.sd)}</small>` : ""}</td><td>${r.what}</td></tr>`).join("") + `</tbody></table></details>`;
    }

    const KW_WHAT = "A classifier on which words appear in the input text (numbers are not seen), no activations";
    const LEN_WHAT = "A classifier on input length (and round number for stepwise) only";

    function balancedView(p, control, keywords, length, meta, unit) {
      const gain = p.accuracy - keywords.accuracy;
      let html = `<p class="pr-meta">${meta}</p><div class="pr-tiles">` +
        tile("Accuracy", pct(p.accuracy), `chance 50% · ±${(p.accuracy_sd * 100).toFixed(1)} over repeats`, "Share of cases the probe labels correctly. With balanced classes, guessing gives 50%.") +
        tile("Precision", pct(p.precision), "of its 'yes' calls, correct", "When the probe says yes, how often it is right.") +
        tile("Recall", pct(p.recall), "of true cases, found", "Of the cases that truly are positive, how many the probe finds.") +
        tile("AUROC", f3(p.auroc), "ranking quality · 0.5 = chance", "Chance that a random positive case scores higher than a random negative one.") + `</div>`;
      html += `<div class="pr-grid2"><div>${matrix(p.confusion, unit)}</div><div>` +
        bars("Accuracy: probe vs random labels", [
          { label: "Probe (activations)", v: p.accuracy, sd: p.accuracy_sd, main: true },
          { label: "Random-label control", v: control.accuracy, sd: control.accuracy_sd }], 0.5, "chance",
          { v: gain, text: `${pts(gain)} pts over keywords` }) +
        checksBox([{ label: "Keyword baseline", v: keywords.accuracy, sd: keywords.accuracy_sd, what: KW_WHAT },
                   { label: "Length baseline", v: length.accuracy, sd: length.accuracy_sd, what: LEN_WHAT }], "accuracy") + `</div></div>`;
      const note = `The probe is <b>${Math.abs(gain * 100).toFixed(1)} points ${gain >= 0 ? "above" : "below"}</b> the keyword baseline and <b>${((p.accuracy - control.accuracy) * 100).toFixed(1)} points</b> above the random-label control. ` +
        (gain >= 0.05 ? "The activations carry something the input words alone do not give a simple classifier." : "Most of what the probe reads is also in the input words.");
      return [html, note];
    }

    function draw() {
      const out = root.querySelector(".pr-out");
      let html = "", note = "";
      if (st.kind === "model") {
        const d = coarse.find(r => r.set === st.set && r.axis === st.axis && r.category === st.category);
        const p = d[st.position], half = d.n_per_repeat / 2, cat = CAT_NAME[st.axis][st.category];
        const meta = `${d.n_per_repeat} calls per repeat: ${half} where the model's first diagnosis is <b>${esc(cat.toLowerCase())}</b> (from ${d.positive_patients} patients) and ${half} others drawn at random · ` +
          `${st.set.startsWith("stepwise") ? "each round is a call; all calls of a patient stay in one fold · " : ""}5 repeats × 5 folds · threshold 0.5`;
        [html, note] = balancedView(p, p.control, d.keywords, d.length, meta, "Counts summed over the 5 repeats.");
        note += ` <span class="pr-clean">Target: the category of the model's own first diagnosis, read from the activations before the answer is written.</span>`;
      } else if (st.design === "balanced" && st.kind === "reference") {
        const d = PROBE_BALANCED.find(r => r.run === st.run && r.target === st.target && r.position === st.position);
        const n = d.probe.n[0], pos = d.probe.positives[0];
        const meta = `${n} patients per repeat (${pos} with ${TARGET_NAME[st.target].toLowerCase()}, ${n - pos} without, drawn at random) · 5 repeats × 5 folds · every patient scored by a probe that never saw it · threshold 0.5`;
        [html, note] = balancedView(d.probe, d.control, d.keywords, d.length, meta, "Counts summed over the 5 repeats (each patient appears once per repeat).");
        if (d.clean) {
          const cp = d.clean.positives.reduce((a, b) => a + b, 0) / d.clean.positives.length, cn = d.clean.n.reduce((a, b) => a + b, 0) / d.clean.n.length;
          note += ` <span class="pr-clean">Clean subset (no giveaway word, about ${Math.round(cn)} patients and ${Math.round(cp)} positives per repeat): AUROC ${f3(d.clean.auroc)}, recall ${pct(d.clean.recall)}${cp < 8 ? " — too few positives to interpret" : ""}.</span>`;
        }
      } else {
        const target = st.kind === "correct" ? "success" : st.target;
        const d = PROBE_SPLIT.find(r => r.run === st.run && r.target === target && r.position === st.position);
        const t = d.test, k = st.threshold === "train" ? "train" : "05";
        const acc = t["accuracy_" + k], conf = t["confusion_" + k], gain = t.auroc - d.keywords.auroc;
        html += `<p class="pr-meta">Trained on ${d.train_n} patients (${d.train_positives} positive), tested once on ${t.n} held-out patients (${t.positives} positive) · threshold ${k === "05" ? "0.5" : f3(t.threshold_train) + " (chosen on train)"}</p>`;
        html += `<div class="pr-tiles">` +
          tile("Accuracy", pct(acc), `always-majority guess: ${pct(t.majority_accuracy)}`, "Share of test patients labelled correctly. Compare with always guessing the larger class.") +
          tile("Balanced accuracy", pct(t["balanced_accuracy_" + k]), "mean of recall on each class", "Average of the hit rate on positives and on negatives; 50% = chance even when classes are unequal.") +
          tile("Precision", pct(t["precision_" + k]), "of its 'yes' calls, correct", "When the probe says yes, how often it is right.") +
          tile("Recall", pct(t["recall_" + k]), "of true cases, found", "Of the patients who truly have it, how many the probe finds.") +
          tile("AUROC", f3(t.auroc), `95% CI ${f3(t.auroc_low)}–${f3(t.auroc_high)}`, "Chance that a random positive patient scores higher than a random negative one.") + `</div>`;
        html += `<div class="pr-grid2"><div>${matrix(conf, "Held-out test patients.")}</div><div>` +
          bars("AUROC: probe vs random labels", [
            { label: "Probe (activations)", v: t.auroc, main: true },
            { label: "Random-label control", v: d.control_auroc, sd: d.control_auroc_sd }], 0.5, "chance",
            { v: gain, text: `${gain >= 0 ? "+" : "−"}${Math.abs(gain).toFixed(3)} AUROC over keywords` }) +
          checksBox([{ label: "Keyword baseline", v: d.keywords.auroc, what: KW_WHAT },
                     { label: "Length baseline", v: d.length.auroc, what: LEN_WHAT },
                     { label: "Keyword baseline (accuracy)", v: d.keywords["accuracy_" + k], what: "Same classifier, accuracy at this threshold" }], "auroc") + `</div></div>`;
        const lift = (acc - t.majority_accuracy) * 100;
        note = `Accuracy is <b>${lift >= 0 ? "+" : "−"}${Math.abs(lift).toFixed(1)} points</b> against always guessing the larger class. ` +
          (t.positives / t.n < 0.15 ? "With so few positive patients, accuracy says little: a probe that never says yes already scores high. That is why we re-ran this target on balanced sets." : "");
        if (d.clean.n) note += ` <span class="pr-clean">Clean subset: ${d.clean.n} test patients, ${d.clean.positives} positive${d.clean.positives === 1 ? "" : "s"}${d.clean.auroc !== null && d.clean.positives >= 5 ? `; AUROC ${f3(d.clean.auroc)} (keywords ${f3(d.clean.keywords_auroc)})` : " — not enough positives to measure"}.</span>`;
      }
      out.innerHTML = html + `<p class="pr-read">${note}</p>`;
    }
    controls();
    draw();
  }

  // ---------- Summary tables ----------
  const balEl = document.getElementById("probe-table-balanced");
  if (balEl) {
    balEl.innerHTML = `<table class="data pr-table"><thead><tr><th>Target</th><th>Setup</th><th>Token</th><th class="num">Accuracy</th><th class="num">Over keywords</th><th class="num">Precision</th><th class="num">Recall</th><th class="num">AUROC</th><th class="num">Random-label</th></tr></thead><tbody>` +
      PROBE_BALANCED.map(r => `<tr${r.position === "input_mean" ? ' class="pr-best"' : ""}><td>${TARGET_NAME[r.target]}</td><td>${RUN_NAME[r.run]}</td><td>${POS_NAME[r.position]}</td>` +
        `<td class="num"><b>${pct(r.probe.accuracy)}</b><small>${sd(r.probe.accuracy_sd)}</small></td><td class="num">${pts(r.probe.accuracy - r.keywords.accuracy)}</td><td class="num">${pct(r.probe.precision)}</td><td class="num">${pct(r.probe.recall)}</td><td class="num">${f3(r.probe.auroc)}</td>` +
        `<td class="num">${pct(r.control.accuracy)}</td></tr>`).join("") + `</tbody></table>`;
  }
  const splitEl = document.getElementById("probe-table-split");
  if (splitEl) {
    splitEl.innerHTML = `<table class="data pr-table"><thead><tr><th>Target</th><th>Setup</th><th>Token</th><th class="num">Accuracy</th><th class="num">Majority guess</th><th class="num">Balanced acc.</th><th class="num">Precision</th><th class="num">Recall</th><th class="num">AUROC [95% CI]</th><th class="num">Random-label AUROC</th><th class="num">Keyword AUROC</th></tr></thead><tbody>` +
      PROBE_SPLIT.map(r => { const t = r.test; return `<tr${r.position === "input_mean" ? ' class="pr-best"' : ""}><td>${TARGET_NAME[r.target]}</td><td>${RUN_NAME[r.run]}</td><td>${POS_NAME[r.position]}</td>` +
        `<td class="num"><b>${pct(t.accuracy_05)}</b></td><td class="num">${pct(t.majority_accuracy)}</td><td class="num">${pct(t.balanced_accuracy_05)}</td><td class="num">${pct(t.precision_05)}</td><td class="num">${pct(t.recall_05)}</td>` +
        `<td class="num">${f3(t.auroc)} <small>[${f3(t.auroc_low)}, ${f3(t.auroc_high)}]</small></td><td class="num">${f3(r.control_auroc)}</td><td class="num">${f3(r.keywords.auroc)}</td></tr>`; }).join("") + `</tbody></table>`;
  }
  // Coarse heatmap: category × setup, input average; cell = accuracy and gain over keywords.
  for (const axis of ["cause", "system"]) {
    const el = document.getElementById("probe-heat-" + axis);
    if (!el) continue;
    const sets = Object.keys(SET_NAME);
    const cats = CAT_ORDER[axis].filter(c => coarse.some(r => r.axis === axis && r.category === c));
    const cell = r => {
      if (!r) return `<td class="pr-heat-none" data-tip="Fewer than 40 patients: no probe">–</td>`;
      const a = r.input_mean.accuracy, g = a - r.keywords.accuracy, level = Math.max(0, Math.min(1, (a - 0.5) / 0.45));
      return `<td class="pr-heat" style="--lvl:${level.toFixed(2)}" data-tip="Accuracy ${pct(a)} · keywords ${pct(r.keywords.accuracy)} · random labels ${pct(r.input_mean.control.accuracy)} · ${r.positive_patients} patients"><b>${pct(a)}</b><small class="${g < 0 ? "neg" : ""}">${pts(g)}</small></td>`;
    };
    el.innerHTML = `<table class="data pr-table pr-heatmap"><thead><tr><th>${axis === "cause" ? "Cause" : "Organ system"}</th>${sets.map(s => `<th class="num">${SET_NAME[s]}</th>`).join("")}</tr></thead><tbody>` +
      cats.map(c => `<tr><td>${CAT_NAME[axis][c]}</td>${sets.map(s => cell(coarse.find(r => r.set === s && r.axis === axis && r.category === c))).join("")}</tr>`).join("") + `</tbody></table>`;
  }
})();

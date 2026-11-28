// Probe pages: the explorer on probe-results.html and the tables on probe-summary.html. Data: assets/probe-data.js (aggregates only).
(function () {
  const RUN_NAME = { all_tests: "Baseline", thinking: "Baseline + thinking", stepwise: "Stepwise" };
  const TARGET_NAME = { ref_cancer: "Cancer", ref_infection: "Infection", success: "Answer correct" };
  const POS_NAME = { input_mean: "Input average", last_input: "Last input token" };
  const f3 = v => (v === null || v === undefined || Number.isNaN(v)) ? "–" : v.toFixed(3).replace(/^0\./, ".").replace(/^-0\./, "−.");
  const pct = v => (v === null || v === undefined) ? "–" : (v * 100).toFixed(1) + "%";
  const sd = v => (v === null || v === undefined) ? "" : ` ± ${(v * 100).toFixed(1)}`;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  function seg(container, options, value, onChange) {
    container.className = "seg-ctl";
    container.setAttribute("role", "radiogroup");
    container.innerHTML = options.map(o => `<button type="button" role="radio" data-v="${o.v}" aria-checked="${o.v === value}"${o.off ? " disabled" : ""}>${esc(o.label)}</button>`).join("");
    container.onclick = e => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      container.querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", x === b));
      onChange(b.dataset.v);
    };
  }

  // ---------- Explorer ----------
  const root = document.getElementById("probe-explorer");
  if (root) {
    const st = { design: "balanced", target: "ref_cancer", run: "all_tests", position: "input_mean", threshold: "05" };
    const ctl = name => root.querySelector(`[data-ctl="${name}"]`);

    function controls() {
      seg(ctl("design"), [{ v: "balanced", label: "Balanced · 5×5 CV" }, { v: "split", label: "Full data · 70/30 split" }], st.design, v => {
        st.design = v; if (v === "balanced" && st.target === "success") st.target = "ref_cancer"; controls(); draw();
      });
      seg(ctl("target"), [{ v: "ref_cancer", label: "Cancer" }, { v: "ref_infection", label: "Infection" },
        { v: "success", label: "Answer correct", off: st.design === "balanced" }], st.target, v => { st.target = v; draw(); });
      seg(ctl("run"), Object.keys(RUN_NAME).map(v => ({ v, label: RUN_NAME[v] })), st.run, v => { st.run = v; draw(); });
      seg(ctl("position"), Object.keys(POS_NAME).map(v => ({ v, label: POS_NAME[v] })), st.position, v => { st.position = v; draw(); });
      const th = ctl("threshold");
      th.parentElement.classList.toggle("off-split", st.design !== "split");
      seg(th, [{ v: "05", label: "0.5" }, { v: "train", label: "Chosen on train", off: st.design !== "split" }],
        st.design === "split" ? st.threshold : "05", v => { st.threshold = v; draw(); });
    }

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

    // Horizontal bars: probe vs checks, on one 0–1 scale with a reference line.
    function bars(title, rows, ref, refLabel) {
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
      return `<div class="pr-chart"><h4>${esc(title)}</h4>${s}</svg></div>`;
    }

    function draw() {
      const out = root.querySelector(".pr-out");
      let html = "", note = "";
      if (st.design === "balanced") {
        const d = PROBE_BALANCED.find(r => r.run === st.run && r.target === st.target && r.position === st.position);
        const p = d.probe, n = d.probe.n[0], pos = d.probe.positives[0];
        html += `<p class="pr-meta">${n} patients per repeat (${pos} with ${TARGET_NAME[st.target].toLowerCase()}, ${n - pos} without, drawn at random) · 5 repeats × 5 folds · every patient scored by a probe that never saw it · threshold 0.5</p>`;
        html += `<div class="pr-tiles">` +
          tile("Accuracy", pct(p.accuracy), `chance 50% · ±${(p.accuracy_sd * 100).toFixed(1)} over repeats`, "Share of patients the probe labels correctly. With balanced classes, guessing gives 50%.") +
          tile("Precision", pct(p.precision), "of its 'yes' calls, correct", "When the probe says yes, how often it is right.") +
          tile("Recall", pct(p.recall), "of true cases, found", "Of the patients who truly have it, how many the probe finds.") +
          tile("AUROC", f3(p.auroc), "ranking quality · 0.5 = chance", "Chance that a random positive patient scores higher than a random negative one.") + `</div>`;
        html += `<div class="pr-grid2"><div>${matrix(p.confusion, "Counts summed over the 5 repeats (each patient appears once per repeat).")}</div><div>` +
          bars("Accuracy: probe vs checks", [
            { label: "Probe (activations)", v: p.accuracy, sd: p.accuracy_sd, main: true },
            { label: "Random-label control", v: d.control.accuracy, sd: d.control.accuracy_sd },
            { label: "Keyword baseline", v: d.keywords.accuracy, sd: d.keywords.accuracy_sd },
            { label: "Length baseline", v: d.length.accuracy, sd: d.length.accuracy_sd }], 0.5, "chance") + `</div></div>`;
        html += bars("AUROC: probe vs checks", [
          { label: "Probe (activations)", v: p.auroc, sd: p.auroc_sd, main: true },
          { label: "Random-label control", v: d.control.auroc },
          { label: "Keyword baseline", v: d.keywords.auroc },
          { label: "Length baseline", v: d.length.auroc }], 0.5, "chance");
        const gap = (p.accuracy - d.keywords.accuracy) * 100;
        note = `The probe is <b>${Math.abs(gap).toFixed(1)} points ${gap >= 0 ? "above" : "below"}</b> the keyword baseline and <b>${((p.accuracy - d.control.accuracy) * 100).toFixed(1)} points</b> above the random-label control. ` +
          (gap >= 5 ? "The activations carry something the input words alone do not give a simple classifier." : "Most of what the probe reads is also in the input words.");
        if (d.clean) {
          const cp = d.clean.positives.reduce((a, b) => a + b, 0) / d.clean.positives.length, cn = d.clean.n.reduce((a, b) => a + b, 0) / d.clean.n.length;
          note += ` <span class="pr-clean">Clean subset (no giveaway word, about ${Math.round(cn)} patients and ${Math.round(cp)} positives per repeat): AUROC ${f3(d.clean.auroc)}, recall ${pct(d.clean.recall)}${cp < 8 ? " — too few positives to interpret" : ""}.</span>`;
        }
      } else {
        const d = PROBE_SPLIT.find(r => r.run === st.run && r.target === st.target && r.position === st.position);
        const t = d.test, k = st.threshold === "train" ? "train" : "05";
        const acc = t["accuracy_" + k], conf = t["confusion_" + k];
        html += `<p class="pr-meta">Trained on ${d.train_n} patients (${d.train_positives} positive), tested once on ${t.n} held-out patients (${t.positives} positive) · threshold ${k === "05" ? "0.5" : f3(t.threshold_train) + " (chosen on train)"}</p>`;
        html += `<div class="pr-tiles">` +
          tile("Accuracy", pct(acc), `always-majority guess: ${pct(t.majority_accuracy)}`, "Share of test patients labelled correctly. Compare with always guessing the larger class.") +
          tile("Balanced accuracy", pct(t["balanced_accuracy_" + k]), "mean of recall on each class", "Average of the hit rate on positives and on negatives; 50% = chance even when classes are unequal.") +
          tile("Precision", pct(t["precision_" + k]), "of its 'yes' calls, correct", "When the probe says yes, how often it is right.") +
          tile("Recall", pct(t["recall_" + k]), "of true cases, found", "Of the patients who truly have it, how many the probe finds.") +
          tile("AUROC", f3(t.auroc), `95% CI ${f3(t.auroc_low)}–${f3(t.auroc_high)}`, "Chance that a random positive patient scores higher than a random negative one.") + `</div>`;
        html += `<div class="pr-grid2"><div>${matrix(conf, "Held-out test patients.")}</div><div>` +
          bars("AUROC: probe vs checks", [
            { label: "Probe (activations)", v: t.auroc, main: true },
            { label: "Random-label control", v: d.control_auroc, sd: d.control_auroc_sd },
            { label: "Keyword baseline", v: d.keywords.auroc },
            { label: "Length baseline", v: d.length.auroc }], 0.5, "chance") + `</div></div>`;
        html += bars("Accuracy: probe vs checks", [
          { label: "Probe (activations)", v: acc, main: true },
          { label: "Keyword baseline", v: d.keywords["accuracy_" + k] },
          { label: "Length baseline", v: d.length["accuracy_" + k] }], t.majority_accuracy, "majority guess");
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
    const rows = PROBE_BALANCED;
    balEl.innerHTML = `<table class="data pr-table"><thead><tr><th>Target</th><th>Setup</th><th>Token</th><th class="num">Accuracy</th><th class="num">Precision</th><th class="num">Recall</th><th class="num">AUROC</th><th class="num">Random-label</th><th class="num">Keywords</th><th class="num">Length</th></tr></thead><tbody>` +
      rows.map(r => `<tr${r.position === "input_mean" ? ' class="pr-best"' : ""}><td>${TARGET_NAME[r.target]}</td><td>${RUN_NAME[r.run]}</td><td>${POS_NAME[r.position]}</td>` +
        `<td class="num"><b>${pct(r.probe.accuracy)}</b><small>${sd(r.probe.accuracy_sd)}</small></td><td class="num">${pct(r.probe.precision)}</td><td class="num">${pct(r.probe.recall)}</td><td class="num">${f3(r.probe.auroc)}</td>` +
        `<td class="num">${pct(r.control.accuracy)}</td><td class="num">${pct(r.keywords.accuracy)}</td><td class="num">${pct(r.length.accuracy)}</td></tr>`).join("") + `</tbody></table>`;
  }
  const splitEl = document.getElementById("probe-table-split");
  if (splitEl) {
    splitEl.innerHTML = `<table class="data pr-table"><thead><tr><th>Target</th><th>Setup</th><th>Token</th><th class="num">Accuracy</th><th class="num">Majority guess</th><th class="num">Balanced acc.</th><th class="num">Precision</th><th class="num">Recall</th><th class="num">AUROC [95% CI]</th><th class="num">Random-label AUROC</th><th class="num">Keyword AUROC</th></tr></thead><tbody>` +
      PROBE_SPLIT.map(r => { const t = r.test; return `<tr${r.position === "input_mean" ? ' class="pr-best"' : ""}><td>${TARGET_NAME[r.target]}</td><td>${RUN_NAME[r.run]}</td><td>${POS_NAME[r.position]}</td>` +
        `<td class="num"><b>${pct(t.accuracy_05)}</b></td><td class="num">${pct(t.majority_accuracy)}</td><td class="num">${pct(t.balanced_accuracy_05)}</td><td class="num">${pct(t.precision_05)}</td><td class="num">${pct(t.recall_05)}</td>` +
        `<td class="num">${f3(t.auroc)} <small>[${f3(t.auroc_low)}, ${f3(t.auroc_high)}]</small></td><td class="num">${f3(r.control_auroc)}</td><td class="num">${f3(r.keywords.auroc)}</td></tr>`; }).join("") + `</tbody></table>`;
  }
})();

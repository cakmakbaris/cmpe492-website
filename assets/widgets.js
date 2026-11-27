// Interactive figures. Each widget only runs if its container exists on the page.
const fmt = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d);
const pct = (a, n) => fmt(100 * a / n);
const CAT = { F: "Full match", P: "Partial match", R: "Related, not the same", U: "Unrelated" };

function segmented(container, options, value, onChange) {
  container.classList.add("seg-ctl");
  container.setAttribute("role", "radiogroup");
  container.innerHTML = options.map(o =>
    `<button type="button" role="radio" data-v="${o.v}" aria-checked="${o.v === value}">${o.label}</button>`).join("");
  container.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    container.querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", x === b));
    onChange(b.dataset.v);
  });
}
function setDisabled(container, disabled) {
  container.querySelectorAll("button").forEach(b => { b.disabled = disabled; });
  container.closest(".opt") && container.closest(".opt").classList.toggle("off", disabled);
}

/* ---------------- 01 · Synthetic stepwise case (old setup: no round history) ---------------- */
(function () {
  const root = document.getElementById("sw-walk");
  if (!root) return;
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const presentation = "- Patient Information: Age: 74, Sex: Female\n- Chief Complaint: Confusion and fever since this morning.\n" +
    "- History of Present Illness: Her daughter reports one day of new confusion, poor oral intake and fever. The patient had complained of burning on urination for three days. No cough, no headache, no focal weakness noticed.\n" +
    "- Past Medical History: Type 2 diabetes mellitus, hypertension, recurrent urinary tract infections.\n" +
    "- Personal History: Lives with her daughter, non-smoker.\n- Family History: Non-contributory.\n- Allergy History: Penicillin (rash).";
  const catalog = { T001: "Vital Signs", T002: "Physical Examination: Abdomen", T003: "Complete Blood Count", T004: "Basic Metabolic Panel",
    T005: "Urinalysis", T006: "Urine Culture", T007: "Blood Culture", T008: "Chest X-ray", T009: "Lactate", T010: "CT Head without Contrast" };
  const results = {
    T001: "Temperature 38.9 °C, heart rate 112/min, blood pressure 98/58 mmHg, respiratory rate 22/min, SpO2 95% on room air.",
    T003: "WBC 16.2 x10^9/L (high), neutrophils 89% (high), hemoglobin 11.8 g/dL, platelets 198 x10^9/L.",
    T005: "Cloudy. Leukocyte esterase positive, nitrite positive, WBC >50/hpf, bacteria many.",
    T006: ">100,000 CFU/mL Escherichia coli.",
    T009: "2.9 mmol/L (high).",
    T004: "Sodium 134 mmol/L, potassium 4.1 mmol/L, creatinine 1.7 mg/dL (high), urea nitrogen 34 mg/dL (high), glucose 142 mg/dL.",
  };
  const H = (diagnosis, reasoning) => ({ diagnosis, reasoning });
  const answers = [
    { hypotheses: [
        H("Urinary tract infection with sepsis and delirium", "Three days of dysuria followed by fever and new confusion in an older woman with diabetes and recurrent urinary infections suggests an infection of urinary origin. No vital signs or test results are available yet to confirm infection or sepsis. Other causes of confusion with fever are still open."),
        H("Community-acquired pneumonia", "Pneumonia is a common cause of fever and delirium in older patients. There is no cough reported, which makes it less likely. A chest X-ray and vital signs would help."),
        H("Acute ischemic stroke", "New confusion can be the first sign of a stroke. No focal weakness was noticed and fever is not explained by stroke. It stays on the list until examination or imaging argues against it.")],
      action: "request_tests",
      requests: [{ test_id: "T001", reason: "Fever, hypotension or tachycardia would indicate sepsis and change the urgency of the leading diagnosis." },
                 { test_id: "T003", reason: "Leukocytosis would support a bacterial infection over a non-infectious cause of confusion." },
                 { test_id: "T005", reason: "Pyuria and nitrites would confirm a urinary source and separate it from pneumonia." }] },
    { hypotheses: [
        H("Complicated urinary tract infection (pyelonephritis) with sepsis and delirium", "Fever, tachycardia, low blood pressure and leukocytosis meet sepsis criteria, and the urinalysis shows pyuria, nitrites and bacteria. There is no cough and no focal neurological sign. The organism and the degree of organ dysfunction are not yet known."),
        H("Community-acquired pneumonia", "Sepsis with confusion can come from a lung source. The urinalysis gives a clear alternative source and there are no respiratory symptoms. It is less likely but not excluded without imaging."),
        H("Acute ischemic stroke", "Confusion remains unexplained by a single test. A clear infectious source now explains both fever and delirium. It has moved down the list.")],
      action: "request_tests",
      requests: [{ test_id: "T006", reason: "A positive urine culture would confirm the urinary source and identify the organism." },
                 { test_id: "T009", reason: "An elevated lactate would indicate hypoperfusion and more severe sepsis." },
                 { test_id: "T004", reason: "Creatinine would show whether sepsis has caused acute kidney injury." }] },
    { hypotheses: [
        H("Urosepsis from Escherichia coli urinary tract infection with delirium and acute kidney injury", "The urine culture grows more than 100,000 CFU/mL of Escherichia coli, and fever, hypotension, leukocytosis, raised lactate and a raised creatinine show sepsis with organ dysfunction. Nothing in the results points to a lung or brain source. Whether the kidney injury is acute or partly chronic cannot be judged without a baseline value."),
        H("Community-acquired pneumonia", "Pneumonia could add to sepsis in an older patient. No respiratory symptoms were reported and a confirmed urinary source explains the picture. A chest X-ray was not obtained."),
        H("Acute ischemic stroke", "Delirium is explained by sepsis. No focal deficit was reported. Imaging was not obtained.")],
      action: "final_diagnosis", requests: [] },
  ];
  const revealedBy = [[], ["T001", "T003", "T005"], ["T006", "T009", "T004"]];
  let r = 0;
  const label = root.querySelector(".walk-round");
  const slot = name => root.querySelector(`[data-slot="${name}"]`);
  function message(round) {
    const shown = revealedBy.slice(0, round + 1).flat();
    const available = Object.fromEntries(Object.entries(catalog).filter(([id]) => !shown.includes(id)));
    const revealed = {};
    revealedBy.slice(1, round + 1).forEach((ids, k) => ids.forEach(id => {
      revealed[id] = { name: catalog[id], result: results[id], revealed_at_round: k + 2 };
    }));
    return { round: round + 1, patient_presentation: presentation, available_tests: available, revealed_tests: revealed };
  }
  function draw() {
    label.textContent = `Round ${r + 1} of ${answers.length} (the case ends in round 3; the limit is 4)`;
    let text = esc(JSON.stringify(message(r), null, 2));
    revealedBy[r].forEach(id => {
      text = text.replace(new RegExp(`("${id}": \\{[\\s\\S]*?\\})`), "<mark>$1</mark>");
    });
    slot("in").innerHTML = text;
    slot("out").textContent = JSON.stringify(answers[r], null, 2);
    const a = answers[r];
    slot("after").innerHTML = a.action === "request_tests"
      ? `<b>Python next:</b> checks that ${a.requests.map(q => q.test_id).join(", ")} are in the catalog, looks up their recorded results, and starts round ${r + 2}.`
      : `<b>Done:</b> <code>final_diagnosis</code> in round ${r + 1}. The first hypothesis is the final answer; Top-1 and Top-3 are scored from this ranking.`;
    root.querySelector("[data-act=prev]").disabled = r === 0;
    root.querySelector("[data-act=next]").disabled = r === answers.length - 1;
  }
  root.querySelector("[data-act=prev]").onclick = () => { r = Math.max(0, r - 1); draw(); };
  root.querySelector("[data-act=next]").onclick = () => { r = Math.min(answers.length - 1, r + 1); draw(); };
  draw();
})();

/* ---------------- 02 · Accuracy bars ---------------- */
(function () {
  const el = document.getElementById("acc-chart");
  if (!el) return;
  const keys = ["all_tests", "stepwise", "thinking"];
  const W = 760, x0 = 170, pw = 250, gap = 60, row = 40, top = 44;
  let s = `<svg viewBox="0 0 ${W} ${top + row * 3 + 34}" role="img" aria-label="Top-1 and Top-3 success for the three methods">`;
  [["Top-1 success", "top1", x0], ["Top-3 success", "top3", x0 + pw + gap]].forEach(([title, k, px]) => {
    s += `<text x="${px}" y="22" class="svg-t">${title}</text>`;
    [0, 25, 50, 75, 100].forEach(t => {
      const x = px + pw * t / 100;
      s += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${top + row * 3}" class="svg-grid"/><text x="${x}" y="${top + row * 3 + 18}" text-anchor="middle" class="svg-s">${t}${t === 100 ? "%" : ""}</text>`;
    });
    keys.forEach((key, i) => {
      const run = RUNS[key], v = 100 * run[k] / run.n, y = top + i * row;
      s += `<rect x="${px}" y="${y}" width="${pw * v / 100}" height="22" rx="4" style="fill:${run.color}" data-tip="${run.name} · ${title}: ${fmt(v)}% (${run[k]} of ${run.n})"/>`;
      s += `<text x="${px + pw * v / 100 + 6}" y="${y + 16}" class="svg-val">${fmt(v)}</text>`;
    });
  });
  keys.forEach((key, i) => { s += `<text x="${x0 - 12}" y="${top + i * row + 16}" text-anchor="end" class="svg-lbl">${RUNS[key].name}</text>`; });
  el.innerHTML = s + "</svg>";
})();

/* ---------------- 02 · Rubric distribution ---------------- */
(function () {
  const el = document.getElementById("dist-chart");
  if (!el) return;
  const ctl = document.getElementById("dist-ctl");
  let mode = "top1_dist";
  segmented(ctl, [{ v: "top1_dist", label: "First hypothesis" }, { v: "best3_dist", label: "Best of top 3" }], mode, v => { mode = v; draw(); });
  function draw() {
    const keys = ["all_tests", "stepwise", "thinking"];
    const x0 = 170, w = 560, top = 10, row = 42;
    let s = `<svg viewBox="0 0 760 ${top + row * 3 + 6}" role="img" aria-label="Share of each rubric category per method">`;
    keys.forEach((key, i) => {
      const run = RUNS[key], d = run[mode], y = top + i * row;
      s += `<text x="${x0 - 12}" y="${y + 18}" text-anchor="end" class="svg-lbl">${run.name}</text>`;
      let x = x0;
      "FPRU".split("").forEach(c => {
        const ww = w * d[c] / run.n;
        s += `<rect x="${x}" y="${y}" width="${Math.max(ww - 2, 0)}" height="26" rx="3" class="cat-${c}" data-tip="${run.name} · ${CAT[c]}: ${d[c]} (${pct(d[c], run.n)}%)"/>`;
        if (ww > 38) s += `<text x="${x + ww / 2 - 1}" y="${y + 17}" text-anchor="middle" class="svg-inbar${c === "P" || c === "R" ? " dark" : ""}">${pct(d[c], run.n)}</text>`;
        x += ww;
      });
    });
    el.innerHTML = s + "</svg>";
  }
  draw();
})();

/* ---------------- 02 · Pairwise comparison ---------------- */
(function () {
  const root = document.getElementById("compare");
  if (!root) return;
  const selA = root.querySelector("[data-sel=a]"), selB = root.querySelector("[data-sel=b]");
  const opts = Object.entries(RUNS).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join("");
  selA.innerHTML = opts; selB.innerHTML = opts;
  selA.value = "all_tests"; selB.value = "thinking";
  let level = "top1";
  segmented(root.querySelector("[data-ctl=level]"), [{ v: "top1", label: "Top-1" }, { v: "top3", label: "Top-3" }], level, v => { level = v; draw(); });
  selA.onchange = selB.onchange = draw;
  root.querySelector("[data-act=swap]").onclick = () => { [selA.value, selB.value] = [selB.value, selA.value]; draw(); };

  function pair(a, b) {
    if (PAIRS[a + "__" + b]) return PAIRS[a + "__" + b];
    const p = PAIRS[b + "__" + a];
    const flip = t => ({ both_ok: t.both_ok, both_fail: t.both_fail, fail_to_ok: t.ok_to_fail, ok_to_fail: t.fail_to_ok });
    const m = {};
    for (const k in p.matrix) m[k[1] + k[0]] = p.matrix[k];
    return { n: p.n, top1: flip(p.top1), top3: flip(p.top3), matrix: m };
  }
  function ribbon(x1, a1, a2, x2, b1, b2) {
    const c = (x1 + x2) / 2;
    return `M${x1},${a1} C${c},${a1} ${c},${b1} ${x2},${b1} L${x2},${b2} C${c},${b2} ${c},${a2} ${x1},${a2} Z`;
  }
  function draw() {
    const a = selA.value, b = selB.value, out = root.querySelector(".cmp-out");
    if (a === b) { out.innerHTML = `<p class="cmp-empty">Pick two different methods to compare.</p>`; return; }
    const P = pair(a, b), t = P[level], A = RUNS[a], B = RUNS[b], n = P.n;
    const lv = level === "top1" ? "Top-1" : "Top-3";
    const net = t.fail_to_ok - t.ok_to_fail;
    // Sankey
    const H = 250, gapN = 14, s = (H - gapN) / n, X1 = 150, X2 = 610, y0 = 26;
    const aOk = t.both_ok + t.ok_to_fail, bOk = t.both_ok + t.fail_to_ok;
    const L = { ok: [y0, y0 + aOk * s], fail: [y0 + aOk * s + gapN, y0 + H] };
    const Rr = { ok: [y0, y0 + bOk * s], fail: [y0 + bOk * s + gapN, y0 + H] };
    const f = {
      both_ok:   [L.ok[0], L.ok[0] + t.both_ok * s, Rr.ok[0], Rr.ok[0] + t.both_ok * s],
      ok_to_fail:[L.ok[0] + t.both_ok * s, L.ok[1], Rr.fail[0], Rr.fail[0] + t.ok_to_fail * s],
      fail_to_ok:[L.fail[0], L.fail[0] + t.fail_to_ok * s, Rr.ok[0] + t.both_ok * s, Rr.ok[1]],
      both_fail: [L.fail[0] + t.fail_to_ok * s, L.fail[1], Rr.fail[0] + t.ok_to_fail * s, Rr.fail[1]],
    };
    const r = (k, cls, tip) => `<path d="${ribbon(X1 + 14, f[k][0], f[k][1], X2, f[k][2], f[k][3])}" class="${cls}" data-tip="${tip}"/>`;
    let svg = `<svg class="svg-hover" viewBox="0 0 760 ${y0 + H + 10}" role="img" aria-label="Flow of patients between ${A.name} and ${B.name}">`;
    svg += `<text x="${X1 + 7}" y="14" text-anchor="middle" class="svg-s">${A.name}</text><text x="${X2 + 7}" y="14" text-anchor="middle" class="svg-s">${B.name}</text>`;
    svg += r("both_ok", "flow-same", `Correct in both: ${t.both_ok}`) + r("both_fail", "flow-same", `Wrong in both: ${t.both_fail}`);
    svg += r("ok_to_fail", "flow-bad", `Correct → wrong: ${t.ok_to_fail}`) + r("fail_to_ok", "flow-good", `Wrong → correct: ${t.fail_to_ok}`);
    [["ok", L, X1, aOk], ["fail", L, X1, n - aOk], ["ok", Rr, X2, bOk], ["fail", Rr, X2, n - bOk]].forEach(([k, S, x, c], i) => {
      svg += `<rect x="${x}" y="${S[k][0]}" width="14" height="${S[k][1] - S[k][0]}" rx="3" class="node"/>`;
      const left = i < 2, mid = (S[k][0] + S[k][1]) / 2;
      svg += `<text x="${left ? x - 10 : x + 24}" y="${mid - 2}" text-anchor="${left ? "end" : "start"}" class="svg-t">${k === "ok" ? "Correct" : "Wrong"}</text>`;
      svg += `<text x="${left ? x - 10 : x + 24}" y="${mid + 15}" text-anchor="${left ? "end" : "start"}" class="svg-s">${c} · ${pct(c, n)}%</text>`;
    });
    svg += "</svg>";
    // Matrix (first hypothesis)
    const m = P.matrix, max = Math.max(...Object.values(m));
    let mt = `<table class="matrix"><caption>First-hypothesis category: rows = ${A.name}, columns = ${B.name}</caption><tr><th></th>${"FPRU".split("").map(c => `<th><span class="cat-dot cat-${c}"></span>${c}</th>`).join("")}</tr>`;
    "FPRU".split("").forEach(x => {
      mt += `<tr><th><span class="cat-dot cat-${x}"></span>${x}</th>`;
      "FPRU".split("").forEach(y => {
        const v = m[x + y], okA = "FP".includes(x), okB = "FP".includes(y);
        const cls = okA === okB ? "" : okB ? " gain" : " loss";
        mt += `<td class="mcell${cls}" style="--a:${(0.08 + 0.72 * v / max).toFixed(2)}" data-tip="${CAT[x]} → ${CAT[y]}: ${v} patients">${v}</td>`;
      });
      mt += "</tr>";
    });
    mt += "</table>";
    out.innerHTML = `
      <div class="grid-4 cmp-tiles">
        <div class="tile"><div class="l">Correct in both</div><div class="v">${t.both_ok}</div></div>
        <div class="tile gain"><div class="l">Wrong → correct</div><div class="v">+${t.fail_to_ok}</div></div>
        <div class="tile loss"><div class="l">Correct → wrong</div><div class="v">−${t.ok_to_fail}</div></div>
        <div class="tile"><div class="l">Wrong in both</div><div class="v">${t.both_fail}</div></div>
      </div>
      <p class="cmp-sum">On the <b>${n}</b> patients both runs share, going from <b>${A.name}</b> to <b>${B.name}</b> at ${lv}:
        <b>${t.fail_to_ok}</b> patients become correct and <b>${t.ok_to_fail}</b> become wrong, a net change of
        <b class="${net > 0 ? "pos" : net < 0 ? "neg" : ""}">${net > 0 ? "+" : ""}${net}</b> (${net > 0 ? "+" : ""}${pct(net, n)} points).
        In total <b>${t.fail_to_ok + t.ok_to_fail}</b> patients (${pct(t.fail_to_ok + t.ok_to_fail, n)}%) change status.</p>
      <div class="legend"><span><i style="background:var(--flow-neutral)"></i>Same status</span><span><i style="background:var(--good)"></i>Wrong → correct</span><span><i style="background:var(--critical)"></i>Correct → wrong</span></div>
      ${svg}
      <h4 class="cmp-h">Where exactly do patients move?</h4>
      ${mt}
      <p class="figcap">Shaded by count. Cells with a green edge are wrong → correct, red edge correct → wrong (first hypothesis). The matrix always uses the first hypothesis.</p>`;
  }
  draw();
})();

/* ---------------- 03 · SAE AUROC bars ---------------- */
(function () {
  const el = document.getElementById("sae-chart");
  if (!el) return;
  const rows = SAE9B, x0 = 190, w = 500, row = 22, top = 30;
  let s = `<svg class="svg-hover" viewBox="0 0 760 ${top + rows.length * row + 30}" role="img" aria-label="AUROC of SAE features per disease concept">`;
  [0, 0.25, 0.5, 0.75, 1].forEach(t => {
    const x = x0 + w * t;
    s += `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${top + rows.length * row}" class="${t === 0.5 ? "svg-chance" : "svg-grid"}"/>`;
    s += `<text x="${x}" y="${top + rows.length * row + 18}" text-anchor="middle" class="svg-s">${t}</text>`;
  });
  s += `<text x="${x0 + w * 0.5 + 6}" y="${top - 12}" class="svg-s">chance</text>`;
  rows.forEach((d, i) => {
    const y = top + i * row, hi = d.concept === "Cancer";
    s += `<text x="${x0 - 10}" y="${y + 13}" text-anchor="end" class="svg-lbl"${hi ? ' style="font-weight:700;fill:var(--ink)"' : ""}>${d.concept}</text>`;
    s += `<rect x="${x0}" y="${y + 2}" width="${w * d.auroc}" height="15" rx="3" class="${hi ? "bar-hi" : d.auroc >= 0.8 ? "bar-strong" : "bar-weak"}" data-tip="Feature ${d.feature} · “${d.label}” · AUROC ${d.auroc.toFixed(2)}${d.n ? ` · ${d.n} patients with the concept` : ""}"/>`;
    s += `<text x="${x0 + w * d.auroc + 6}" y="${y + 14}" class="svg-val">${d.auroc.toFixed(2)}</text>`;
  });
  el.innerHTML = s + "</svg>";
})();

/* ---------------- 04 · Lens charts ---------------- */
(function () {
  const el = document.getElementById("lens-chart");
  if (!el) return;
  let layer = 0, pos = "pre";
  segmented(document.getElementById("lens-layer"), LENS_TOP100.layers.map((l, i) => ({ v: String(i), label: l })), "0", v => { layer = +v; draw(); });
  segmented(document.getElementById("lens-pos"), [{ v: "pre", label: "Just before the 1st hypothesis" }, { v: "last", label: "Last input token" }], pos, v => { pos = v; draw(); });
  const colors = { neg: "var(--muted)", pre: "var(--m-sw)", post: "var(--m-th)", pos: "var(--m-at)" };
  function draw() {
    const x0 = 250, w = 440, row = 40, top = 30, G = LENS_TOP100.groups;
    let s = `<svg class="svg-hover" viewBox="0 0 760 ${top + G.length * row + 30}" role="img" aria-label="Share of rounds with a cancer word in the lens top-100">`;
    [0, 25, 50, 75, 100].forEach(t => {
      const x = x0 + w * t / 100;
      s += `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${top + G.length * row}" class="svg-grid"/><text x="${x}" y="${top + G.length * row + 18}" text-anchor="middle" class="svg-s">${t}%</text>`;
    });
    G.forEach((g, i) => {
      const v = pos === "pre" ? g.values[layer] : 0, y = top + i * row;
      s += `<text x="${x0 - 12}" y="${y + 17}" text-anchor="end" class="svg-lbl">${g.name}</text>`;
      s += `<rect x="${x0}" y="${y + 3}" width="${Math.max(w * v / 100, 2)}" height="22" rx="4" style="fill:${colors[g.key]}" data-tip="${g.name} · ${LENS_TOP100.layers[layer]} · ${v}% of ${g.rounds} rounds"/>`;
      s += `<text x="${x0 + w * v / 100 + 8}" y="${y + 19}" class="svg-val">${v}%</text>`;
    });
    el.innerHTML = s + "</svg>";
    document.getElementById("lens-note").textContent = pos === "pre"
      ? "Reading position: the model has written only the opening of its JSON answer and is about to name its first hypothesis."
      : "At the last input token no cancer word reached the top-100 in any round: formatting tokens dominate this position.";
    drawAuc();
  }
  function drawAuc() {
    const a = document.getElementById("lens-auc");
    if (!a) return;
    const P = LENS_NAME_AUROC.positions, x0 = 200, w = 480, row = 34, top = 24;
    let s = `<svg class="svg-hover" viewBox="0 0 760 ${top + P.length * row + 28}" role="img" aria-label="Lens AUROC by reading position">`;
    [0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach(t => {
      const x = x0 + w * (t - 0.5) / 0.5;
      s += `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${top + P.length * row}" class="svg-grid"/><text x="${x}" y="${top + P.length * row + 18}" text-anchor="middle" class="svg-s">${t.toFixed(1)}</text>`;
    });
    P.forEach((p, i) => {
      const v = p.values[layer], y = top + i * row + 12, x = x0 + w * (v - 0.5) / 0.5;
      s += `<text x="${x0 - 12}" y="${y + 4}" text-anchor="end" class="svg-lbl">${p.name}</text>`;
      s += `<line x1="${x0}" y1="${y}" x2="${x}" y2="${y}" class="svg-stem"/><circle cx="${x}" cy="${y}" r="7" class="svg-dot" data-tip="${p.name} · ${LENS_NAME_AUROC.layers[layer]} · AUROC ${v.toFixed(2)}"/>`;
      s += `<text x="${x + 14}" y="${y + 4}" class="svg-val">${v.toFixed(2)}</text>`;
    });
    a.innerHTML = s + "</svg>";
  }
  draw();
})();

/* ---------------- E3 · Feature 6324 (4B) ---------------- */
(function () {
  const el = document.getElementById("f6324");
  if (!el) return;
  const data = {
    all:      { label: "All patients",                         a: [38, 2.024], b: [641, 0.652] },
    noterm:   { label: "Explicit oncology words removed",      a: [10, 0.888], b: [388, 0.148] },
    indirect: { label: "No explicit word, indirect cue only",  a: [8, 1.054],  b: [160, 0.271] },
  };
  let k = "all";
  segmented(document.getElementById("f6324-ctl"), Object.entries(data).map(([v, d]) => ({ v, label: d.label })), k, v => { k = v; draw(); });
  function draw() {
    const d = data[k], max = 2.2, x0 = 230, w = 440;
    const bar = (y, [n, v], cls, name) =>
      `<text x="${x0 - 12}" y="${y + 18}" text-anchor="end" class="svg-lbl">${name}</text>` +
      `<rect x="${x0}" y="${y}" width="${w * v / max}" height="26" rx="4" class="${cls}" data-tip="${name}: mean ${v.toFixed(3)} ×10⁻³ (n = ${n})"/>` +
      `<text x="${x0 + w * v / max + 8}" y="${y + 18}" class="svg-val">${v.toFixed(3)}</text>`;
    el.innerHTML = `<svg class="svg-hover" viewBox="0 0 760 110" role="img" aria-label="Mean activation of feature 6324">` +
      bar(10, d.a, "bar-hi", "First diagnosis cancer-related") + bar(56, d.b, "bar-weak", "Other first diagnoses") + "</svg>";
    document.getElementById("f6324-ratio").textContent = `${(d.a[1] / d.b[1]).toFixed(1)}× higher on average`;
  }
  draw();
})();

/* ---------------- E3 · Steering demo (4B) ---------------- */
(function () {
  const root = document.getElementById("steer");
  if (!root) return;
  const R = {
    "0":   ["Baseline (no steering)", "Talks about a fungal infection.", "Cut off at the 128-token limit."],
    "4":   ["+4.0 × feature 49723", "Talks about breast cancer.", "Cut off at the 128-token limit."],
    "5":   ["+5.0 × feature 49723", "Talks about breast cancer.", "Some anatomical wording errors."],
    "6.5": ["+6.5 × feature 49723", "Talks about breast cancer.", "More anatomical wording errors."],
  };
  segmented(root.querySelector("[data-ctl=strength]"), Object.keys(R).map(v => ({ v, label: v === "0" ? "Off" : "+" + v })), "0", draw);
  function draw(v) {
    const [t, topic, note] = R[v || "0"];
    root.querySelector(".steer-out").innerHTML = `<div class="kicker">${t}</div><h4>${topic}</h4><p>${note}</p>`;
    root.querySelector(".steer-out").classList.toggle("on", v && v !== "0");
  }
  draw("0");
})();

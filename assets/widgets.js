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

/* ---------------- 02 · Accuracy bars ---------------- */
const RUN_ORDER = ["all_tests", "thinking", "stepwise", "notes", "chat"];
if (typeof RUNS !== "undefined") Object.entries({ all_tests: "A · All tests at once", thinking: "A + thinking", stepwise: "S · results only", notes: "S · results + notes", chat: "S · results + conversation" })
  .forEach(([k, name]) => { if (RUNS[k]) RUNS[k].name = name; });   // A and S as on the poster
// Same setups with the 88 patients labelled A (diagnosis cannot be known from the record,
// failure-audit recheck of 9 Dec 2026) left out: [patients, Top-1 successes, Top-3 successes].
const RUNS_NO_A = { all_tests: [583, 392, 495], thinking: [582, 371, 479], stepwise: [586, 340, 445], notes: [588, 372, 497], chat: [587, 369, 458] };
(function () {
  const el = document.getElementById("acc-all");
  if (!el) return;
  function draw() {
    const keys = RUN_ORDER, nk = keys.length, name = k => RUNS[k].name;
    const x0 = 210, pw = 250, gap = 64, bh = 20, inner = 4, row = 2 * bh + inner + 20, top = 44, W = x0 + 2 * pw + gap + 60;
    let s = `<svg viewBox="0 0 ${W} ${top + row * nk + 20}" role="img" aria-label="Top-1 and Top-3 success by setup, for all patients and filtered">`;
    [["Top-1", 1, x0], ["Top-3", 2, x0 + pw + gap]].forEach(([title, k, px]) => {
      s += `<text x="${px}" y="22" class="svg-t">${title}</text>`;
      [0, 25, 50, 75, 100].forEach(t => {
        const x = px + pw * t / 100;
        s += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${top + row * nk - 12}" class="svg-grid"/><text x="${x}" y="${top + row * nk + 6}" text-anchor="middle" class="svg-s">${t}${t === 100 ? "%" : ""}</text>`;
      });
      keys.forEach((key, i) => {
        const run = RUNS[key], y = top + i * row;
        const full = [run.n, k === 1 ? run.top1 : run.top3], noA = [RUNS_NO_A[key][0], RUNS_NO_A[key][k]];
        [[full, y, 1, "all patients"], [noA, y + bh + inner, 0.45, "filtered"]].forEach(([[n, c], yy, op, lab]) => {
          const v = 100 * c / n;
          s += `<rect x="${px}" y="${yy}" width="${pw * v / 100}" height="${bh}" rx="4" style="fill:${run.color};fill-opacity:${op}" data-tip="${name(key)} · ${title}, ${lab}: ${fmt(v)}% (${c} of ${n})"/>`;
          s += `<text x="${px + pw * v / 100 + 6}" y="${yy + 15}" class="svg-val">${fmt(v)}</text>`;
        });
      });
    });
    keys.forEach((key, i) => {
      const y = top + i * row;
      s += `<text x="${x0 - 12}" y="${y + 15}" text-anchor="end" class="svg-lbl">${name(key)}</text>`;
      s += `<text x="${x0 - 12}" y="${y + bh + inner + 15}" text-anchor="end" class="svg-s">filtered</text>`;
    });
    el.innerHTML = s + "</svg>";
  }
  draw();
})();

// A against S as on the poster: solid bar = all patients, light top = filtered
(function () {
  const el = document.getElementById("acc-chart");
  if (!el) return;
  const W = 860, H = 400, x0 = 56, y0 = 56, y1 = 350, bw = 104, lo = 0, hi = 100;
  const y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
  const COL = ["var(--m-at)", "var(--m-th)"];
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top-1 and Top-3 accuracy of agent A and agent S, for all patients and filtered">`;
  [["Top-1", 0, 1], ["Top-3", 1, 1], ["Top-1 filtered", 0, .3], ["Top-3 filtered", 1, .3]].forEach(([t, c, op], i) => {
    const x = x0 + 40 + i * 185;
    s += `<rect x="${x}" y="8" width="16" height="16" rx="4" style="fill:${COL[c]};fill-opacity:${op}"/><text x="${x + 24}" y="21" class="svg-lbl">${t}</text>`;
  });
  [0, 25, 50, 75, 100].forEach(t => { s += `<line x1="${x0}" x2="${W - 20}" y1="${y(t)}" y2="${y(t)}" class="svg-grid"/><text x="${x0 - 10}" y="${y(t) + 5}" text-anchor="end" class="svg-s">${t}%</text>`; });
  [["all_tests", "A · All tests at once"], ["chat", "S · Stepwise"]].forEach(([key, name], g) => {
    const run = RUNS[key], F = RUNS_NO_A[key], cx = x0 + (W - 20 - x0) * (g ? .74 : .26);
    [["Top-1", run.top1, F[1]], ["Top-3", run.top3, F[2]]].forEach(([t, c, f], k) => {
      const x = cx + (k ? 8 : -bw - 8), v = 100 * c / run.n, vf = 100 * f / F[0];
      s += `<rect x="${x}" y="${y(vf)}" width="${bw}" height="${y(v) - y(vf)}" style="fill:${COL[k]};fill-opacity:.3" data-tip="${name} · ${t}, filtered: ${fmt(vf)}% (${f} of ${F[0]})"/>`;
      s += `<rect x="${x}" y="${y(v)}" width="${bw}" height="${y1 - y(v)}" style="fill:${COL[k]}" data-tip="${name} · ${t}, all patients: ${fmt(v)}% (${c} of ${run.n})"/>`;
      s += `<text x="${x + bw / 2}" y="${y(vf) - 9}" text-anchor="middle" style="fill:${COL[k]};font-size:18px;font-weight:700">${fmt(vf)}</text>`;
      s += `<text x="${x + bw / 2}" y="${y(v) + 26}" text-anchor="middle" style="fill:#fff;font-size:18px;font-weight:700">${fmt(v)}</text>`;
    });
    s += `<text x="${cx}" y="${y1 + 28}" text-anchor="middle" class="svg-t">${name}</text>`;
  });
  el.innerHTML = s + "</svg>";
})();

/* ---------------- 02 · Rubric distribution ---------------- */
(function () {
  const el = document.getElementById("dist-chart");
  if (!el) return;
  const ctl = document.getElementById("dist-ctl");
  let mode = "top1_dist";
  segmented(ctl, [{ v: "top1_dist", label: "First" }, { v: "best3_dist", label: "Best of top 3" }], mode, v => { mode = v; draw(); });
  function draw() {
    const keys = ["all_tests", "chat"], name = k => k === "chat" ? "S · Stepwise" : RUNS[k].name;   // the two agents on the poster
    const x0 = 250, w = 520, top = 10, row = 42;
    let s = `<svg viewBox="0 0 790 ${top + row * keys.length + 6}" role="img" aria-label="Share of each rubric category per setup">`;
    keys.forEach((key, i) => {
      const run = RUNS[key], d = run[mode], y = top + i * row;
      s += `<text x="${x0 - 12}" y="${y + 18}" text-anchor="end" class="svg-lbl">${name(key)}</text>`;
      let x = x0;
      "FPRU".split("").forEach(c => {
        const ww = w * d[c] / run.n;
        s += `<rect x="${x}" y="${y}" width="${Math.max(ww - 2, 0)}" height="26" rx="3" class="cat-${c}" data-tip="${name(key)} · ${CAT[c]}: ${d[c]} (${pct(d[c], run.n)}%)"/>`;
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
  const opts = RUN_ORDER.map(k => `<option value="${k}">${RUNS[k].name}</option>`).join("");
  selA.innerHTML = opts; selB.innerHTML = opts;
  selA.value = "all_tests"; selB.value = "chat";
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

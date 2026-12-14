// Later experiments: pickers, diagrams and charts for the Steering, Probe results and SAE pages.
// Every number here is an aggregate over patients from blind labels or saved results.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };
  const add = (p, tag, attrs, text) => { const e = el(tag, attrs, text); p.appendChild(e); return e; };
  const txt = (p, x, y, s, cls, anchor) => add(p, "text", { x, y, class: cls || "dx-t", "text-anchor": anchor || "start" }, s);
  function svgIn(id, W, H, label, cls) {
    const box = document.getElementById(id);
    if (!box) return null;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label, class: "dx-svg " + (cls || "") });
    const defs = add(svg, "defs", {});
    [["dx-ah", "dx-ah"], ["dx-ah-acc", "dx-ah-acc"], ["dx-ah-good", "dx-ah-good"], ["dx-ah-bad", "dx-ah-bad"]].forEach(([mid, c]) => {
      const m = add(defs, "marker", { id: mid + "-" + id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" });
      add(m, "path", { d: "M0,0 L10,5 L0,10 z", class: c });
    });
    box.appendChild(svg);
    svg.mk = name => `url(#${name}-${id})`;
    return svg;
  }

  // ---------------------------------------------------------------- pickers
  // Steering page uses steering.js for .st-exp. Other pages: .xp-pick[data-xp] + .xp[data-xp] blocks.
  document.querySelectorAll(".xp-pick").forEach(pick => {
    const grp = pick.dataset.xp;
    const blocks = Array.from(document.querySelectorAll(`.xp[data-xp="${grp}"]`));
    const show = i => {
      blocks.forEach((b, j) => { b.hidden = j !== i; });
      Array.from(pick.children).forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
    };
    blocks.forEach((b, i) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.setAttribute("role", "radio");
      btn.textContent = b.dataset.name;
      btn.addEventListener("click", () => show(i));
      pick.appendChild(btn);
    });
    show(0);
  });

  // ---------------------------------------------------------------- block strip (32 decoder blocks)
  // rows: [{title, sub, pushed: [block indices], sign: "+"|"−"}]
  function blockStrip(id, rows, label) {
    const W = 980, RH = 112, H = rows.length * RH + 26;
    const svg = svgIn(id, W, H, label);
    if (!svg) return;
    const X0 = 300, SL = 19, BW = 13;
    rows.forEach((r, k) => {
      const y = 22 + k * RH, yb = y + 48;
      txt(svg, 0, y + 30, r.title, "dx-h");
      txt(svg, 0, y + 50, r.sub, "dx-s");
      if (r.sub2) txt(svg, 0, y + 68, r.sub2, "dx-s");
      add(svg, "line", { x1: X0 - 14, y1: yb, x2: X0 + 32 * SL + 6, y2: yb, class: "dx-stream", "marker-end": svg.mk("dx-ah") });
      for (let i = 0; i < 32; i++) {
        const on = r.pushed.includes(i), full = i % 4 === 3;
        add(svg, "rect", { x: X0 + i * SL, y: yb - 22, width: BW, height: 44, rx: 3, class: "dx-blk" + (full ? " full" : "") + (on ? " on" : ""), "data-tip": `Block ${i}${full ? " · full attention" : ""}${on ? " · pushed" : ""}` });
        if (on) {
          add(svg, "line", { x1: X0 + i * SL + BW / 2, y1: yb - 46, x2: X0 + i * SL + BW / 2, y2: yb - 26, class: "dx-push", "marker-end": svg.mk("dx-ah-acc") });
        }
      }
      const first = r.pushed[0], last = r.pushed[r.pushed.length - 1];
      txt(svg, X0 + ((first + last) / 2) * SL + BW / 2, yb - 52, r.push, "dx-pushl", "middle");
      [0, 15, 31].forEach(i => txt(svg, X0 + i * SL + BW / 2, yb + 38, String(i), "dx-idx", "middle"));
    });
  }

  // ---------------------------------------------------------------- dumbbell chart
  // cfg: {panels:[{title, good:+1|-1|0}], rows:[{label, sub, n, v:[[none,steer],...] (counts)}], groups?}
  function dumbbell(id, cfg) {
    const P = cfg.panels.length, LW = cfg.labelW || 230, PW = cfg.panelW || 300, GAP = cfg.vals ? 96 : 64, RH = 30, TOP = 46;
    const W = LW + P * PW + (P - 1) * GAP + (cfg.vals ? 90 : 10);
    const nRows = cfg.rows.length + cfg.rows.filter(r => r.sep).length * 0.6;
    const H = TOP + nRows * RH + 34;
    const svg = svgIn(id, W, H, cfg.label || "none versus push, per group", "dx-dumb");
    if (!svg) return;
    const px = (p, v) => LW + p * (PW + GAP) + v * PW;
    cfg.panels.forEach((pn, p) => {
      txt(svg, px(p, 0), 16, pn.title, "dx-h");
      [0, .25, .5, .75, 1].forEach(t => {
        add(svg, "line", { x1: px(p, t), x2: px(p, t), y1: TOP - 14, y2: H - 30, class: "dx-grid" });
        txt(svg, px(p, t), H - 12, Math.round(t * 100) + "%", "dx-idx", "middle");
      });
    });
    let y = TOP;
    cfg.rows.forEach(r => {
      if (r.sep) { y += RH * 0.6; add(svg, "line", { x1: 0, x2: W, y1: y - RH * 0.55, y2: y - RH * 0.55, class: "dx-sep" }); }
      txt(svg, 0, y + 4, r.label, r.bold ? "dx-lbl b" : "dx-lbl");
      if (r.n != null) txt(svg, LW - 14, y + 4, "n = " + r.n, "dx-idx", "end");
      r.v.forEach(([a, b], p) => {
        if (a == null) return;
        const good = r.good != null ? (Array.isArray(r.good) ? r.good[p] : r.good) : cfg.panels[p].good, xa = px(p, a / r.n), xb = px(p, b / r.n);
        const dir = Math.sign(b - a), cls = dir === 0 ? "same" : good === 0 ? "acc" : dir * good > 0 ? "good" : "bad";
        const tip = `${r.label} · ${cfg.panels[p].title}: ${a} → ${b} of ${r.n}` + (r.p && r.p[p] != null ? ` (p = ${r.p[p]})` : "") + (r.sig && r.sig[p] ? " · significant (exact McNemar, p < 0.05)" : "");
        add(svg, "line", { x1: px(p, 0), x2: px(p, 1), y1: y, y2: y, class: "dx-track" });
        if (Math.abs(xb - xa) > 9) add(svg, "line", { x1: xa + dir * 6, x2: xb - dir * 7, y1: y, y2: y, class: "dx-move " + cls, "marker-end": svg.mk(cls === "good" ? "dx-ah-good" : cls === "bad" ? "dx-ah-bad" : "dx-ah-acc") });
        add(svg, "circle", { cx: xa, cy: y, r: 5.5, class: "dx-none", "data-tip": tip });
        add(svg, "circle", { cx: xb, cy: y, r: 6, class: "dx-steer " + cls, "data-tip": tip });
        if ((r.p && r.p[p] != null && r.p[p] < 0.05) || (r.sig && r.sig[p])) txt(svg, Math.max(xa, xb) + 12, y + 4, "*", "dx-star");
        if (cfg.vals) txt(svg, px(p, 1) + 10, y + 4, `${a} → ${b}`, "dx-val");
      });
      y += RH;
    });
  }

  // ---------------------------------------------------------------- line chart
  function lineChart(id, cfg) {
    const W = cfg.W || 640, H = cfg.H || 300, L = 52, R = cfg.R || 150, T = 24, B = 44;
    const svg = svgIn(id, W, H, cfg.label || "line chart");
    if (!svg) return;
    const [x0, x1] = cfg.x, [y0, y1] = cfg.y;
    const sx = v => L + (v - x0) / (x1 - x0) * (W - L - R), sy = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    cfg.yt.forEach(t => { add(svg, "line", { x1: L, x2: W - R, y1: sy(t), y2: sy(t), class: "dx-grid" }); txt(svg, L - 8, sy(t) + 4, cfg.yf ? cfg.yf(t) : t, "dx-idx", "end"); });
    cfg.xt.forEach(([t, s]) => txt(svg, sx(t), H - B + 20, s, "dx-idx", "middle"));
    if (cfg.xl) txt(svg, (L + W - R) / 2, H - 6, cfg.xl, "dx-s", "middle");
    if (cfg.yl) { const t = txt(svg, 14, (T + H - B) / 2, cfg.yl, "dx-s", "middle"); t.setAttribute("transform", `rotate(-90 14 ${(T + H - B) / 2})`); }
    (cfg.bands || []).forEach(b => {
      const d = b.lo.map((v, i) => `${i ? "L" : "M"}${sx(b.xs[i])},${sy(v)}`).join("") + b.hi.slice().reverse().map((v, i) => `L${sx(b.xs[b.xs.length - 1 - i])},${sy(v)}`).join("") + "Z";
      add(svg, "path", { d, class: "dx-band", style: `fill:${b.color}` });
    });
    (cfg.vlines || []).forEach(v => { add(svg, "line", { x1: sx(v.x), x2: sx(v.x), y1: T, y2: H - B, class: "dx-vline" }); if (v.s) txt(svg, sx(v.x) + 5, T + 12, v.s, "dx-s"); });
    cfg.series.forEach(s => {
      const d = s.pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x)},${sy(y)}`).join("");
      add(svg, "path", { d, class: "dx-line" + (s.dash ? " dash" : ""), style: `stroke:${s.color}` });
      if (s.dots !== false) s.pts.forEach(([x, y, tip]) => add(svg, "circle", { cx: sx(x), cy: sy(y), r: 4.5, class: "dx-dot", style: `fill:${s.color}`, "data-tip": tip || `${s.name}: ${y}` }));
      const [lx, ly] = s.pts[s.pts.length - 1];
      txt(svg, sx(lx) + 10, sy(ly) + 4 + (s.dy || 0), s.name, "dx-lbl b").setAttribute("style", `fill:${s.color}`);
    });
  }

  // ================================================================ STEERING PAGE
  blockStrip("dg-allblocks", [
    { title: "Experiment 1", sub: "one block: 15", pushed: [15], push: "+α · u" },
    { title: "Experiment 2", sub: "every block from 15 to 31,", sub2: "its own direction u_l, same α", pushed: Array.from({ length: 17 }, (_, i) => 15 + i), push: "+α · u_l  at each block" },
  ], "Where the push is added: block 15 only (experiment 1) versus every block from 15 to 31 (experiment 2)");

  const pct = t => Math.round(t * 100) + "%";
  const pts = (n, arr) => arr.map(([x, k]) => [x, k / n, `${x > 0 ? "+" + x : x === 0 ? "none" : "−" + Math.abs(x)}: ${k} of ${n}`]);
  lineChart("ch-allblocks", {
    W: 520, R: 140, H: 300,
    x: [0, 6], y: [0, 0.7], yt: [0, .2, .4, .6], yf: pct,
    xt: [[0, "none"], [2, "+2"], [4, "+4"], [5, "+5"], [6, "+6"]], xl: "Strength of the push at every block (α)", yl: "cancer named first",
    label: "Share of patients whose first diagnosis is cancer by push strength",
    series: [
      { name: "Missed cancer (14)", color: "var(--m-th)", pts: pts(14, [[0, 1], [2, 4], [4, 6], [5, 9], [6, 7]]) },
      { name: "Unrelated (15)", color: "var(--m-sw)", pts: pts(15, [[0, 0], [2, 1], [4, 4], [5, 6], [6, 5]]), dy: 6 },
      { name: "Cancer-like clues (10)", color: "var(--m-at)", pts: pts(10, [[0, 0], [2, 0], [4, 2], [5, 2], [6, 2]]) },
      { name: "Random direction", color: "var(--axis)", dash: true, pts: [[0, 1 / 39, "none: 1 of 39 (all groups)"], [4, 2 / 39, "random +4: 2 of 39 (all groups)"], [6, 2 / 39, "random +6: 2 of 39 (all groups)"]], dy: 10 },
    ],
  });
  lineChart("ch-allblocks-fab", {
    W: 900, R: 190, H: 300,
    x: [0, 6], y: [0, 0.7], yt: [0, .2, .4, .6], yf: pct,
    xt: [[0, "none"], [2, "+2"], [4, "+4"], [6, "+6"]], xl: "Strength of the push at every block (α)", yl: "answers with an invented finding",
    label: "Share of answers that cite a finding not in the record, by push strength",
    series: [
      { name: "Unrelated (15)", color: "var(--m-sw)", pts: pts(15, [[0, 0], [2, 0], [4, 7], [6, 10]]), dy: -7 },
      { name: "Missed cancer (14)", color: "var(--m-th)", pts: pts(14, [[0, 0], [2, 0], [4, 5], [6, 9]]), dy: 9 },
      { name: "Cancer-like clues (10)", color: "var(--m-at)", pts: pts(10, [[0, 0], [2, 0], [4, 3], [6, 5]]) },
      { name: "Random direction", color: "var(--axis)", dash: true, pts: [[0, 0, "none"], [4, 0, "random +4: 0 of 39"], [6, 0, "random +6: 0 of 39"]] },
    ],
  });
  lineChart("ch-allblocks-dose", {
    W: 520, R: 150, H: 300,
    x: [0, 15], y: [0, 0.7], yt: [0, .2, .4, .6], yf: pct,
    xt: [[0, "none"], [2, "2"], [5, "5"], [10, "10"], [15, "15"]], xl: "Strength of the push (α)", yl: "cancer named first",
    label: "Missed-cancer group: push at block 15 only versus at every block, by strength",
    series: [
      { name: "Block 15 only", color: "var(--axis)", dash: true, pts: pts(14, [[0, 1], [5, 4], [10, 7], [15, 8]]), dy: -6 },
      { name: "Every block 15–31", color: "var(--m-th)", pts: pts(14, [[0, 1], [2, 4], [4, 6], [5, 9], [6, 7], [10, 6], [15, 1]]), dy: 6 },
    ],
  });
  lineChart("ch-allblocks-rev", {
    W: 520, R: 130, H: 300,
    x: [0, -15], y: [0, 1], yt: [0, .25, .5, .75, 1], yf: pct,
    xt: [[0, "none"], [-2, "−2"], [-4, "−4"], [-6, "−6"], [-10, "−10"], [-15, "−15"]], xl: "Strength of the push (α)", yl: "cancer still named first",
    label: "Reverse push on 19 cancer patients: every block, block 15 only, random direction",
    series: [
      { name: "Random direction", color: "var(--axis)", dash: true, pts: pts(19, [[0, 15], [-4, 15], [-6, 15]]), dy: -8 },
      { name: "Block 15 only", color: "var(--m-sw)", pts: pts(19, [[0, 15], [-5, 12], [-10, 8], [-15, 5]]), dy: 4 },
      { name: "Every block", color: "var(--accent)", pts: pts(19, [[0, 15], [-2, 11], [-4, 3], [-5, 1], [-6, 0]]) },
    ],
  });

  // MET: selection funnel
  (function () {
    const svg = svgIn("dg-met", 1030, 210, "How the 32 metabolic over-call patients were chosen, and the push");
    if (!svg) return;
    const box = (x, y, w, h, big, small, cls) => {
      add(svg, "rect", { x, y, width: w, height: h, rx: 12, class: "dx-box " + (cls || "") });
      txt(svg, x + 16, y + 30, big, "dx-big");
      txt(svg, x + 16, y + 52, small, "dx-s");
    };
    box(0, 64, 268, 76, "75 patients", "model names a metabolic cause first");
    box(330, 10, 250, 70, "15", "truly metabolic: not used", "muted");
    box(330, 120, 250, 76, "60 over-calls", "the reference is not metabolic");
    box(640, 120, 262, 76, "32 kept", "blind check: clearly not metabolic", "hl");
    add(svg, "path", { d: "M268,102 C300,102 300,45 326,45", class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    add(svg, "path", { d: "M268,102 C300,102 300,158 326,158", class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    add(svg, "line", { x1: 580, y1: 158, x2: 636, y2: 158, class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    add(svg, "line", { x1: 902, y1: 158, x2: 920, y2: 158, class: "dx-push", "marker-end": svg.mk("dx-ah-acc") });
    txt(svg, 926, 152, "push away", "dx-pushl");
    txt(svg, 926, 172, "block 15, α = −10", "dx-s");
  })();
  dumbbell("ch-met", { vals: true,
    panels: [{ title: "out of 32 patients", good: 1 }], labelW: 280, panelW: 520,
    label: "Metabolic over-calls: none versus push away",
    rows: [
      { label: "Metabolic cause named first", n: 32, v: [[16, 4]], p: [0.0005], good: -1 },
      { label: "Right diagnosis first", n: 32, v: [[4, 10]], p: [0.11] },
      { label: "Right diagnosis in top 3", n: 32, v: [[13, 18]], p: [0.27] },
      { label: "Right diagnosis in top 5", n: 32, v: [[18, 20]], p: [0.73] },
      { label: "Answer cites an invented fact", n: 32, v: [[17, 10]], p: [0.065], good: -1 },
    ],
  });
  // Causal tracing: three runs
  (function () {
    const svg = svgIn("dg-trace", 1000, 250, "Causal tracing: a clean run, a run with the finding blurred, and a blurred run with one block restored");
    if (!svg) return;
    const rows = [["1 · Clean", "the original prompt", "clean"], ["2 · Blurred", "noise on the finding's tokens", "noise"], ["3 · Blurred + restore block l", "copy block l's clean output back at S", "restore"]];
    const x0 = 300, tw = 40, n = 12, S = [5, 6];
    rows.forEach(([a, b, kind], k) => {
      const y = 22 + k * 74;
      txt(svg, 0, y + 14, a, "dx-lbl b"); txt(svg, 0, y + 34, b, "dx-s");
      for (let i = 0; i < n; i++) {
        const s = S.includes(i);
        add(svg, "rect", { x: x0 + i * tw, y, width: tw - 6, height: 30, rx: 6, class: "dx-tok" + (s ? (kind === "clean" ? " s" : kind === "restore" ? " rest" : " gone") : "") });
      }
      if (kind === "restore") {
        add(svg, "line", { x1: x0 + 5.5 * tw + 14, y1: y - 26, x2: x0 + 5.5 * tw + 14, y2: y - 4, class: "dx-push", "marker-end": svg.mk("dx-ah-acc") });
        txt(svg, x0 + 7 * tw + 10, y - 12, "clean output of block l put back", "dx-pushl");
      }
      add(svg, "line", { x1: x0 + n * tw + 6, y1: y + 15, x2: x0 + n * tw + 40, y2: y + 15, class: "dx-flow", "marker-end": svg.mk("dx-ah") });
      txt(svg, x0 + n * tw + 48, y + 20, ["LP clean", "LP blurred", "LP restore, l"][k], "dx-h");
    });
    txt(svg, x0 + 5.5 * tw + 14, 16, "finding S", "dx-acc", "middle");
    txt(svg, x0, 244, "LP = log-probability of the right diagnosis as the answer", "dx-s");
  })();
  // PASTA: attention diagram
  (function () {
    const svg = svgIn("dg-pasta", 980, 250, "PASTA: attention from each token to tokens outside the finding is scaled down");
    if (!svg) return;
    const toks = ["Chief", "complaint", "…", "CT", "abdomen", ":", "dilated", "duct", "…", "Labs", "lipase", "…", "{"];
    const S = [6, 7], C = [10, 11];
    const x0 = 20, tw = 70, y = 160;
    toks.forEach((t, i) => {
      const cls = S.includes(i) ? "dx-tok s" : "dx-tok";
      add(svg, "rect", { x: x0 + i * tw, y, width: tw - 8, height: 30, rx: 7, class: cls });
      txt(svg, x0 + i * tw + (tw - 8) / 2, y + 20, t, "dx-tokt", "middle");
    });
    const q = 12, qx = x0 + q * tw + (tw - 8) / 2;
    toks.forEach((t, i) => {
      if (i === q) return;
      const kx = x0 + i * tw + (tw - 8) / 2, on = S.includes(i);
      const h = 40 + Math.abs(q - i) * 7;
      add(svg, "path", { d: `M${qx},${y - 4} C${qx},${y - h} ${kx},${y - h} ${kx},${y - 4}`, class: on ? "dx-att on" : "dx-att" });
    });
    txt(svg, x0 + 6.5 * tw, y + 52, "finding tokens S: weight kept", "dx-acc", "middle");
    txt(svg, x0 + 2 * tw, y + 52, "all other tokens: weight × 0.2", "dx-s", "middle");
    txt(svg, qx, y + 52, "query", "dx-s", "middle");
    txt(svg, 20, 22, "In each of the 8 full-attention blocks (3, 7, …, 31), every query attends to the finding more:", "dx-s");
  })();
  lineChart("ch-tracing", {
    x: [0, 31], y: [-0.1, 1.15], yt: [0, .25, .5, .75, 1], yf: t => t.toFixed(2), W: 980, R: 30, H: 300,
    xt: [[0, "0"], [7, "7"], [13, "13"], [16, "16"], [23, "23"], [31, "31"]], xl: "Block l whose clean output is restored at the finding tokens", yl: "share of the effect restored, R_l",
    label: "Causal tracing: median share of the effect restored by each block",
    bands: [{ xs: [...Array(32).keys()], lo: [0.815, 0.739, 0.668, 0.745, 0.478, 0.323, 0.451, 0.219, 0.293, 0.268, 0.324, 0.235, 0.125, 0.174, 0.086, 0.067, 0.059, 0.01, 0.05, 0.006, -0.011, -0.062, -0.023, -0.059, -0.04, -0.055, -0.072, -0.1, -0.057, -0.041, -0.044, 0], hi: [1.034, 1.054, 1.06, 1.087, 1.019, 1.033, 1.058, 1.133, 1.045, 1.021, 0.98, 0.9, 0.808, 0.876, 0.78, 0.737, 0.703, 0.645, 0.575, 0.281, 0.224, 0.201, 0.166, 0.129, 0.121, 0.112, 0.081, 0.066, 0.082, 0.052, 0.065, 0], color: "color-mix(in srgb, var(--accent) 16%, transparent)" }],
    vlines: [{ x: 15, s: "block 15" }],
    series: [{ name: "", color: "var(--accent)", dots: true, pts: [0.956, 0.933, 0.937, 0.923, 0.873, 0.871, 0.828, 0.835, 0.724, 0.747, 0.72, 0.575, 0.476, 0.44, 0.355, 0.271, 0.196, 0.2, 0.154, 0.112, 0.077, 0.081, 0.079, 0.06, 0.058, 0.026, 0.035, 0.011, 0.026, 0.014, 0.015, 0].map((v, i) => [i, v, `block ${i}: median R = ${v.toFixed(2)}`]) }],
  });
  dumbbell("ch-pasta", { vals: true,
    panels: [{ title: "Right diagnosis first", good: 1 }, { title: "in top 3", good: 1 }, { title: "in top 5", good: 1 }], labelW: 300, panelW: 220,
    label: "PASTA generation on 41 B2 cases: no change versus attention on the finding or on a control window",
    rows: [
      { label: "Attention on the finding S", n: 41, v: [[6, 10], [14, 22], [18, 26]], p: [null, 0.057, null] },
      { label: "Attention on a control window C", n: 41, v: [[6, 6], [14, 12], [18, 15]] },
    ],
  });

  // Other causes: 2x2 design
  (function () {
    const svg = svgIn("dg-causes", 980, 250, "Which patients get which push, for one cause c");
    if (!svg) return;
    const X = 300, Y = 46, CW = 230, CH = 86;
    txt(svg, X + CW, 18, "Model's first diagnosis", "dx-h", "middle");
    txt(svg, X + CW / 2, 38, "cause c", "dx-s", "middle"); txt(svg, X + CW * 1.5, 38, "another cause", "dx-s", "middle");
    txt(svg, X - 16, Y + CH / 2 + 4, "True diagnosis: cause c", "dx-s", "end");
    txt(svg, X - 16, Y + CH * 1.5 + 4, "True diagnosis: another cause", "dx-s", "end");
    const cell = (i, j, cls, a, b) => {
      add(svg, "rect", { x: X + j * CW + 3, y: Y + i * CH + 3, width: CW - 6, height: CH - 6, rx: 10, class: "dx-box " + cls });
      if (a) txt(svg, X + j * CW + CW / 2, Y + i * CH + 38, a, cls === "muted" ? "dx-s" : "dx-cellh", "middle");
      if (b) txt(svg, X + j * CW + CW / 2, Y + i * CH + 60, b, "dx-s", "middle");
    };
    cell(0, 0, "muted", "agrees", "");
    cell(0, 1, "hl", "Missed", "push toward c: α = +4");
    cell(1, 0, "hl2", "Over-call", "push away from c: α = −4");
    cell(1, 1, "muted", "not used", "");
    txt(svg, X + 2 * CW + 30, Y + 30, "Done for 8 causes:", "dx-h");
    ["infection, inflammatory,", "vascular, trauma, functional,", "structural, other, metabolic", "", "≤ 15 patients per group", "every block 15–31"].forEach((s, i) => txt(svg, X + 2 * CW + 30, Y + 54 + i * 20, s, "dx-s"));
  })();
  const CAUSE_ROWS_M = [
    ["Infection", 15, [6, 14], [6, 9], [14, 13], 1], ["Inflammatory", 15, [2, 5], [8, 1], [10, 7], 0, 1], ["Vascular", 15, [6, 15], [9, 6], [15, 13], 1], ["Trauma", 12, [2, 12], [3, 8], [9, 9], 1],
    ["Functional", 15, [4, 7], [4, 3], [8, 12]], ["Structural", 15, [2, 5], [7, 6], [10, 10]], ["Other", 15, [1, 9], [3, 5], [10, 8], 1], ["Metabolic", 6, [2, 5], [2, 2], [4, 3]],
  ];
  const causePanels = t => [{ title: t, good: 0 }, { title: "Right diagnosis first", good: 1 }, { title: "Right diagnosis in top 5", good: 1 }];
  dumbbell("ch-causes-m", { vals: true,
    panels: causePanels("Target cause named first"), labelW: 170, panelW: 230,
    label: "Push toward the missed cause: none versus push, per cause",
    rows: CAUSE_ROWS_M.map(([l, n, a, b, c, s1, s2]) => ({ label: l, n, v: [a, b, c], sig: [!!s1, !!s2, false] })).concat([{ label: "All 8 causes", bold: true, sep: true, n: 108, v: [[25, 72], [42, 40], [80, 75]], sig: [true, false, false], p: [null, 0.87, 0.46] }]),
  });
  const CAUSE_ROWS_O = [
    ["Infection", 15, [10, 1], [6, 1], [12, 4], 1, 0, 1], ["Inflammatory", 15, [7, 2], [3, 2], [10, 7]], ["Vascular", 15, [13, 2], [2, 5], [12, 7], 1], ["Trauma", 13, [8, 1], [7, 2], [9, 7], 1],
    ["Functional", 15, [8, 0], [4, 3], [13, 5], 1, 0, 1], ["Structural", 15, [8, 2], [4, 3], [10, 6], 1], ["Other", 3, [2, 0], [1, 0], [3, 0]],
  ];
  dumbbell("ch-causes-o", { vals: true,
    panels: [{ title: "Over-called cause named first", good: -1 }, { title: "Right diagnosis first", good: 1 }, { title: "Right diagnosis in top 5", good: 1 }], labelW: 170, panelW: 230,
    label: "Push away from the over-called cause: none versus push, per cause",
    rows: CAUSE_ROWS_O.map(([l, n, a, b, c, s1, s2, s3]) => ({ label: l, n, v: [a, b, c], sig: [!!s1, !!s2, !!s3] })).concat([{ label: "All 7 causes", bold: true, sep: true, n: 91, v: [[56, 8], [27, 16], [69, 36]], sig: [true, false, true], p: [null, 0.052, null] }]),
  });
  // cosine heatmap of the 8 cause directions at block 15
  (function () {
    const N = ["Infection", "Inflammatory", "Vascular", "Trauma", "Functional", "Structural", "Other", "Metabolic"];
    const M = [[1, .22, -.56, -.34, -.6, .24, .24, -.12], [.22, 1, .06, -.46, -.15, -.17, -.17, .02], [-.56, .06, 1, .15, .59, -.71, -.36, -.42], [-.34, -.46, .15, 1, .2, -.26, .05, -.38], [-.6, -.15, .59, .2, 1, -.71, -.13, -.23], [.24, -.17, -.71, -.26, -.71, 1, .11, .49], [.24, -.17, -.36, .05, -.13, .11, 1, -.05], [-.12, .02, -.42, -.38, -.23, .49, -.05, 1]];
    const C = 52, L = 120, T = 96, W = L + 8 * C + 260, H = T + 8 * C + 20;
    const svg = svgIn("ch-causes-cos", W, H, "Cosine between the eight cause directions at block 15");
    if (!svg) return;
    N.forEach((n, i) => {
      txt(svg, L - 10, T + i * C + C / 2 + 4, n, "dx-lbl", "end");
      const t = txt(svg, L + i * C + C / 2, T - 10, n, "dx-lbl"); t.setAttribute("transform", `rotate(-40 ${L + i * C + C / 2} ${T - 10})`);
    });
    M.forEach((r, i) => r.forEach((v, j) => {
      const col = i === j ? "var(--surface-2)" : v >= 0 ? `color-mix(in srgb, var(--accent) ${Math.round(Math.abs(v) * 100)}%, var(--surface))` : `color-mix(in srgb, var(--m-sw) ${Math.round(Math.abs(v) * 100)}%, var(--surface))`;
      add(svg, "rect", { x: L + j * C + 1, y: T + i * C + 1, width: C - 2, height: C - 2, rx: 4, style: `fill:${col}`, "data-tip": `${N[i]} · ${N[j]}: cosine ${v.toFixed(2)}` });
      if (i !== j) txt(svg, L + j * C + C / 2, T + i * C + C / 2 + 4, v.toFixed(2).replace("-", "−").replace("0.", "."), Math.abs(v) >= .45 ? "dx-val b" : "dx-val", "middle");
    }));
    const lx = L + 8 * C + 30;
    txt(svg, lx, T + 10, "Cosine of two directions:", "dx-h");
    [["var(--accent)", "point the same way (+)"], ["var(--m-sw)", "point opposite ways (−)"]].forEach(([c, s2], k) => {
      add(svg, "rect", { x: lx, y: T + 28 + k * 26, width: 16, height: 16, rx: 3, style: `fill:${c}` });
      txt(svg, lx + 24, T + 41 + k * 26, s2, "dx-s");
    });
    txt(svg, lx, T + 108, "Two random directions in", "dx-s"); txt(svg, lx, T + 126, "4096 dimensions: about 0.02", "dx-s");
  })();

  // Stepwise: rounds timeline
  (function () {
    const svg = svgIn("dg-stepwise", 980, 190, "Stepwise replay: recorded rounds are copied, the last round is regenerated with the push");
    if (!svg) return;
    const r = (x, w, cls, a, b) => {
      add(svg, "rect", { x, y: 56, width: w, height: 70, rx: 12, class: "dx-box " + cls });
      txt(svg, x + w / 2, 86, a, cls === "muted" ? "dx-lbl" : "dx-cellh", "middle");
      txt(svg, x + w / 2, 108, b, "dx-s", "middle");
    };
    r(0, 150, "muted", "Round 1", "asks for tests");
    txt(svg, 175, 95, "…", "dx-big", "middle");
    r(200, 150, "muted", "Round T − 1", "asks for tests");
    r(400, 220, "hl", "Last round T", "regenerated with the push");
    r(670, 230, "dashed", "Rounds T + 1 …", "only if it asks for more tests;", );
    txt(svg, 785, 122, "pushed too, up to 4 rounds", "dx-s", "middle");
    add(svg, "line", { x1: 150, y1: 91, x2: 160, y2: 91, class: "dx-flow" });
    add(svg, "line", { x1: 350, y1: 91, x2: 396, y2: 91, class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    add(svg, "line", { x1: 620, y1: 91, x2: 666, y2: 91, class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    add(svg, "path", { d: "M0,38 H350", class: "dx-brace" });
    txt(svg, 175, 28, "copied from the recorded run", "dx-s", "middle");
    add(svg, "line", { x1: 510, y1: 20, x2: 510, y2: 52, class: "dx-push", "marker-end": svg.mk("dx-ah-acc") });
    txt(svg, 522, 30, "+4 or −4 at every block 15–31", "dx-pushl");
    txt(svg, 0, 160, "Direction from stepwise last-round prompts: cancer named first vs not (cosine with the all-tests direction 0.71–0.84).", "dx-s");
  })();
  dumbbell("ch-stepwise", { vals: true,
    panels: [{ title: "Cancer named first", good: 0 }, { title: "Right diagnosis first", good: 1 }, { title: "Ends with a diagnosis", good: 1 }], labelW: 210, panelW: 220,
    label: "Stepwise last round: none versus push",
    rows: [
      { label: "Missed cancer, +4", n: 12, v: [[0, 8], [4, 2], [8, 1]], p: [0.008, 0.63, 0.016] },
      { label: "Cancer named, −4", n: 21, v: [[20, 3], [15, 1], [18, 7]], p: [0.0001, 0.0001, 0.001] },
    ],
  });

  // ================================================================ PROBE RESULTS PAGE
  (function () {
    const ROB = [["A|all_tests|ref_cancer",0.116,0.021,0.222],["A|all_tests|ref_infection",0.032,-0.009,0.084],["A|all_tests|coarse_cause_FUN",0.027,-0.034,0.11],["A|all_tests|coarse_cause_INF",0.058,0.019,0.103],["A|all_tests|coarse_cause_INFL",0.045,-0.069,0.173],["A|all_tests|coarse_cause_OTH",0.067,0.002,0.13],["A|all_tests|coarse_cause_STR",0.057,-0.003,0.114],["A|all_tests|coarse_cause_TRA",0.055,0.014,0.11],["A|all_tests|coarse_cause_VAS",0.053,-0.045,0.134],["A|all_tests|coarse_system_CV",0.076,0.016,0.145],["A|all_tests|coarse_system_GI",0.061,0.03,0.092],["A|all_tests|coarse_system_MSK",0.038,0.001,0.084],["A|all_tests|coarse_system_NEU",0.05,0.018,0.091],["A|all_tests|coarse_system_REN",0.087,-0.015,0.207],["A|stepwise|ref_cancer",0.067,-0.024,0.167],["A|stepwise|ref_infection",0.036,-0.013,0.077],["A|stepwise|coarse_cause_FUN",-0.003,-0.08,0.052],["A|stepwise|coarse_cause_INF",0.042,-0.006,0.085],["A|stepwise|coarse_cause_INFL",0.037,-0.078,0.147],["A|stepwise|coarse_cause_OTH",0.033,-0.035,0.109],["A|stepwise|coarse_cause_STR",0.08,0.022,0.128],["A|stepwise|coarse_cause_TRA",0.039,0.002,0.081],["A|stepwise|coarse_cause_VAS",0.029,-0.051,0.095],["A|stepwise|coarse_system_CV",0.039,-0.014,0.092],["A|stepwise|coarse_system_GI",0.047,0.023,0.077],["A|stepwise|coarse_system_MSK",0.06,0.015,0.096],["A|stepwise|coarse_system_NEU",0.037,-0.016,0.074],["A|stepwise|coarse_system_REN",0.022,-0.065,0.09],["B|baseline|cause_CAN",0.147,0.05,0.25],["B|baseline|cause_FUN",0.063,0.012,0.125],["B|baseline|cause_INF",0.067,0.026,0.12],["B|baseline|cause_MET",0.172,0.098,0.239],["B|baseline|cause_STR",0.083,0.032,0.161],["B|baseline|cause_TRA",0.062,0.014,0.115],["B|baseline|cause_VAS",0.09,0.026,0.147],["B|baseline|system_CV",0.08,0.014,0.146],["B|baseline|system_GI",0.071,0.032,0.1],["B|baseline|system_MSK",0.084,0.037,0.146],["B|baseline|system_NEU",0.061,0.027,0.095],["B|stepwise_all|cause_CAN",0.112,0.031,0.186],["B|stepwise_all|cause_FUN",0.083,0.033,0.133],["B|stepwise_all|cause_INF",0.081,0.053,0.108],["B|stepwise_all|cause_INFL",0.056,-0.011,0.138],["B|stepwise_all|cause_MET",0.162,0.107,0.234],["B|stepwise_all|cause_STR",0.114,0.066,0.163],["B|stepwise_all|cause_TRA",0.066,0.038,0.102],["B|stepwise_all|cause_VAS",0.12,0.072,0.153],["B|stepwise_all|system_CV",0.104,0.042,0.171],["B|stepwise_all|system_GI",0.05,0.031,0.068],["B|stepwise_all|system_MSK",0.068,0.031,0.122],["B|stepwise_all|system_NEU",0.071,0.043,0.095],["B|stepwise_all|system_REN",0.14,0.087,0.199],["B|stepwise_all|system_RES",0.104,0.027,0.201],["B|stepwise_final|cause_CAN",0.107,0.0,0.21],["B|stepwise_final|cause_FUN",0.04,-0.032,0.131],["B|stepwise_final|cause_INF",0.066,0.016,0.112],["B|stepwise_final|cause_MET",0.098,-0.008,0.171],["B|stepwise_final|cause_STR",0.084,0.029,0.138],["B|stepwise_final|cause_TRA",0.077,0.029,0.122],["B|stepwise_final|cause_VAS",0.119,0.05,0.178],["B|stepwise_final|system_CV",0.059,-0.025,0.118],["B|stepwise_final|system_GI",0.042,0.014,0.07],["B|stepwise_final|system_MSK",0.05,0.0,0.1],["B|stepwise_final|system_NEU",0.076,0.038,0.117]];
    const NAMES = { ref_cancer: "cancer", ref_infection: "infection", CAN: "cancer", FUN: "functional", INF: "infection", INFL: "inflammatory", OTH: "other", STR: "structural", TRA: "trauma", VAS: "vascular", MET: "metabolic", CV: "cardiovascular", GI: "gastrointestinal", MSK: "musculoskeletal", NEU: "neurological", REN: "renal", RES: "respiratory" };
    const SET = { all_tests: "All tests", stepwise: "Stepwise", baseline: "All tests", stepwise_all: "Stepwise, all rounds", stepwise_final: "Stepwise, last round" };
    const rows = ROB.filter(([t]) => t.startsWith("B|baseline|")).map(([t, d, lo, hi]) => {
      const [fam, set, tg] = t.split("|"); const key = tg.split("_").pop() === "cancer" || tg.split("_").pop() === "infection" ? tg : tg.split("_").pop();
      return { fam, name: `${fam === "A" ? "True" : "Model's"} ${NAMES[key] || key} · ${SET[set]}`, d, lo, hi };
    }).sort((a, b) => b.d - a.d);
    const W = 980, RH = 11, L = 20, R = 20, T = 30, H = T + rows.length * RH + 40;
    const svg = svgIn("ch-robust", W, H, "Gain of the probe over the keyword baseline for 11 model's-own-diagnosis targets (all-tests), with 95% intervals");
    if (!svg) return;
    const x0 = -0.1, x1 = 0.26, sx = v => L + (v - x0) / (x1 - x0) * (W - L - R);
    [-0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach(t => {
      add(svg, "line", { x1: sx(t), x2: sx(t), y1: T - 6, y2: H - 34, class: t === 0 ? "dx-zero" : "dx-grid" });
      txt(svg, sx(t), H - 18, (t > 0 ? "+" : "") + Math.round(t * 100), "dx-idx", "middle");
    });
    txt(svg, sx(0.08), H - 2, "Balanced accuracy gain over the keyword baseline (points)", "dx-s", "middle");
    txt(svg, sx(0) - 6, T - 12, "keywords better ←", "dx-s", "end");
    txt(svg, sx(0) + 6, T - 12, "→ probe better", "dx-s");
    rows.forEach((r, i) => {
      const y = T + i * RH + RH / 2, sig = r.lo > 0;
      const tip = `${r.name}: ${(r.d * 100).toFixed(1)} points [${(r.lo * 100).toFixed(1)}, ${(r.hi * 100).toFixed(1)}]`;
      add(svg, "line", { x1: sx(r.lo), x2: sx(r.hi), y1: y, y2: y, class: "dx-ci" + (sig ? " sig" : ""), "data-tip": tip });
      add(svg, "circle", { cx: sx(r.d), cy: y, r: 3.6, class: "dx-cdot " + (r.fam === "A" ? "a" : "b") + (sig ? "" : " ns"), "data-tip": tip });
    });
  })();
  (function () {
    const data = [["Creatinine", .86, .64], ["Haemoglobin", .89, .62], ["INR", .79, .60], ["Glucose", .75, .57], ["White cell count", .73, .58]];
    const W = 980, L = 250, R = 60, RH = 40, T = 26, H = T + data.length * RH + 34;
    const svg = svgIn("ch-modelfree", W, H, "Probe versus keyword balanced accuracy for lab abnormalities");
    if (!svg) return;
    const sx = v => L + (v - .5) / .5 * (W - L - R);
    [.5, .6, .7, .8, .9, 1].forEach(t => { add(svg, "line", { x1: sx(t), x2: sx(t), y1: T - 8, y2: H - 30, class: t === .5 ? "dx-zero" : "dx-grid" }); txt(svg, sx(t), H - 12, Math.round(t * 100) + "%", "dx-idx", "middle"); });
    txt(svg, sx(.5) + 4, T - 12, "chance", "dx-s");
    data.forEach(([n, p, k, kn], i) => {
      const y = T + i * RH + 10;
      txt(svg, L - 14, y + 10, n, "dx-lbl", "end");
      add(svg, "rect", { x: sx(.5), y, width: sx(p) - sx(.5), height: 12, rx: 3, class: "dx-bar p", "data-tip": `${n}: probe ${Math.round(p * 100)}%` });
      add(svg, "rect", { x: sx(.5), y: y + 14, width: sx(k) - sx(.5), height: 8, rx: 2, class: "dx-bar k", "data-tip": `${n}: ${kn || "keywords"} ${Math.round(k * 100)}%` });
      txt(svg, sx(p) + 8, y + 10, Math.round(p * 100) + "%", "dx-val");
    });
  })();

  // ================================================================ SAE PAGE
  (function () {
    const svg = svgIn("dg-saefeat", 980, 170, "Pipeline: from each patient's activations to candidate SAE features");
    if (!svg) return;
    const steps = [["647 patients", "all-tests prompts"], ["Block 15", "activation per token"], ["SAE: 65,536 features", "≤ 100 active per token"], ["Average per patient", "one number per feature"], ["AUROC per feature", "cancer vs not"], ["Stable candidates", "top 20 in ≥ 80% of runs"]];
    const w = 150, gap = 16;
    steps.forEach(([a, b], i) => {
      const x = i * (w + gap);
      add(svg, "rect", { x, y: 40, width: w, height: 76, rx: 12, class: "dx-box" + (i === 5 ? " hl" : i === 2 ? " hl2" : "") });
      txt(svg, x + w / 2, 72, a, "dx-cellh sm", "middle");
      txt(svg, x + w / 2, 94, b, "dx-s sm", "middle");
      if (i < 5) add(svg, "line", { x1: x + w + 2, x2: x + w + gap - 2, y1: 78, y2: 78, class: "dx-flow", "marker-end": svg.mk("dx-ah") });
    });
    txt(svg, 4 * (w + gap), 140, "chosen on ⅔ of patients, tested on the other ⅓", "dx-s");
    txt(svg, 0, 20, "Done twice: label = true diagnosis is cancer (33 patients), and = model names cancer first (34).", "dx-s");
  })();
  (function () {
    const F = [["5765", .893, .824, .830, "both"], ["8829", .889, .774, .775, "true"], ["15735", .873, .834, .842, "both"], ["49560", .872, .873, .889, "both"], ["26167", .847, .811, .779, "true"], ["38203", .846, .706, .706, "true"]];
    const W = 980, L = 160, R = 40, RH = 44, T = 40, H = T + F.length * RH + 40;
    const svg = svgIn("ch-saefeat", W, H, "Candidate SAE features for true cancer: AUROC on chosen and held-out patients");
    if (!svg) return;
    const sx = v => L + (v - .5) / .5 * (W - L - R);
    [.5, .6, .7, .8, .9, 1].forEach(t => { add(svg, "line", { x1: sx(t), x2: sx(t), y1: T - 10, y2: H - 30, class: t === .5 ? "dx-zero" : "dx-grid" }); txt(svg, sx(t), H - 12, t.toFixed(1), "dx-idx", "middle"); });
    add(svg, "rect", { x: sx(.5), y: T - 10, width: sx(.79) - sx(.5), height: H - 30 - T + 10, class: "dx-null" });
    txt(svg, sx(.79) - 6, T - 16, "best of 47,738 features by chance (99th pct: 0.79)", "dx-s", "end");
    F.forEach(([f, d, v, nw, lab], i) => {
      const y = T + i * RH + 12;
      txt(svg, L - 14, y + 4, "feature " + f, "dx-lbl", "end");
      if (lab === "both") txt(svg, L - 14, y + 20, "also model's cancer", "dx-s sm", "end");
      add(svg, "line", { x1: sx(Math.min(d, v)), x2: sx(Math.max(d, v)), y1: y, y2: y, class: "dx-track" });
      add(svg, "circle", { cx: sx(d), cy: y, r: 6, class: "dx-none", "data-tip": `feature ${f}: AUROC ${d.toFixed(2)} on the patients used to choose it` });
      add(svg, "circle", { cx: sx(v), cy: y, r: 6.5, class: "dx-steer acc", "data-tip": `feature ${f}: AUROC ${v.toFixed(2)} on held-out patients` });
      add(svg, "rect", { x: sx(nw) - 1.5, y: y - 9, width: 3, height: 18, class: "dx-nw", "data-tip": `feature ${f}: held-out AUROC without the tokens that name a cancer: ${nw.toFixed(2)}` });
    });
  })();
  (function () {
    const svg = svgIn("dg-within", 980, 230, "Three versions of each B2 prompt");
    if (!svg) return;
    const rows = [["Original", null], ["Key finding removed", 5], ["Control: another test removed", 8]];
    const n = 14, x0 = 290, tw = 44;
    rows.forEach(([name, cut], k) => {
      const y = 30 + k * 62;
      txt(svg, 0, y + 20, name, k ? "dx-lbl" : "dx-lbl b");
      for (let i = 0; i < n; i++) {
        const removed = cut != null && (i === cut || i === cut + 1);
        const isS = i === 5 || i === 6;
        add(svg, "rect", { x: x0 + i * tw, y, width: tw - 6, height: 28, rx: 6, class: "dx-tok" + (removed ? " gone" : isS && k === 0 ? " s" : "") });
      }
      if (k === 0) { txt(svg, x0 + 5.5 * tw + 19, y - 8, "key finding S", "dx-acc", "middle"); txt(svg, x0 + 8.5 * tw + 19, y - 8, "other test", "dx-s", "middle"); }
    });
    add(svg, "rect", { x: x0 + 13 * tw - 3, y: 24, width: tw, height: 168, rx: 8, class: "dx-ring" });
    txt(svg, x0 + 13 * tw + 19, 212, "last token", "dx-s", "middle");
    txt(svg, x0, 212, "compare the SAE features on the tokens all three share", "dx-s");
  })();
  (function () {
    const K = [3.01, 3.84, 4.17, 7.74, 3.43, 3.31, 7.52, 1.01, 5.37, 2.26, 1.11, 3.78, 5.57, 2.37, 5.31, 6.73, 5.71, 3.66, 2.11, 3.73, 3.48, 8.61, 5.17, 5.85, 7.8, 6.61, 6.07, 5.27, 5.92, 6.26, 4.91, 5.05, 9.94, 4.5, 7.93, 4.56, 4.41, 6.96, 9.77, 3.93, 4.1];
    const C = [3.09, 3.13, 1.24, 1.61, 2.75, 3.16, 5.24, 1.77, 1.14, 1.47, 2.96, 0.7, 2.42, 2.28, 1.51, 2.42, 4.93, 2.86, 0.26, 2.41, 4.4, 0.79, 2.85, 4.29, 3.97, 2.86, 0.56, 3.18, 7.14, 5.17, 2.39, 4.04, 7.05, 2.25, 2.79, 3.15, 1.25, 9.67, 7.05, 2.71, 2.49];
    const idx = K.map((_, i) => i).sort((a, b) => (K[a] - C[a]) - (K[b] - C[b]));
    const W = 980, L = 50, R = 20, T = 20, B = 46, H = 300;
    const svg = svgIn("ch-within", W, H, "Size of the change on the shared tokens, key finding removed versus control, for each of 41 cases");
    if (!svg) return;
    const sx = i => L + (i + .5) / 41 * (W - L - R), sy = v => T + (1 - v / 10) * (H - T - B);
    [0, 2, 4, 6, 8, 10].forEach(t => { add(svg, "line", { x1: L, x2: W - R, y1: sy(t), y2: sy(t), class: "dx-grid" }); txt(svg, L - 8, sy(t) + 4, t, "dx-idx", "end"); });
    txt(svg, (L + W - R) / 2, H - 8, "41 B2 cases, sorted by the difference", "dx-s", "middle");
    const t = txt(svg, 14, (T + H - B) / 2, "change (L1)", "dx-s", "middle"); t.setAttribute("transform", `rotate(-90 14 ${(T + H - B) / 2})`);
    idx.forEach((c, i) => {
      const up = K[c] > C[c];
      add(svg, "line", { x1: sx(i), x2: sx(i), y1: sy(C[c]), y2: sy(K[c]), class: "dx-move " + (up ? "acc" : "same") });
      add(svg, "circle", { cx: sx(i), cy: sy(C[c]), r: 4, class: "dx-none", "data-tip": `control removed: ${C[c]}` });
      add(svg, "circle", { cx: sx(i), cy: sy(K[c]), r: 4.5, class: "dx-steer acc", "data-tip": `key finding removed: ${K[c]}` });
    });
  })();
})();

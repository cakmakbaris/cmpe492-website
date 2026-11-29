// Steering page: experiment picker and the two charts. Counts are aggregates from the blind manual labels (29 Nov 2026).
(function () {
  // ---------- experiment picker (one button per .st-exp block) ----------
  const picker = document.getElementById("st-picker");
  const exps = Array.from(document.querySelectorAll(".st-exp"));
  if (picker) {
    exps.forEach((el, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.textContent = el.dataset.name + (el.dataset.date ? " · " + el.dataset.date : "");
      b.addEventListener("click", () => show(i));
      picker.appendChild(b);
    });
  }
  function show(i) {
    exps.forEach((el, j) => { el.hidden = j !== i; });
    Array.from(picker.children).forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
  }
  show(0);

  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function legend(id, items) {
    const box = document.getElementById(id);
    if (box) box.innerHTML = items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");
  }

  // ---------- Chart 1: dose-response ----------
  const GROUPS = [
    { name: "Missed cancer", n: 14, color: "var(--m-th)", pts: [[0, 1], [5, 4], [10, 7], [15, 8]] },
    { name: "Unrelated cases", n: 15, color: "var(--m-sw)", pts: [[0, 0], [10, 3], [15, 3]] },
    { name: "Cancer-like clues", n: 11, color: "var(--m-at)", pts: [[0, 0], [10, 2], [15, 3]] },
  ];
  (function () {
    const box = document.getElementById("st-dose");
    if (!box) return;
    legend("st-dose-legend", GROUPS.slice().reverse().map(g => [g.color, `${g.name} (${g.n})`]));
    const W = 640, H = 290, L = 48, R = 140, T = 14, B = 40;
    const x = d => L + (d / 15) * (W - L - R);
    const y = p => T + (1 - p / 60) * (H - T - B);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Share of first diagnoses that are cancer, by push strength" });
    [0, 20, 40, 60].forEach(p => {
      svg.appendChild(el("line", { x1: L, x2: W - R, y1: y(p), y2: y(p), class: "pr-grid" }));
      svg.appendChild(el("text", { x: L - 8, y: y(p) + 4, "text-anchor": "end", class: "pr-axis" }, p + "%"));
    });
    [[0, "No push"], [5, "+5"], [10, "+10"], [15, "+15"]].forEach(([d, t]) =>
      svg.appendChild(el("text", { x: x(d), y: H - B + 20, "text-anchor": "middle", class: "pr-axis" }, t)));
    svg.appendChild(el("text", { x: (L + W - R) / 2, y: H - 4, "text-anchor": "middle", class: "pr-axis" }, "Strength of the push"));
    const ends = [];
    GROUPS.forEach(g => {
      const pct = g.pts.map(([d, k]) => [d, (100 * k) / g.n, k]);
      // a dose that was not run is bridged with a dashed segment, not a solid one
      for (let i = 1; i < pct.length; i++) {
        const [d0, p0] = pct[i - 1], [d1, p1] = pct[i];
        const a = { x1: x(d0), y1: y(p0), x2: x(d1), y2: y(p1), stroke: g.color, "stroke-width": 2, "stroke-linecap": "round" };
        if (d1 - d0 > 5) a["stroke-dasharray"] = "3 5";
        svg.appendChild(el("line", a));
      }
      pct.forEach(([d, p, k]) => {
        const lab = d === 0 ? "no push" : "+" + d;
        svg.appendChild(el("circle", { cx: x(d), cy: y(p), r: 5, fill: g.color, stroke: "var(--surface)", "stroke-width": 2 }));
        svg.appendChild(el("circle", { cx: x(d), cy: y(p), r: 12, fill: "transparent", "data-tip": `${g.name} · ${lab}: ${k} of ${g.n} (${Math.round(p)}%)` }));
      });
      const last = pct[pct.length - 1];
      ends.push({ g, y: y(last[1]), k: last[2] });
    });
    // direct labels at the line ends, nudged apart
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    ends.forEach(e => {
      const t = el("text", { x: x(15) + 12, y: e.y + 4, class: "pr-lab" });
      t.appendChild(el("tspan", { "font-weight": 700, fill: "var(--ink)" }, `${e.k}/${e.g.n}`));
      t.appendChild(el("tspan", {}, "  " + e.g.name));
      svg.appendChild(t);
    });
    box.appendChild(svg);
  })();

  // ---------- Chart 2: rubric of group 3 by strength ----------
  const CATS = [["F", "Full match", "var(--cF)"], ["P", "Partial match", "var(--cP)"], ["R", "Related", "var(--cR)"], ["U", "Unrelated", "var(--cU)"]];
  const ROWS = [
    { lab: "No push", c: { F: 2, P: 4, R: 5, U: 3 }, top3: 10 },
    { lab: "+5", c: { F: 1, P: 5, R: 5, U: 3 }, top3: 11 },
    { lab: "+10", c: { F: 1, P: 5, R: 7, U: 1 }, top3: 12 },
    { lab: "+15", c: { F: 2, P: 3, R: 8, U: 1 }, top3: 8 },
  ];
  (function () {
    const box = document.getElementById("st-rub");
    if (!box) return;
    legend("st-rub-legend", CATS.map(([k, t, c]) => [c, `${k} · ${t}`]));
    const W = 640, L = 70, R = 130, rowH = 40, barH = 24, T = 26;
    const H = T + ROWS.length * rowH + 4;
    const bw = W - L - R;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Rubric category of the first diagnosis in group 3, by push strength" });
    svg.appendChild(el("text", { x: W - R + 24, y: 14, class: "pr-axis" }, "Right in top 3"));
    ROWS.forEach((r, i) => {
      const yy = T + i * rowH;
      svg.appendChild(el("text", { x: L - 10, y: yy + barH / 2 + 4, "text-anchor": "end", class: "pr-lab" }, r.lab));
      let x0 = L;
      CATS.forEach(([k, t, c]) => {
        const n = r.c[k];
        if (!n) return;
        const w = (n / 14) * bw;
        svg.appendChild(el("rect", { x: x0 + 1, y: yy, width: Math.max(w - 2, 1), height: barH, rx: 4, class: "cat-" + k, "data-tip": `${r.lab}: ${t} ${n} of 14` }));
        if (w > 22) svg.appendChild(el("text", { x: x0 + w / 2, y: yy + barH / 2 + 4, "text-anchor": "middle", class: "pr-val st-inval" + (k === "F" || k === "U" ? " light" : " dark") }, n));
        x0 += w;
      });
      const best = r.top3 === Math.max(...ROWS.map(q => q.top3));
      svg.appendChild(el("text", { x: W - R + 24, y: yy + barH / 2 + 5, class: "pr-lab" + (best ? " main" : "") }, `${r.top3} of 14`));
    });
    box.appendChild(svg);
  })();
})();

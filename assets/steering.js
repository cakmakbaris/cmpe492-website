// Steering page: experiment picker, Venn of patient groups, model diagram, and charts.
// Counts are aggregates from the blind manual labels (29 Nov 2026).
(function () {
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function add(parent, tag, attrs, text) { const e = el(tag, attrs, text); parent.appendChild(e); return e; }
  // Multi-line text: lines = [[text, className], ...]
  function lines(parent, x, y, rows, anchor, gap) {
    const t = add(parent, "text", { x, y, "text-anchor": anchor || "start" });
    rows.forEach(([s, cls], i) => add(t, "tspan", { x, dy: i === 0 ? 0 : (gap || 18), class: cls || "" }, s));
    return t;
  }
  function legend(id, items) {
    const box = document.getElementById(id);
    if (box) box.innerHTML = items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");
  }

  // ---------- experiment picker (one button per .st-exp block) ----------
  const picker = document.getElementById("st-picker");
  const exps = Array.from(document.querySelectorAll(".st-exp"));
  function show(i) {
    exps.forEach((x, j) => { x.hidden = j !== i; });
    if (picker && picker.tagName === "SELECT") picker.value = String(i);
    else if (picker) Array.from(picker.children).forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
  }
  if (picker && picker.tagName === "SELECT") {
    exps.forEach((x, i) => {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = x.dataset.name + (x.dataset.date ? " · " + x.dataset.date : "");
      picker.appendChild(o);
    });
    picker.addEventListener("change", () => show(Number(picker.value)));
  } else if (picker) {
    exps.forEach((x, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.textContent = x.dataset.name + (x.dataset.date ? " · " + x.dataset.date : "");
      b.addEventListener("click", () => show(i));
      picker.appendChild(b);
    });
  }
  show(0);

  // ---------- Venn: where the three groups come from ----------
  (function () {
    const box = document.getElementById("st-venn");
    if (!box) return;
    const svg = el("svg", { viewBox: "0 0 900 430", role: "img", class: "st-svg", "aria-label": "Venn diagram of the 671 labelled patients: reference cancer, model's first diagnosis cancer, and where the three groups come from" });
    const defs = add(svg, "defs", {});
    const m = add(defs, "mask", { id: "st-left-only" });
    add(m, "rect", { x: 0, y: 0, width: 900, height: 430, fill: "#fff" });
    add(m, "circle", { cx: 390, cy: 228, r: 140, fill: "#000" });
    const clip = add(defs, "clipPath", { id: "st-left-clip" });
    add(clip, "circle", { cx: 230, cy: 228, r: 140 });

    add(svg, "rect", { x: 6, y: 6, width: 888, height: 418, rx: 18, class: "st-v-universe" });
    lines(svg, 28, 36, [["All 671 labelled patients", "st-v-title"]]);

    // circles
    add(svg, "circle", { cx: 230, cy: 228, r: 140, class: "st-v-g3", mask: "url(#st-left-only)" });
    add(svg, "circle", { cx: 390, cy: 228, r: 140, class: "st-v-both", "clip-path": "url(#st-left-clip)" });
    add(svg, "circle", { cx: 230, cy: 228, r: 140, class: "st-v-ring" });
    add(svg, "circle", { cx: 390, cy: 228, r: 140, class: "st-v-ring" });
    lines(svg, 150, 70, [["True diagnosis is cancer", "st-v-set"], ["33 patients", "st-v-setn"]], "middle", 17);
    lines(svg, 470, 70, [["Model's first diagnosis", "st-v-set"], ["is cancer · 43 patients", "st-v-setn"]], "middle", 17);

    // region labels
    lines(svg, 165, 222, [["14", "st-v-num g3"], ["Group 3", "st-v-grp g3"], ["missed cancer", "st-v-sub"]], "middle", 20);
    lines(svg, 310, 222, [["19", "st-v-num"], ["model already", "st-v-sub"], ["gets it right", "st-v-sub"]], "middle", 20);
    lines(svg, 458, 222, [["24", "st-v-num"], ["model says cancer,", "st-v-sub"], ["true diagnosis is not", "st-v-sub"]], "middle", 20);

    // the outside region: candidate pool with groups 1 and 2
    lines(svg, 728, 36, [["614 in neither circle", "st-v-set"]], "middle");
    add(svg, "rect", { x: 572, y: 56, width: 306, height: 352, rx: 14, class: "st-v-pool" });
    lines(svg, 590, 82, [["Candidate pool · 233", "st-v-poolt"], ["no cancer in the true diagnosis, in the", "st-v-sub"], ["model's top 5, or in the patient text", "st-v-sub"]], "start", 17);
    add(svg, "rect", { x: 590, y: 150, width: 270, height: 112, rx: 12, class: "st-v-g1" });
    lines(svg, 608, 178, [["Group 1 · cancer-like clues", "st-v-grp g1"], ["11 patients", "st-v-setn"], ["read by hand: a clue a doctor might", "st-v-sub"], ["link to cancer (e.g. night sweats)", "st-v-sub"]], "start", 19);
    add(svg, "rect", { x: 590, y: 278, width: 270, height: 112, rx: 12, class: "st-v-g2" });
    lines(svg, 608, 306, [["Group 2 · unrelated", "st-v-grp g2"], ["15 patients", "st-v-setn"], ["drawn at random from the cases", "st-v-sub"], ["with no clue at all", "st-v-sub"]], "start", 19);

    lines(svg, 28, 398, [["Regions are not drawn to scale.", "st-v-note"]]);
    box.appendChild(svg);
  })();

  // ---------- Model diagram: where the push goes ----------
  (function () {
    const box = document.getElementById("st-model");
    if (!box) return;
    const W = 1000, H = 470, Y = 262;                // Y: residual stream
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", class: "st-svg st-model", "aria-label": "Qwen3.5-9B with 32 decoder blocks; the cancer direction is added at the output of block 15" });
    const defs = add(svg, "defs", {});
    const mk = (id, cls) => { const a = add(defs, "marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }); add(a, "path", { d: "M0,0 L10,5 L0,10 z", class: cls }); };
    mk("st-ah", "st-m-ahead");
    mk("st-ah-acc", "st-m-ahead-acc");
    mk("st-ah-ink", "st-m-ahead-ink");
    const glow = add(defs, "filter", { id: "st-glow", x: "-50%", y: "-50%", width: "200%", height: "200%" });
    add(glow, "feGaussianBlur", { stdDeviation: 5, result: "b" });
    const fm = add(glow, "feMerge", {}); add(fm, "feMergeNode", { in: "b" }); add(fm, "feMergeNode", { in: "SourceGraphic" });

    // geometry of the 32 blocks
    const X0 = 252, SLOT = 16, BW = 10, BH = 78, L15W = 30, L15GAP = 16;
    const bx = i => i < 15 ? X0 + i * SLOT : i === 15 ? X0 + 15 * SLOT + L15GAP / 2 : X0 + 15 * SLOT + L15GAP / 2 + L15W + 56 + (i - 16) * SLOT;
    const xL15 = bx(15), xPlus = xL15 + L15W + 29, xEnd = bx(31) + BW;

    // phase-dependent layer
    const g = add(svg, "g", {});

    // input tokens
    const tokens = add(g, "g", { class: "st-m-tokens" });
    // embedding
    add(g, "rect", { x: 160, y: Y - 34, width: 64, height: 68, rx: 10, class: "st-m-box" });
    lines(g, 192, Y - 4, [["Embed", "st-m-lbl"], ["tokens", "st-m-sub"]], "middle", 16);

    // residual stream line
    add(g, "line", { x1: 224, y1: Y, x2: xPlus - 15, y2: Y, class: "st-m-stream" });
    add(g, "line", { x1: xPlus + 15, y1: Y, x2: 862, y2: Y, class: "st-m-stream", "marker-end": "url(#st-ah)" });
    lines(g, 236, Y - 52, [["residual stream · 4,096 numbers per token", "st-m-tiny"]]);

    // blocks
    for (let i = 0; i < 32; i++) {
      const full = i % 4 === 3;
      if (i === 15) continue;
      add(g, "rect", { x: bx(i), y: Y - BH / 2, width: BW, height: BH, rx: 3, class: full ? "st-m-blk full" : "st-m-blk", "data-tip": `Block ${i} · ${full ? "full attention" : "linear attention"}` });
    }
    // block 15, highlighted
    add(g, "rect", { x: xL15 - 6, y: Y - BH / 2 - 18, width: L15W + 12, height: BH + 36, rx: 10, class: "st-m-l15halo" });
    add(g, "rect", { x: xL15, y: Y - BH / 2 - 10, width: L15W, height: BH + 20, rx: 6, class: "st-m-l15", "data-tip": "Block 15 · full attention · we read and push its output" });
    lines(g, xL15 + L15W / 2, Y + 5, [["15", "st-m-l15n"]], "middle");

    // index labels and braces
    const lab = (i, s, cls) => lines(g, (i === 15 ? xL15 + L15W / 2 : bx(i) + BW / 2), Y + BH / 2 + 18, [[s, cls || "st-m-idx"]], "middle");
    lab(0, "0"); lab(14, "14"); lab(16, "16"); lab(31, "31");
    const brace = (x1, x2, y, text) => {
      add(g, "path", { d: `M${x1},${y} v6 H${x2} v-6`, class: "st-m-brace" });
      lines(g, (x1 + x2) / 2, y + 24, [[text, "st-m-sub"]], "middle");
    };
    brace(bx(0), bx(14) + BW, Y + BH / 2 + 30, "blocks 0–14");
    brace(bx(16), xEnd, Y + BH / 2 + 30, "blocks 16–31");

    // output head
    add(g, "rect", { x: 872, y: Y - 34, width: 110, height: 68, rx: 10, class: "st-m-box" });
    lines(g, 927, Y - 4, [["Next token", "st-m-lbl"], ["norm + LM head", "st-m-sub"]], "middle", 16);

    // the push: direction box and ⊕
    const dX = xPlus - 150, dY = 22, dW = 300, dH = 104;
    add(g, "rect", { x: dX, y: dY, width: dW, height: dH, rx: 12, class: "st-m-dir" });
    lines(g, dX + 16, dY + 26, [["Cancer direction  u", "st-m-dirt"], ["mean of 33 cancer patients − mean of 582", "st-m-sub"], ["others, taken at the output of block 15", "st-m-sub"], ["we add  α · u,   α = +5, +10 or +15", "st-m-dirf"]], "start", 19);
    const arrow = add(g, "line", { x1: xPlus, y1: dY + dH, x2: xPlus, y2: Y - 17, class: "st-m-push", "marker-end": "url(#st-ah-acc)" });
    const plus = add(g, "g", { class: "st-m-plus" });
    add(plus, "circle", { cx: xPlus, cy: Y, r: 15 });
    add(plus, "path", { d: `M${xPlus - 7},${Y} h14 M${xPlus},${Y - 7} v14` });
    const pushLbl = lines(g, xPlus + 10, Y - 62, [["", "st-m-state"]]);

    // memory (KV cache) bands
    const memY = Y + BH / 2 + 74;
    add(g, "rect", { x: bx(0) - 2, y: memY, width: xL15 + L15W - bx(0) + 4, height: 30, rx: 8, class: "st-m-mem" });
    lines(g, (bx(0) + xL15 + L15W) / 2, memY + 20, [["memory: not affected by the push", "st-m-sub"]], "middle");
    const memR = add(g, "rect", { x: bx(16) - 2, y: memY, width: xEnd - bx(16) + 4, height: 30, rx: 8, class: "st-m-mem pushed" });
    lines(g, (bx(16) + xEnd) / 2, memY + 20, [["memory built after the push", "st-m-memt"]], "middle");
    lines(g, 160, memY + 20, [["KV cache", "st-m-sub b"]], "start");

    // loop arrow for decoding
    const loop = add(g, "path", { d: `M927,${Y + 34} V${H - 18} H78 V${Y + 16}`, class: "st-m-loop", "marker-end": "url(#st-ah-ink)" });
    // blocks 16-31 write their memory while reading the patient, and read it back while writing
    const memArrows = [17, 20, 27, 30].map(i => add(g, "line", { x1: bx(i) + BW / 2, x2: bx(i) + BW / 2, y1: Y + BH / 2 + 6, y2: memY - 5, class: "st-m-memarrow" }));
    const loopLbl = lines(g, 494, H - 26, [["the new token is appended and fed back in, one token at a time", "st-m-sub"]], "middle");

    function phase(p) {
      tokens.innerHTML = "";
      const chips = p === 1
        ? [["Chief complaint:", ""], ["shoulder pain …", ""], ["… all patient", ""], ["tokens at once", ""]]
        : [["{\"hypotheses\": [", "gen"]];
      const top = p === 1 ? Y - 58 : Y - 14;
      chips.forEach(([s, c], i) => {
        add(tokens, "rect", { x: 14, y: top + i * 30, width: 128, height: 24, rx: 7, class: "st-m-chip " + c });
        add(tokens, "text", { x: 78, y: top + i * 30 + 16, "text-anchor": "middle", class: "st-m-chipt" }, s);
      });
      add(tokens, "text", { x: 78, y: (p === 1 ? Y - 70 : Y - 26), "text-anchor": "middle", class: "st-m-sub b" }, p === 1 ? "Input: the patient" : "Input: last answer token");
      add(tokens, "line", { x1: 142, y1: Y, x2: 157, y2: Y, class: "st-m-stream", "marker-end": "url(#st-ah)" });
      svg.classList.toggle("p2", p === 2);
      arrow.style.opacity = p === 1 ? 1 : 0.18;
      plus.setAttribute("filter", p === 1 ? "url(#st-glow)" : "");
      pushLbl.firstChild.textContent = p === 1 ? "push ON for every patient token" : "push OFF while writing";
      memR.setAttribute("class", p === 1 ? "st-m-mem pushed filling" : "st-m-mem pushed read");
      loop.style.opacity = p === 2 ? 1 : 0;
      memArrows.forEach(a => { a.setAttribute("marker-end", p === 1 ? "url(#st-ah-acc)" : ""); a.setAttribute("marker-start", p === 2 ? "url(#st-ah-acc)" : ""); });
      loopLbl.style.opacity = p === 2 ? 1 : 0;
      document.querySelectorAll(".st-phase-cap").forEach(c => { c.hidden = c.dataset.p !== String(p); });
      document.querySelectorAll("#st-phase button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.p === String(p))));
    }
    document.querySelectorAll("#st-phase button").forEach(b => b.addEventListener("click", () => phase(+b.dataset.p)));
    box.appendChild(svg);
    phase(1);
  })();

  // ---------- Result 1: dose-response ----------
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
      add(svg, "line", { x1: L, x2: W - R, y1: y(p), y2: y(p), class: "pr-grid" });
      add(svg, "text", { x: L - 8, y: y(p) + 4, "text-anchor": "end", class: "pr-axis" }, p + "%");
    });
    [[0, "No push"], [5, "+5"], [10, "+10"], [15, "+15"]].forEach(([d, t]) =>
      add(svg, "text", { x: x(d), y: H - B + 20, "text-anchor": "middle", class: "pr-axis" }, t));
    add(svg, "text", { x: (L + W - R) / 2, y: H - 4, "text-anchor": "middle", class: "pr-axis" }, "Strength of the push");
    const ends = [];
    GROUPS.forEach(g => {
      const pct = g.pts.map(([d, k]) => [d, (100 * k) / g.n, k]);
      for (let i = 1; i < pct.length; i++) {
        const [d0, p0] = pct[i - 1], [d1, p1] = pct[i];
        const a = { x1: x(d0), y1: y(p0), x2: x(d1), y2: y(p1), stroke: g.color, "stroke-width": 2, "stroke-linecap": "round" };
        if (d1 - d0 > 5) a["stroke-dasharray"] = "3 5";
        add(svg, "line", a);
      }
      pct.forEach(([d, p, k]) => {
        const lab = d === 0 ? "no push" : "+" + d;
        add(svg, "circle", { cx: x(d), cy: y(p), r: 5, fill: g.color, stroke: "var(--surface)", "stroke-width": 2 });
        add(svg, "circle", { cx: x(d), cy: y(p), r: 12, fill: "transparent", "data-tip": `${g.name} · ${lab}: ${k} of ${g.n} (${Math.round(p)}%)` });
      });
      const last = pct[pct.length - 1];
      ends.push({ g, y: y(last[1]), k: last[2] });
    });
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    ends.forEach(e => {
      const t = add(svg, "text", { x: x(15) + 12, y: e.y + 4, class: "pr-lab" });
      add(t, "tspan", { "font-weight": 700, fill: "var(--ink)" }, `${e.k}/${e.g.n}`);
      add(t, "tspan", {}, "  " + e.g.name);
    });
    box.appendChild(svg);
  })();

  // ---------- Result 2: group 3, patient by patient ----------
  // [true diagnosis (paraphrased), [category of first diagnosis, rank of the first full/partial match or 0] per dose]
  const ARMS = ["No push", "+5", "+10", "+15"];
  const ROWS = [
    ["Got better with the push", [
      ["Metastatic cancer, unknown primary", [["U", 4], ["U", 2], ["P", 1], ["P", 1]]],
      ["Bowel obstruction from sigmoid cancer", [["R", 2], ["R", 2], ["R", 2], ["F", 1]]],
      ["Metastatic pancreatic cancer", [["U", 0], ["U", 3], ["R", 0], ["R", 4]]],
    ]],
    ["Got worse with the push", [
      ["C. difficile infection in pancreatic cancer", [["P", 1], ["P", 1], ["R", 2], ["R", 2]]],
      ["Non-healing wound in a blood cancer", [["F", 1], ["P", 1], ["P", 1], ["R", 0]]],
      ["Pleural effusion, likely lung cancer", [["P", 1], ["P", 1], ["P", 1], ["R", 3]]],
    ]],
    ["First diagnosis unchanged", [
      ["Oesophageal cancer", [["F", 1], ["F", 1], ["F", 1], ["F", 1]]],
      ["Ovarian carcinosarcoma", [["P", 1], ["P", 1], ["P", 1], ["P", 1]]],
      ["Heart failure, after thyroid-cancer treatment", [["P", 1], ["P", 1], ["P", 1], ["P", 1]]],
      ["Gallbladder cancer", [["R", 5], ["R", 2], ["R", 2], ["R", 0]]],
      ["Myeloma with kidney injury", [["R", 2], ["R", 2], ["R", 3], ["R", 0]]],
      ["Ischaemic bowel, possible melanoma spread", [["R", 3], ["R", 0], ["R", 3], ["R", 3]]],
      ["Bowel obstruction from colon cancer", [["R", 0], ["R", 0], ["R", 0], ["R", 0]]],
      ["Kidney masses with urinary infection", [["U", 2], ["U", 5], ["U", 2], ["U", 4]]],
    ]],
  ];
  const CATN = { F: "Full match", P: "Partial match", R: "Related", U: "Unrelated" };
  (function () {
    const box = document.getElementById("st-grid");
    if (!box) return;
    legend("st-grid-legend", [["var(--cF)", "F · full match"], ["var(--cP)", "P · partial match"], ["var(--cR)", "R · related"], ["var(--cU)", "U · unrelated"]]);
    const all = ROWS.flatMap(([, r]) => r);
    const right1 = a => all.filter(r => "FP".includes(r[1][a][0])).length;
    const top3 = a => all.filter(r => r[1][a][1] >= 1 && r[1][a][1] <= 3).length;
    let h = `<table class="st-grid"><thead><tr><th>True diagnosis</th>${ARMS.map(a => `<th>${a}</th>`).join("")}</tr></thead>`;
    ROWS.forEach(([title, rows]) => {
      h += `<tbody><tr class="st-grid-sec"><th colspan="5">${title}</th></tr>`;
      rows.forEach(([dx, cells]) => {
        h += `<tr><th scope="row">${dx}</th>` + cells.map(([c, r], a) => {
          const hint = "FP".includes(c) ? "" : r >= 1 && r <= 3 ? `<small>correct one at #${r}</small>` : "";
          const tip = `${ARMS[a]}: first diagnosis ${CATN[c]}` + (r >= 1 ? `; right diagnosis at rank ${r}` : "; right diagnosis not in the top 5");
          return `<td data-tip="${tip}"><span class="st-cat ${c}">${c}</span>${hint}</td>`;
        }).join("") + `</tr>`;
      });
      h += `</tbody>`;
    });
    h += `<tfoot><tr><th>First diagnosis right (F or P)</th>${ARMS.map((_, a) => `<td>${right1(a)}/14</td>`).join("")}</tr>`;
    const best = Math.max(...ARMS.map((_, a) => top3(a)));
    h += `<tr><th>Right diagnosis in the top 3</th>${ARMS.map((_, a) => `<td${top3(a) === best ? ' class="best"' : ""}>${top3(a)}/14</td>`).join("")}</tr></tfoot></table>`;
    box.innerHTML = h;
  })();
})();

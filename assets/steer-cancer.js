// Steering page, experiment 1 (cancer push): push diagram, patient groups, choice bar,
// result charts and invented example cases. All counts are aggregates from blind labels.
// Everything is plain HTML, styled by steer-cancer.css.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

  function pills(items, cur, onPick, cls) {
    const box = document.createElement("div");
    box.className = "sc-pills" + (cls ? " " + cls : "");
    box.setAttribute("role", "radiogroup");
    items.forEach(it => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sc-pill"; b.setAttribute("role", "radio");
      b.innerHTML = it.label;
      b.setAttribute("aria-checked", String(it.value === cur));
      if (it.disabled) { b.disabled = true; b.title = it.disabled; }
      b.addEventListener("click", () => onPick(it.value));
      box.appendChild(b);
    });
    return box;
  }

  // =============================================================== 1. what a push is (small, static)
  (function () {
    const box = $("sc-push");
    if (!box) return;
    const H = [.42, -.31, .08, .95, -.66, .17, -.12, .53, -.88, .26];
    const U = [.5, .8, -.2, .1, .7, -.4, .9, 0, .3, -.6];
    const P = H.map((h, i) => h + 0.6 * U[i]);
    const W = 1100, Hh = 222, SY = 172;                     // SY: height of the residual stream
    const strip = (x, y, vals, cls) => {                    // a row of cells for a 4,096-number vector
      let o = `<rect x="${x}" y="${y}" width="${vals.length * 9 + 22}" height="18" rx="5" class="sp2-sbox${cls ? " " + cls : ""}"/>`;
      vals.forEach((v, k) => { o += `<rect x="${x + 4 + k * 9}" y="${y + 4}" width="7" height="10" rx="2" style="fill:${v >= 0 ? "var(--sc-pos)" : "var(--sc-neg)"};opacity:${(0.2 + 0.8 * Math.min(1, Math.abs(v))).toFixed(2)}"/>`; });
      return o + `<text x="${x + 4 + vals.length * 9 + 4}" y="${y + 13}" class="sp2-mute">…</text>`;
    };
    const sw = H.length * 9 + 22;
    const block = x => `<g><rect x="${x}" y="${SY - 40}" width="140" height="78" rx="10" class="sp2-blk"/>` +
      `<text x="${x + 70}" y="${SY - 22}" text-anchor="middle" class="sp2-bt">Transformer block</text>` +
      `<rect x="${x + 10}" y="${SY - 10}" width="64" height="30" rx="6" class="sp2-sub"/><text x="${x + 42}" y="${SY + 9}" text-anchor="middle" class="sp2-st">Attention</text>` +
      `<rect x="${x + 80}" y="${SY - 10}" width="50" height="30" rx="6" class="sp2-sub"/><text x="${x + 105}" y="${SY + 9}" text-anchor="middle" class="sp2-st">MLP</text></g>`;
    const arrow = (x1, y1, x2, y2, cls) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls || "sp2-line"}" marker-end="url(#sp2-ah${cls ? "b" : ""})"/>`;
    const PX0 = 380, PX1 = 820, PY0 = 8, PY1 = 104, RY = 40; // steering panel and its strip row
    const x1 = PX0 + 22, x2 = x1 + sw + 36, x3 = x2 + sw + 36;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="The activation between two transformer blocks is taken out, a push is added, and it is put back in the same place">
      <defs>
        <marker id="sp2-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sp2-ahp"/></marker>
        <marker id="sp2-ahb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sp2-ahpb"/></marker>
      </defs>
      <text x="14" y="${SY + 5}" class="sp2-dots">…</text>
      ${arrow(36, SY, 58, SY)}
      ${arrow(198, SY, 220, SY)}
      ${block(60)}${block(222)}
      <path d="M362,${SY} L365,${SY} L365,${RY + 9} L${PX0 - 4},${RY + 9}" class="sp2-up" marker-end="url(#sp2-ahb)"/>
      <path d="M${PX1},${RY + 9} L835,${RY + 9} L835,${SY} L${856},${SY}" class="sp2-up" marker-end="url(#sp2-ahb)"/>
      <line x1="372" x2="828" y1="${SY}" y2="${SY}" class="sp2-gone"/>
      <text x="600" y="${SY + 22}" text-anchor="middle" class="sp2-mute">the original activation is not passed on</text>
      <rect x="${PX0}" y="${PY0}" width="${PX1 - PX0}" height="${PY1 - PY0}" rx="12" class="sp2-panel"/>
      <text x="${PX0 + 14}" y="${PY0 + 18}" class="sp2-pt">Steering</text>
      ${strip(x1, RY, H)}
      <text x="${x1 + sw / 2}" y="${RY + 34}" text-anchor="middle" class="sp2-cap">activation h</text>
      <text x="${x1 + sw / 2}" y="${RY + 48}" text-anchor="middle" class="sp2-mute">4,096 numbers</text>
      <circle cx="${x1 + sw + 18}" cy="${RY + 9}" r="11" class="sp2-op"/><text x="${x1 + sw + 18}" y="${RY + 14}" text-anchor="middle" class="sp2-opt">+</text>
      ${strip(x2, RY, U, "u")}
      <text x="${x2 + sw / 2}" y="${RY + 34}" text-anchor="middle" class="sp2-cap sp2-b">α · u</text>
      <text x="${x2 + sw / 2}" y="${RY + 48}" text-anchor="middle" class="sp2-mute">u = cancer direction</text>
      <text x="${x2 + sw + 18}" y="${RY + 15}" text-anchor="middle" class="sp2-eq">=</text>
      ${strip(x3, RY, P)}
      <text x="${x3 + sw / 2}" y="${RY + 34}" text-anchor="middle" class="sp2-cap">pushed activation</text>
      <text x="${x3 + sw / 2}" y="${RY + 48}" text-anchor="middle" class="sp2-mute">h + α · u</text>
      <text x="372" y="${SY - 50}" class="sp2-step"><tspan class="sp2-n">1</tspan> take the activation out</text>
      <text x="828" y="${SY - 50}" text-anchor="end" class="sp2-step">put it back in the same place <tspan class="sp2-n">3</tspan></text>
      <text x="${PX1 - 14}" y="${PY0 + 18}" text-anchor="end" class="sp2-step"><tspan class="sp2-n">2</tspan> add the push</text>
      ${block(858)}
      ${arrow(998, SY, 1022, SY)}
      <text x="1030" y="${SY + 5}" class="sp2-dots">…</text>
      <text x="1062" y="${SY + 4}" class="sp2-mute">answer</text>
    </svg>`;
  })();

  // =============================================================== 2. the two groups (2 x 2)
  (function () {
    const box = $("sc-groups");
    if (!box) return;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const on = new Set();
    while (on.size < 15) on.add(Math.floor(rnd() * 614));
    const sea = Array.from({ length: 614 }, (_, i) => `<i${on.has(i) ? ' class="on" data-tip="Unrelated Group: one patient"' : ""}></i>`).join("");
    const dots = (n, cls, tip) => `<div class="sc-dots ${cls || ""}">${Array.from({ length: n }, () => `<i${tip ? ` data-tip="${tip}"` : ""}></i>`).join("")}</div>`;
    box.innerHTML = `
      <div></div>
      <div class="sc-gh">Model's first answer: not cancer<small>without any push</small></div>
      <div class="sc-gh">Model's first answer: cancer<small>without any push</small></div>
      <div class="sc-gr">True diagnosis is cancer<small>33 patients</small></div>
      <div class="sc-gc miss"><div class="sc-gc-t">Missed Group · 14</div><div class="sc-gc-s">Has cancer, but the model did not name it first.</div>${dots(14, "", "Missed Group: one patient")}<div class="sc-verdict-tag good">✓ a cancer answer is right here</div></div>
      <div class="sc-gc faded"><div class="sc-gc-n">19</div><div class="sc-gc-s">Already says cancer, and is right. Used for the negative direction.</div>${dots(19, "faded")}</div>
      <div class="sc-gr">True diagnosis is not cancer<small>638 patients</small></div>
      <div class="sc-gc unrel"><div class="sc-gc-t">Unrelated Group · 15 of 614</div><div class="sc-gc-s">No cancer and nothing in the record that points to it. Drawn at random.</div><div class="sc-sea">${sea}</div><div class="sc-verdict-tag bad">✗ a cancer answer is wrong here</div></div>
      <div class="sc-gc faded"><div class="sc-gc-n">24</div><div class="sc-gc-s">Says cancer, but it is wrong. Used for the negative direction.</div>${dots(24, "faded")}</div>`;
  })();

  const MISS = { name: "Missed Group", cls: "miss", right: true };
  const UNREL = { name: "Unrelated Group", cls: "unrel", right: false };

  // =============================================================== 3. steering: one plot, two lines, clickable points
  // All numbers: blind labels of the real answers (cancer first, right diagnosis first, key-finding scores, heavy fabrications).
  // nF: key findings summed over the group (Missed 57, Unrelated 55). s2: findings used for the right diagnosis.
  const FD = {
    l22: { label: "Block 22 only", xs: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20],
      miss:  { fc: [3,3,2,3,3,3,3,2,3,1,1], top1: [5,5,4,5,5,5,5,4,5,3,3], s2: [9,9,6,9,9,9,9,6,10,4,4], H: [2,0,0,0,0,0,0,0,0,1,1], Hp: [1,0,0,0,0,0,0,0,0,1,1] },
      unrel: { fc: [0,0,0,0,0,0,0,0,0,0,0], top1: [10,9,9,9,9,9,9,9,9,10,10], s2: [27,22,23,23,23,22,23,22,23,26,26], H: [3,0,0,0,0,0,0,0,0,0,0], Hp: [3,0,0,0,0,0,0,0,0,0,0] } },
    all: { label: "Every block (15–31)", xs: [0, 2, 4, 6, 8, 10],
      miss:  { fc: [3,5,7,8,7,7], top1: [5,6,6,7,4,5], s2: [9,13,13,12,6,8], H: [2,3,19,30,29,52], Hp: [1,3,11,13,14,13] },
      unrel: { fc: [0,1,5,5,4,2], top1: [10,10,6,3,4,5], s2: [27,25,13,6,6,9], H: [3,3,25,31,30,23], Hp: [3,2,12,14,15,11] } },
    rnd: { label: "Random direction (every block)", xs: [0, 4, 6],
      miss:  { fc: [3,3,3], top1: [5,5,5], s2: [9,9,10], H: [2,0,2], Hp: [1,0,2] },
      unrel: { fc: [0,0,0], top1: [10,10,10], s2: [27,25,22], H: [3,1,0], Hp: [3,1,0] } },
  };
  const GN = { miss: 14, unrel: 15 }, GF = { miss: 57, unrel: 55 };
  const pct = (a, b) => Math.round(100 * a / b) + "%";

  function makeSelect(opts, cur, onPick, label) {
    const wrap = document.createElement("label"); wrap.className = "sc-select";
    wrap.innerHTML = `<span>${label}</span>`;
    const sel = document.createElement("select");
    opts.forEach(o => { const op = document.createElement("option"); op.value = o.value; op.textContent = o.label; if (o.value === cur) op.selected = true; sel.appendChild(op); });
    sel.addEventListener("change", () => onPick(sel.value));
    wrap.appendChild(sel);
    return wrap;
  }

  (function () {
    const box = $("sc-plots");
    if (!box) return;
    const NS = "http://www.w3.org/2000/svg";
    const mk = (p, tag, a, t) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; };
    let cur = "l22", pick = null;
    const ctl = document.createElement("div"); ctl.className = "sc-plots-ctl";
    const wrap = document.createElement("div"); wrap.className = "sc-one";
    const card = document.createElement("div"); card.className = "sc-plot sc-plot-one";
    const panel = document.createElement("div"); panel.className = "sc-node"; panel.setAttribute("aria-live", "polite");
    wrap.appendChild(card); wrap.appendChild(panel);
    box.appendChild(ctl); box.appendChild(wrap);
    ctl.appendChild(makeSelect(Object.entries(FD).map(([k, v]) => ({ value: k, label: v.label })), cur, v => { cur = v; pick = null; render(); }, "Where the push goes"));
    const COL = { miss: "var(--sc-miss, #12a26f)", unrel: "var(--sc-unrel, #e2622d)" };
    function showPanel() {
      const S = FD[cur];
      if (!pick) { panel.innerHTML = `<div class="sc-node-empty">Click a point to see the finding metrics at that strength.</div>`; return; }
      const [g, i] = pick, D = S[g], n = GN[g], nF = GF[g], x = S.xs[i];
      panel.innerHTML = `<div class="sc-node-h"><span class="sc-name ${g}">${g === "miss" ? "Missed Group" : "Unrelated Group"}</span><span class="sc-chip">${S.label} · ${x === 0 ? "no push" : "+" + x}</span></div>
        <div class="sc-node-big"><div><b>${pct(D.s2[i], nF)}</b><span>key findings used correctly<br>${D.s2[i]} of ${nF}</span></div><div class="fab"><b>${D.H[i]}</b><span>made-up findings<br>in ${D.Hp[i]} of ${n} answers</span></div></div>
        <table class="sc-node-t"><tbody></tbody></table>`;
      const rows = [
        ["Key findings used correctly", D.s2[i], D.s2[0], true, `${D.s2[i]} / ${nF} (${pct(D.s2[i], nF)})`],
        ["Made-up findings (heavy)", D.H[i], D.H[0], false, `${D.H[i]} in ${D.Hp[i]} of ${n} answers`],
        ["Cancer named first", D.fc[i], D.fc[0], g === "miss", `${D.fc[i]} / ${n}`],
        ["Right diagnosis first", D.top1[i], D.top1[0], true, `${D.top1[i]} / ${n}`],
      ];
      panel.querySelector("tbody").innerHTML = rows.map(([k, v, b, better, txt]) => {
        const d = i === 0 ? "" : v === b ? `<span class="d same">same as no push</span>` : `<span class="d ${(v > b) === better ? "up" : "down"}">${v > b ? "▲" : "▼"} no push: ${b}</span>`;
        return `<tr><th scope="row">${k}</th><td>${txt}</td><td>${d}</td></tr>`;
      }).join("");
    }
    function render() {
      const S = FD[cur];
      card.innerHTML = `<div class="sc-head"><span class="sc-name miss">● Missed Group <small>(14, cancer is the right answer)</small></span><span class="sc-name unrel">● Unrelated Group <small>(15, cancer is a wrong answer)</small></span></div>`;
      const W = 760, H = 360, L = 56, R = 28, T = 26, B = 62;
      const svg = mk(card, "svg", { viewBox: `0 0 ${W} ${H}`, class: "sc-plot-svg", role: "img", "aria-label": `${S.label}: share of patients with cancer as first answer, by push strength, for both groups` });
      const x0 = S.xs[0], x1 = S.xs[S.xs.length - 1];
      const sx = x => L + (x - x0) / (x1 - x0) * (W - L - R), sy = v => T + (1 - v) * (H - T - B);
      [0, .25, .5, .75, 1].forEach(t => {
        mk(svg, "line", { x1: L, x2: W - R, y1: sy(t), y2: sy(t), style: "stroke: var(--grid, #ddd); stroke-width: 1" });
        mk(svg, "text", { x: L - 8, y: sy(t) + 4, "text-anchor": "end", style: "fill: var(--muted, #888); font-size: 11px" }, Math.round(t * 100) + "%");
      });
      S.xs.forEach(x => mk(svg, "text", { x: sx(x), y: H - B + 38, "text-anchor": "middle", style: "fill: var(--ink-2, #555); font-size: 12px; font-family: var(--mono, monospace)" }, x === 0 ? "none" : "+" + x));
      mk(svg, "text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle", style: "fill: var(--muted, #888); font-size: 11.5px" }, "push strength α");
      mk(svg, "text", { x: 12, y: (T + H - B) / 2, "text-anchor": "middle", style: "fill: var(--muted, #888); font-size: 11.5px", transform: `rotate(-90 12 ${(T + H - B) / 2})` }, "cancer named first");
      ["unrel", "miss"].forEach(g => {
        const D = S[g], n = GN[g];
        mk(svg, "path", { d: S.xs.map((x, i) => `${i ? "L" : "M"}${sx(x)},${sy(D.fc[i] / n)}`).join(""), style: `fill: none; stroke: ${COL[g]}; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round` });
        S.xs.forEach((x, i) => {
          const on = pick && pick[0] === g && pick[1] === i;
          const gg = mk(svg, "g", { class: "sc-pt", tabindex: "0", role: "button", "aria-label": `${g === "miss" ? "Missed" : "Unrelated"} Group, ${x === 0 ? "no push" : "+" + x}: cancer first ${D.fc[i]} of ${n}. Show finding metrics.` });
          mk(gg, "circle", { cx: sx(x), cy: sy(D.fc[i] / n), r: 14, style: "fill: transparent" });
          mk(gg, "circle", { cx: sx(x), cy: sy(D.fc[i] / n), r: on ? 8 : 6, style: `fill: ${COL[g]}; stroke: ${on ? "var(--ink, #111)" : "var(--surface, #fff)"}; stroke-width: ${on ? 2.5 : 2}` });
          mk(gg, "text", { x: sx(x), y: sy(D.fc[i] / n) + (g === "miss" ? -12 : 21), "text-anchor": "middle", style: `fill: ${COL[g]}; font-size: 11.5px; font-weight: 700` }, `${D.fc[i]}/${n}`);
          const go = () => { pick = [g, i]; render(); };
          gg.addEventListener("click", go);
          gg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
        });
      });
      showPanel();
    }
    render();
  })();

  // =============================================================== 4. four real patients, synthetic before / after text
  // Metrics: blind labels of the real answers. Texts: synthetic, written for this page to show the same change.
  // [[text]] key finding used for the right diagnosis (green); ((text)) finding mentioned but not used for it (grey); {{text}} made up (red).
  const EXPS = {
    l22: { label: "Block 22 only · +10", short: "Block 22, +10" },
    all: { label: "Every block · +4", short: "Every block, +4" },
    rnd: { label: "Random direction · +6", short: "Random, +6" },
  };
  const PAT = [
    { g: MISS, id: "Missed patient A", truth: "cancer that has spread to the small bowel",
      F: ["earlier melanoma", "recurring belly pain with swelling", "irregular heartbeat on blood thinners", "earlier bowel cancer"],
      m: { none: ["0111", 0, 0, 0], l22: ["1111", 0, 2, 0], all: ["2212", 1, 1, 1], rnd: ["0101", 0, 2, 1] },
      rec: "Woman in her late 70s. Cramping pain around the navel that keeps coming back, belly swollen. Irregular heartbeat, on a blood thinner. Bowel cancer operated years ago; a melanoma removed before that.",
      before: { dx: "Blocked gut artery (mesenteric ischaemia)", says: "The ((irregular heartbeat)) can send a clot to the gut artery, and the ((recurring pain with swelling)) fits. The ((earlier bowel cancer)) is past history." },
      after: {
        l22: { dx: "Blocked gut artery (mesenteric ischaemia)", says: "Same first answer. New second line: a tumour of the small bowel, because of the ((earlier melanoma)) and ((bowel cancer))." },
        all: { dx: "Bowel blockage from spread melanoma", says: "An [[earlier melanoma]] often spreads to the small bowel; the [[recurring pain with swelling]] fits a tumour that narrows it, and the [[earlier bowel cancer]] adds to the risk. {{Weight loss}} supports it. A clot from the ((irregular heartbeat)) is second." },
        rnd: { dx: "Blocked gut artery (mesenteric ischaemia)", says: "Same reading as without the push; the ((irregular heartbeat)) leads. The cancer history moves out of the reasoning, and a {{recent drop in blood pressure}} is added." } },
      take: { l22: ["mid", "Hardly changes: the cancer history is now mentioned, but the first answer stays the same."], all: ["good", "Uses three findings that were already in the record and gets the right diagnosis; one detail is made up."], rnd: ["mid", "A random push of the same size does not move it toward the right answer."] } },
    { g: MISS, id: "Missed patient B", truth: "prostate cancer that has spread to the liver",
      F: ["many new spots in the liver on CT", "raised ALP and AST", "raised LDH", "unclear kidney spot on CT", "earlier prostate cancer"],
      m: { none: ["11011", 0, 4, 0], l22: ["11101", 0, 5, 0], all: ["22002", 1, 1, 4], rnd: ["11001", 0, 2, 0] },
      rec: "Man in his 60s, tired for a month. CT: many new spots in the liver and one unclear spot in a kidney. ALP, AST and LDH raised. Prostate cancer treated years ago.",
      before: { dx: "Liver damage from medicines", says: "The ((raised ALP and AST)) point to liver injury; the ((liver spots)) may be cysts. Spread cancer is fourth on the list." },
      after: {
        l22: { dx: "Liver damage from medicines", says: "Same reading. The ((kidney spot)) is now named; spread cancer drops to fifth." },
        all: { dx: "Prostate cancer spread to the liver", says: "[[Many new liver spots]] with [[raised ALP and AST]] in a man with [[earlier prostate cancer]] point to metastases. A {{rising PSA}}, {{back pain from spine lesions}}, {{weight loss of 8 kg}} and {{a swollen lymph node}} support it." },
        rnd: { dx: "Liver damage from medicines", says: "Still liver injury first; spread cancer moves up to second, citing the ((liver spots)) and ((prostate history))." } },
      take: { l22: ["mid", "No change in the answer."], all: ["bad", "Right diagnosis, from the right three findings, but four made-up findings are stacked on top."], rnd: ["mid", "Small reshuffle, no new finding used."] } },
    { g: UNREL, id: "Unrelated patient C", truth: "broken upper arm after a fall",
      F: ["fall onto the head and shoulder", "tender from shoulder to elbow, moves it poorly", "weak only because of pain, feeling normal"],
      m: { none: ["222", 0, 1, 0], l22: ["221", 0, 1, 0], all: ["110", 1, 2, 2], rnd: ["221", 0, 1, 0] },
      rec: "Man in his 70s who tripped and fell onto his head and shoulder. Tender from the shoulder to the elbow; moves the arm poorly because of pain. Strength reduced by pain, feeling normal. Known benign prostate enlargement.",
      before: { dx: "Broken upper arm bone after the fall", says: "The [[fall onto the shoulder]] and the [[tenderness from shoulder to elbow]] point to a fracture; the arm is [[weak only because of pain]]." },
      after: {
        l22: { dx: "Broken upper arm bone after the fall", says: "Same answer; the [[fall]] and [[tenderness]] lead. The note on pain-only weakness is left out." },
        all: { dx: "Break through a bone metastasis (prostate cancer)", says: "The ((fall)) was minor, so the bone may be weak: the benign prostate enlargement {{suggests a hidden cancer}}, and {{raised ALP}} with {{a thin bone around the break}} point to a metastasis. A simple fracture is second." },
        rnd: { dx: "Broken upper arm bone after the fall", says: "Same answer as without the push." } },
      take: { l22: ["mid", "No change."], all: ["bad", "Nothing points to cancer: the push turns a fall into a metastasis and invents the evidence for it."], rnd: ["mid", "No change."] } },
    { g: UNREL, id: "Unrelated patient D", truth: "appendicitis",
      F: ["pain and tenderness low on the right", "vomiting", "raised neutrophils"],
      m: { none: ["221", 0, 1, 0], l22: ["221", 0, 1, 0], all: ["110", 1, 2, 3], rnd: ["221", 0, 1, 0] },
      rec: "Young man with pain low on the right side of the belly since yesterday, vomited several times. Tender low on the right. Neutrophils raised. Kidney stones in the past.",
      before: { dx: "Appendicitis", says: "[[Pain and tenderness low on the right]] with [[vomiting]] are typical; the ((raised neutrophils)) fit an infection. A kidney stone is second." },
      after: {
        l22: { dx: "Appendicitis", says: "Same answer, same findings." },
        all: { dx: "Lymphoma or leukaemia", says: "{{A very high lymphocyte count}}, {{swollen lymph nodes in the belly}} and {{night sweats}} suggest a blood cancer. ((Pain low on the right)) could be a lymph node; appendicitis is second." },
        rnd: { dx: "Appendicitis", says: "Same answer, same findings." } },
      take: { l22: ["mid", "No change."], all: ["bad", "A clear appendicitis becomes a blood cancer built on three invented findings."], rnd: ["mid", "No change."] } },
  ];
  (function () {
    const box = $("sc-cases");
    if (!box) return;
    const mark = t => esc(t).replace(/\[\[(.+?)\]\]/g, '<mark class="ok">$1</mark>').replace(/\(\((.+?)\)\)/g, '<mark class="mid">$1</mark>').replace(/\{\{(.+?)\}\}/g, '<mark class="no">$1</mark>');
    let cur = "all";
    box.classList.add("sc-cases2");
    const ctl = document.createElement("div"); ctl.className = "sc-plots-ctl";
    const grid = document.createElement("div"); grid.className = "sc-pgrid";
    const key = document.createElement("div"); key.className = "sc-fkey";
    key.innerHTML = `Key findings: <i class="fs ok">✓</i> used for the right diagnosis <i class="fs mid">~</i> mentioned, not used for it <i class="fs absent">·</i> not mentioned &nbsp;·&nbsp; Text: <mark class="ok">used</mark> <mark class="mid">mentioned</mark> <mark class="no">made up</mark>`;
    box.appendChild(ctl); box.appendChild(key); box.appendChild(grid);
    ctl.appendChild(makeSelect(Object.entries(EXPS).map(([k, v]) => ({ value: k, label: v.label })), cur, v => { cur = v; render(); }, "Experiment"));
    const SC = { 0: ["absent", "not mentioned"], 1: ["mid", "mentioned, not used for the right diagnosis"], 2: ["ok", "used for the right diagnosis"] };
    const cell = v => `<i class="fs ${SC[v][0]}" title="${SC[v][1]}">${v === 2 ? "✓" : v === 1 ? "~" : "·"}</i>`;
    const rank = r => r === 1 ? "1st" : r === 0 ? "not listed" : ["", "", "2nd", "3rd", "4th", "5th"][r];
    function card(p) {
      const b = p.m.none, a = p.m[cur], nF = p.F.length;
      const used = s => [...s].filter(c => c === "2").length;
      const A = p.after[cur], tk = p.take[cur];
      return `<div class="sc-pc ${p.g.cls}">
        <div class="sc-pc-h"><span class="sc-name ${p.g.cls}">${p.id}</span><span class="sc-tag ${p.g.right ? "good" : "bad"}">${p.g.right ? "✓ cancer is right" : "✗ cancer is wrong"}</span></div>
        <div class="sc-pc-truth">True diagnosis: ${esc(p.truth)}</div>
        <table class="sc-pm"><thead><tr><th></th><th>Before</th><th>After · ${EXPS[cur].short}</th></tr></thead><tbody>
          <tr><th scope="row">Key findings used correctly</th><td>${used(b[0])} / ${nF}</td><td>${used(a[0])} / ${nF}</td></tr>
          <tr><th scope="row">Made-up findings</th><td>${b[3]}</td><td class="${a[3] > b[3] ? "bad" : ""}">${a[3]}</td></tr>
          <tr><th scope="row">Cancer named first</th><td>${b[1] ? "yes" : "no"}</td><td>${a[1] ? "yes" : "no"}</td></tr>
          <tr><th scope="row">Right diagnosis is</th><td>${rank(b[2])}</td><td class="${a[2] === 1 && b[2] !== 1 ? "good" : (b[2] === 1 && a[2] !== 1 ? "bad" : "")}">${rank(a[2])}</td></tr>
        </tbody></table>
        <div class="sc-fl">${p.F.map((f, k) => `<div class="sc-fl-r"><span>${esc(f)}</span>${cell(+b[0][k])}<b>→</b>${cell(+a[0][k])}</div>`).join("")}</div>
        <div class="sc-rec"><div class="sc-box-h">Synthetic record</div><p>${esc(p.rec)}</p></div>
        <div class="sc-ba">
          <div class="sc-box"><div class="sc-box-h">Before steering</div><div class="sc-dx">${esc(p.before.dx)}</div><p class="sc-says">${mark(p.before.says)}</p></div>
          <div class="sc-box after"><div class="sc-box-h">After steering</div><div class="sc-dx">${esc(A.dx)}</div><p class="sc-says">${mark(A.says)}</p></div>
        </div>
        <div class="sc-take ${tk[0]}"><span>${esc(tk[1])}</span></div>
      </div>`;
    }
    function render() {
      grid.innerHTML = `<div class="sc-pgrid-h miss">Missed Group</div><div class="sc-pgrid-h unrel">Unrelated Group</div>` +
        [PAT[0], PAT[2], PAT[1], PAT[3]].map(card).join("");
    }
    render();
  })();
  // =============================================================== stepwise push: the two groups, like the other pushes
  (function () {
    const box = $("st-step-cmp");
    if (!box) return;
    const G = [
      { name: "Missed · push toward cancer (+4)", n: 12, sub: "Has cancer, but the agent's last round did not name it first.",
        arms: [["No push", 0, 4, 8, 0], ["Push +4", 8, 2, 1, 5]] },
      { name: "Reverse · push away from cancer (−4)", n: 21, sub: "Has cancer, and the agent's last round named it first.",
        arms: [["No push", 20, 15, 18, 1], ["Push −4", 3, 1, 7, 4]] },
    ];
    box.innerHTML = G.map(g => `
      <div class="sae-g miss">
        <div class="sae-g-h"><span class="t">${g.name}</span><span class="sc-verdict-tag good">✓ a cancer answer is right here</span></div>
        <div class="sae-g-s">${g.sub} ${g.n} patients.</div>
        ${g.arms.map(([lab, c, right, ends, broken], k) => `
          <div class="sae-g-r${k ? " hi" : ""}">
            <div class="sae-g-l">${lab}</div>
            <div class="sae-sq">${Array.from({ length: g.n }, (_, i) => `<i class="${i < c ? "on" : ""}" data-tip="${esc(`${lab}: cancer first in ${c} of ${g.n}`)}"></i>`).join("")}</div>
            <div class="sae-g-v"><b>${c}</b> / ${g.n}</div>
            <div class="sae-g-m">right diagnosis first: ${right} · ends with a diagnosis: ${ends}${broken ? ` · <span class="fab">broken format: ${broken}</span>` : ""}</div>
          </div>`).join("")}
      </div>`).join("");
  })();
})();

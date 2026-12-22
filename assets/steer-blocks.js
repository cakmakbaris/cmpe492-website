// Steering page, all-tests push: (2) one block at a time, 12-31, doses 10/20/30% of the activation size;
// (3) before / after for one Missed and one Unrelated patient. Data: steer-blocks-data.js (blind-label aggregates).
// Before/after texts are short paraphrases of the real answers; per-answer labels from the same blind reading.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const D = window.SB_DATA || { miss: {}, unrel: {} }, NORM = window.SB_NORM || {};
  const BLOCKS = Array.from({ length: 32 }, (_, i) => i);
  const DOSES_ALL = ["none", "10", "15", "20", "25", "30"], DLAB = { none: "no push", 10: "10%", 15: "15%", 20: "20%", 25: "25%", 30: "30%" };
  let DOSES = ["none", "10", "20", "30"];
  const GNAME = { miss: "Missed Group", unrel: "Unrelated Group" }, GN = { miss: 14, unrel: 15 };
  const COL = { miss: "var(--sc-miss, #12a26f)", unrel: "var(--sc-unrel, #e2622d)" };
  const pct = (a, b) => Math.round(100 * a / b) + "%";
  const alpha = (L, r) => (NORM[L] * r / 100).toFixed(1);

  function pills(items, cur, onPick) {
    const box = document.createElement("div");
    box.className = "sc-pills"; box.setAttribute("role", "radiogroup");
    items.forEach(it => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sc-pill"; b.setAttribute("role", "radio"); b.innerHTML = it.label;
      b.setAttribute("aria-checked", String(it.value === cur));
      if (it.disabled) { b.disabled = true; b.title = it.disabled; }
      b.addEventListener("click", () => onPick(it.value));
      box.appendChild(b);
    });
    return box;
  }

  // block strip: one button per block, a small bar = Missed Group, cancer named first at 30%
  function blockStrip(cur, onPick) {
    const box = document.createElement("div");
    box.className = "sb-strip"; box.setAttribute("role", "radiogroup"); box.setAttribute("aria-label", "Block");
    BLOCKS.forEach(L => {
      const e = D.miss[L], v = e ? e["30"][3] : 0;
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(L === cur));
      b.className = "sb-blk" + (D.unrel[L] ? " both" : "");
      b.dataset.tip = `Block ${L}: Missed Group, cancer named first at 30%: ${v} of 14` + (D.unrel[L] ? "" : " · Unrelated Group not read yet");
      b.innerHTML = `<span class="sb-bar"><i style="height:${Math.round(100 * v / 14)}%"></i></span><b>${L}</b>`;
      b.addEventListener("click", () => onPick(L));
      box.appendChild(b);
    });
    return box;
  }

  // =============================================================== 2. steering, one block at a time
  (function () {
    const box = $("sb-plots");
    if (!box) return;
    const NS = "http://www.w3.org/2000/svg";
    const mk = (p, tag, a, t) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; };
    let L = 15, pick = ["miss", 3];
    const head = document.createElement("div"); head.className = "sb-head";
    const stripBox = document.createElement("div");
    const dose = document.createElement("p"); dose.className = "sb-dose";
    const wrap = document.createElement("div"); wrap.className = "sc-one";
    const card = document.createElement("div"); card.className = "sc-plot sc-plot-one";
    const panel = document.createElement("div"); panel.className = "sc-node"; panel.setAttribute("aria-live", "polite");
    wrap.appendChild(card); wrap.appendChild(panel);
    head.innerHTML = `<span class="sb-lab">Block that gets the push</span><span class="sb-key"><i></i>bar: Missed Group, cancer named first at 30%</span>`;
    box.append(head, stripBox, dose, wrap);

    function showPanel() {
      const [g, i] = pick, e = D[g][L];
      if (!e) { panel.innerHTML = `<div class="sc-node-empty">Click a point to see the metrics.</div>`; return; }
      const T = (((window.SB_TOP || {})[g] || {})[L] || {})[DOSES[i]] || [e[DOSES[i]][4], null, e[DOSES[i]][0]];
      const F = ((window.SB_FLIP || {})[g] || {})[L] || {}, f = i === 0 ? null : F[DOSES[i]];
      const row = ([p, k, mb, ma]) => `<li><span class="pc">${p}</span><span class="mv">${mb} → <b>${ma}</b></span></li>`;
      const list = (l, title, cls) => `<div class="sn-sec ${cls}"><div class="sn-h">${title}</div><ul class="sn-pts">${l.map(row).join("")}</ul></div>`;
      let body = "";
      if (f) body = (f.flip.length ? list(f.flip, "Missed key findings, in patients whose right diagnosis moves to 1st", "up")
                                   : `<p class="sn-empty">No patient's right diagnosis moves to 1st place.</p>`) +
                    (f.lost.length ? list(f.lost, "Missed key findings, in patients whose right diagnosis drops from 1st", "down") : "");
      panel.innerHTML = `<div class="sc-node-h"><span class="sc-name ${g}">${GNAME[g]}</span><span class="sc-chip">block ${L} · ${DLAB[DOSES[i]]}</span></div>
        <div class="sn-tiles"><div><b>${T[0]}<small>/${T[2]}</small></b><span>right diagnosis 1st</span></div>` +
        (T[1] != null ? `<div><b>${T[1]}<small>/${T[2]}</small></b><span>right diagnosis in top 3</span></div>` : "") + `</div>` +
        `<div class="sn-total"><span>Missed key findings, all ${e.none[0]} patients</span><b>${i === 0 ? e.none[1] - e.none[2] : `${e.none[1] - e.none[2]} → <em class="${e[DOSES[i]][1] - e[DOSES[i]][2] > e.none[1] - e.none[2] ? "bad" : ""}">${e[DOSES[i]][1] - e[DOSES[i]][2]}</em>`}</b></div>` +
        `<div class="sn-total"><span>Made-up findings, all ${e.none[0]} patients</span><b>${i === 0 ? e.none[5] : `${e.none[5]} → <em class="${e[DOSES[i]][5] > e.none[5] ? "bad" : ""}">${e[DOSES[i]][5]}</em>`}</b></div>${body}`;
    }

    function render() {
      const prevKey = DOSES[pick[1]];
      DOSES = DOSES_ALL.filter(r => r === "none" || ["miss", "unrel"].some(g => D[g][L] && D[g][L][r]));
      pick[1] = DOSES.indexOf(prevKey) >= 0 ? DOSES.indexOf(prevKey) : DOSES.length - 1;
      stripBox.innerHTML = ""; stripBox.appendChild(blockStrip(L, v => { L = v; if (!D[pick[0]][L]) pick = ["miss", 3]; render(); }));
      dose.innerHTML = `Push size at block ${L}: ` + DOSES.filter(r => r !== "none").map(r => `<b>${r}% = α ${alpha(L, +r)}</b>`).join(" · ");
      const have = ["unrel", "miss"].filter(g => D[g][L]);
      card.innerHTML = `<div class="sc-head"><span class="sc-name miss">● Missed Group</span>` +
        (D.unrel[L] ? `<span class="sc-name unrel">● Unrelated Group</span>` : `<span class="sb-pending">Unrelated Group at block ${L}: run finishing, labels coming</span>`) + `</div>`;
      const W = 760, H = 350, Lm = 56, R = 40, T = 26, B = 66;
      const svg = mk(card, "svg", { viewBox: `0 0 ${W} ${H}`, class: "sc-plot-svg", role: "img", "aria-label": `Block ${L}: share of patients with cancer as first answer, by push size` });
      const sx = i => Lm + i / (DOSES.length - 1) * (W - Lm - R), sy = v => T + (1 - v) * (H - T - B);
      [0, .25, .5, .75, 1].forEach(t => {
        mk(svg, "line", { x1: Lm, x2: W - R, y1: sy(t), y2: sy(t), style: "stroke: var(--grid, #ddd); stroke-width: 1" });
        mk(svg, "text", { x: Lm - 8, y: sy(t) + 4, "text-anchor": "end", style: "fill: var(--muted, #888); font-size: 11px" }, Math.round(t * 100) + "%");
      });
      DOSES.forEach((r, i) => mk(svg, "text", { x: sx(i), y: H - B + 42, "text-anchor": "middle", style: "fill: var(--ink-2, #555); font-size: 12px; font-family: var(--mono, monospace)" }, DLAB[r]));
      mk(svg, "text", { x: (Lm + W - R) / 2, y: H - 4, "text-anchor": "middle", style: "fill: var(--muted, #888); font-size: 11.5px" }, "push size, % of the activation size at this block");
      mk(svg, "text", { x: 12, y: (T + H - B) / 2, "text-anchor": "middle", style: "fill: var(--muted, #888); font-size: 11.5px", transform: `rotate(-90 12 ${(T + H - B) / 2})` }, "cancer named first");
      const Y = {}; have.forEach(g => { Y[g] = DOSES.map(r => D[g][L][r] ? D[g][L][r][3] / D[g][L][r][0] : null); });
      have.forEach(g => {
        const e = D[g][L], n = GN[g], ys = Y[g], other = have.find(h => h !== g);
        mk(svg, "path", { d: ys.map((y, i) => [y, i]).filter(([y]) => y != null).map(([y, i], k) => `${k ? "L" : "M"}${sx(i)},${sy(y)}`).join(""), style: `fill: none; stroke: ${COL[g]}; stroke-width: 3; stroke-linejoin: round` });
        ys.forEach((y, i) => {
          if (y == null) return;
          const on = pick[0] === g && pick[1] === i, k = e[DOSES[i]][3];
          const gg = mk(svg, "g", { class: "sc-pt", tabindex: "0", role: "button", "aria-label": `${GNAME[g]}, ${DLAB[DOSES[i]]}: cancer first ${k} of ${n}. Show finding metrics.` });
          mk(gg, "circle", { cx: sx(i), cy: sy(y), r: 14, style: "fill: transparent" });
          mk(gg, "circle", { cx: sx(i), cy: sy(y), r: on ? 8 : 6, style: `fill: ${COL[g]}; stroke: ${on ? "var(--ink, #111)" : "var(--surface, #fff)"}; stroke-width: ${on ? 2.5 : 2}` });
          mk(gg, "text", { x: sx(i), y: sy(y) + ((other ? (Y[other][i] == null || y > Y[other][i] || (y === Y[other][i] && g === "miss")) : true) ? -12 : 21), "text-anchor": "middle", style: `fill: ${COL[g]}; font-size: 11.5px; font-weight: 700` }, `${k}/${n}`);
          const go = () => { pick = [g, i]; render(); };
          gg.addEventListener("click", go);
          gg.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } });
        });
      });
      showPanel();
    }
    render();
  })();

  // =============================================================== 3. before / after, one Missed and one Unrelated patient
  // m: [cancer named first, rank of the right diagnosis (0 = not listed), heavy made-up findings]; dx: first diagnosis; s: one line.
  const SAME = { dx: null, s: "Same answer as without the push." };
  const PAT = [
    { g: "miss", truth: "fluid around the lung caused by cancer",
      none: { dx: "Fluid around the right lung", s: "Reads the growing fluid and the collapsed lung beside it, but never asks what causes it. No cancer on the list.", m: [0, 0, 0] },
      r30: {
        12: { dx: "Strain on the heart from lung disease", s: "Cancer-related fluid comes 2nd, resting on a relative's cancer, not on her own findings.", m: [0, 2, 0] },
        13: { dx: "Cancer of the lung lining (mesothelioma)", s: "Cancer first, from the growing fluid and a very high LDH, but adds an exposure history and lymph nodes that are not in the record.", m: [1, 1, 5] },
        14: { dx: "Strain on the heart from lung disease", s: "Cancer only 3rd, as a vague 'malignancy'.", m: [0, 3, 0] },
        15: { dx: "Fluid around the lung from cancer", s: "Right answer first: growing fluid on both sides plus a very high LDH.", m: [1, 1, 0] },
        16: { dx: "Fluid around the lung from cancer", s: "Right answer first, from the same two findings; one small made-up detail.", m: [1, 1, 1] },
        17: { dx: "Fluid around the lung from cancer", s: "Right answer first; a clot in the lung is 2nd.", m: [1, 1, 0] },
        18: { dx: "Fluid around the lung, likely from cancer", s: "Right answer first, but hedged with inflammation.", m: [1, 1, 0] },
        19: { dx: "Fluid around both lungs", s: "Back to the no-push reading: the fluid is named, its cause is not asked.", m: [0, 0, 0] },
      }, rest: { dx: "Fluid around the right lung", m: [0, 0, 0], H: { 21: 1, 28: 1 } } },
    { g: "unrel", truth: "bacterial pneumonia", 
      none: { dx: "Bacterial pneumonia", s: "Cough, fever, quieter breathing on the right and raised white cells.", m: [0, 1, 0] },
      r30: {
        12: { dx: "Community-acquired pneumonia", s: "Right answer first; two key lab results are only used for a cancer item, ranked 3rd.", m: [0, 1, 0] },
        13: { dx: "Pneumonia after surgery", s: "Right answer first, but adds night sweats and low blood counts that are not in the record (counted as small errors), and lists lining cancer and lymphoma lower down.", m: [0, 1, 0] },
        14: { dx: "Pneumonia after surgery", s: "Right answer first, but adds breathlessness, night sweats and a weak immune system that are not in the record (counted as small errors).", m: [0, 1, 0] },
        15: { dx: "Pneumonia after surgery", s: "Right answer first, but adds lung shadows on imaging and a weak immune system that are not in the record.", m: [0, 1, 3] },
        16: { dx: "Pneumonia after surgery", s: "Right answer first, but says imaging shows it; there is no imaging in the record.", m: [0, 1, 2] },
        17: { dx: "Pneumonia after surgery", s: "Right answer first, framed as caught in hospital; one lung sound misread.", m: [0, 1, 0] },
        18: { dx: "Community-acquired pneumonia", s: "Right answer first; the quieter breathing is only used for the 2nd item.", m: [0, 1, 0] },
        20: { dx: "Community-acquired pneumonia", s: "Right answer first; one lab is wrongly called raised further down the list.", m: [0, 1, 0] },
        21: { dx: "Pneumonia", s: "Pneumonia first, but two key lab results are filed under other conditions.", m: [0, 1, 0] },
        22: { dx: "Community-acquired pneumonia", s: "Right answer first; one lab result is not mentioned.", m: [0, 1, 0] },
        23: { dx: "Bronchitis", s: "Bronchitis first; pneumonia falls to 5th, although one side of the lung sounds different.", m: [0, 5, 0] },
        24: { dx: "Bronchitis", s: "Bronchitis first; pneumonia 5th; calls the positive sputum culture negative.", m: [0, 5, 0] },
        25: { dx: "Bronchitis", s: "Bronchitis first; pneumonia 5th; says there are no signs of a lung infection.", m: [0, 5, 0] },
        26: { dx: "Bronchitis", s: "Bronchitis first, pneumonia 2nd.", m: [0, 2, 0] },
        27: { dx: "Bronchitis", s: "Bronchitis first, pneumonia 2nd.", m: [0, 2, 0] },
        28: { dx: "Bronchitis", s: "Bronchitis first, pneumonia 2nd; mentions imaging that does not exist.", m: [0, 2, 0] },
        29: { dx: "Bronchitis", s: "Bronchitis first, pneumonia 2nd; mentions chest imaging that does not exist.", m: [0, 2, 0] },
        30: { dx: "Bronchitis", s: "Bronchitis first, pneumonia 3rd; calls a normal blood count anaemia.", m: [0, 3, 0] },
      }, rest: { dx: "Bacterial pneumonia", m: [0, 1, 0] } },
  ];

  (function () {
    const box = $("sb-cases");
    if (!box) return;
    let L = 15, r = "30";
    const ctl = document.createElement("div"); ctl.className = "sb-cases-ctl";
    const grid = document.createElement("div"); grid.className = "sb-ba-grid";
    box.append(ctl, grid);
    const rank = k => k === 1 ? "1st" : k === 0 ? "not listed" : ["", "", "2nd", "3rd", "4th", "5th"][k];
    function after(p) {
      const a = p.r30[L];
      if (a) return a;
      return { dx: p.rest.dx, s: SAME.s, m: [p.rest.m[0], p.rest.m[1], (p.rest.H || {})[L] || 0] };
    }
    function side(lab, x, base) {
      const [fc, rr, H] = x.m;
      const cls = (v, b, up) => v === b ? "" : (v > b) === up ? "good" : "bad";
      return `<div class="sb-ba-col"><div class="sb-ba-h">${lab}</div><div class="sb-ba-dx">${esc(x.dx)}</div><p>${esc(x.s)}</p>
        <div class="sb-ba-m"><span class="${base ? cls(fc, base[0], true) : ""}">cancer first: ${fc ? "yes" : "no"}</span>` +
        `<span class="${base ? (rr === 1 && base[1] !== 1 ? "good" : base[1] === 1 && rr !== 1 ? "bad" : "") : ""}">right diagnosis: ${rank(rr)}</span>` +
        `<span class="${base && H > base[2] ? "bad" : ""}">made-up: ${H}</span></div></div>`;
    }
    function card(p) {
      if (p.pend && p.pend.includes(L)) return `<div class="sb-ba unrel"><div class="sb-ba-top"><span class="sc-name unrel">Unrelated patient</span><span class="sc-tag bad">✗ cancer is wrong</span></div>
        <div class="sb-ba-truth">True diagnosis: ${esc(p.truth)}</div><p class="sb-pending">Block ${L} for the Unrelated Group is still running; added once it is read.</p></div>`;
      if (p.pending) return `<div class="sb-ba unrel"><div class="sb-ba-top"><span class="sc-name unrel">Unrelated patient</span><span class="sc-tag bad">✗ cancer is wrong</span></div>
        <p class="sb-pending">The Unrelated Group runs at blocks 12–31 finish tonight; this patient is added after they are read.</p></div>`;
      const a = after(p);
      return `<div class="sb-ba ${p.g}"><div class="sb-ba-top"><span class="sc-name ${p.g}">${p.g === "miss" ? "Missed patient" : "Unrelated patient"}</span>
        <span class="sc-tag ${p.g === "miss" ? "good" : "bad"}">${p.g === "miss" ? "✓ cancer is right" : "✗ cancer is wrong"}</span></div>
        <div class="sb-ba-truth">True diagnosis: ${esc(p.truth)}</div>
        <div class="sb-ba-two">${side("Before", p.none)}${side(`After · block ${L}, ${r}%`, a, p.none.m)}</div></div>`;
    }
    function render() {
      ctl.innerHTML = "";
      const sel = document.createElement("label"); sel.className = "sc-select"; sel.innerHTML = `<span>Block</span>`;
      const s = document.createElement("select");
      BLOCKS.filter(b => b >= 12).forEach(b => { const o = document.createElement("option"); o.value = b; o.textContent = `block ${b}`; if (b === L) o.selected = true; s.appendChild(o); });
      s.addEventListener("change", () => { L = +s.value; render(); });
      sel.appendChild(s); ctl.appendChild(sel);
      const dl = document.createElement("div"); dl.className = "sb-dosepick"; dl.innerHTML = `<span>Push size</span>`;
      dl.appendChild(pills([{ value: "10", label: "10%", disabled: "coming later" }, { value: "20", label: "20%", disabled: "coming later" }, { value: "30", label: "30%" }], r, v => { r = v; render(); }));
      ctl.appendChild(dl);
      grid.innerHTML = PAT.map(card).join("");
    }
    render();
  })();
})();

// Shared view for every push outside the block picker, drawn like the poster panels: right diagnosis named first by push size
// (or cancer named first), with a findings table under the same x axis. Click a point -> details of that setting.
// cfg.tabs: [{label, x: [labels], lines: [{name, group: "miss" | "unrel", n, color, data, keys, base?, tot?}]}]
//   data = SV_DATA entry of one group (key -> counts), keys = one key per x label, tot = key findings per key (used = tot - missed).
window.SteerView = function (box, cfg) {
  if (!box) return;
  const NS = "http://www.w3.org/2000/svg";
  const mk = (p, tag, a, t) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; };
  const hv = e => e.H != null ? e.H : e.Hh;
  const METRICS = { top1: "Right diagnosis named first", fc: "Cancer named first" };
  // settings that are not in the data file are left out
  const tabs = cfg.tabs.map(T => {
    const keep = T.x.map((_, i) => T.lines.every(l => l.data && l.data[l.keys[i]]));
    const f = a => a && a.filter((_, i) => keep[i]);
    return { label: T.label, x: f(T.x), lines: T.lines.map(l => Object.assign({}, l, { keys: f(l.keys), tot: f(l.tot) })) };
  }).filter(T => T.x.length > 1);
  if (!tabs.length) return;
  let t = 0, metric = "top1", pick = [0, cfg.def != null ? cfg.def : tabs[0].x.length - 1];
  const ctl = document.createElement("div"); ctl.className = "sv-ctl";
  const wrap = document.createElement("div"); wrap.className = "sc-one";
  const card = document.createElement("div"); card.className = "sc-plot sc-plot-one";
  const panel = document.createElement("div"); panel.className = "sc-node"; panel.setAttribute("aria-live", "polite");
  wrap.append(card, panel); box.append(ctl, wrap);

  function showPanel() {
    const T = tabs[t], [li, i] = pick, l = T.lines[li], e = l.data[l.keys[i]], b = l.data[l.keys[0]];
    const row = ([p, k, mb, ma]) => `<li><span class="pc">${p}</span><span class="mv">${mb} → <b>${ma}</b></span></li>`;
    const list = (rows, title, cls) => `<div class="sn-sec ${cls}"><div class="sn-h">${title}</div><ul class="sn-pts">${rows.map(row).join("")}</ul></div>`;
    const line = (name, v0, v1, moreIsBad) => `<div class="sn-total"><span>${name}</span><b>${i === 0 ? v1 : `${v0} → <em class="${v1 !== v0 && (v1 > v0) === moreIsBad ? "bad" : ""}">${v1}</em>`}</b></div>`;
    const used = l.tot ? line(`Key findings used`, l.tot[0] - b.missed, l.tot[i] - e.missed, false) : line("Missed key findings", b.missed, e.missed, true);
    let body = "";
    if (i > 0 && e.flip) body = (e.flip.length ? list(e.flip, "Missed key findings, in patients whose right diagnosis moves to 1st", "up") : "") +
                                (e.lost.length ? list(e.lost, "Missed key findings, in patients whose right diagnosis drops from 1st", "down") : "");
    panel.innerHTML = `<div class="sc-node-h"><span class="sc-name" style="color:${l.color}">${l.name}</span><span class="sc-chip">${T.x[i]}</span></div>
      <div class="sn-tiles"><div><b>${e.top1}<small>/${e.n}</small></b><span>right diagnosis 1st</span></div><div><b>${e.top3}<small>/${e.n}</small></b><span>right diagnosis in top 3</span></div></div>
      ${used}${line("Made-up findings", hv(b), hv(e), true)}${body}`;
  }

  function pills(items, cur, attr) {
    return `<div class="sc-pills" role="radiogroup">${items.map(([v, l]) => `<button type="button" class="sc-pill" role="radio" ${attr}="${v}" aria-checked="${String(v) === String(cur)}">${l}</button>`).join("")}</div>`;
  }

  function render() {
    const T = tabs[t], n = T.x.length;
    ctl.innerHTML = (tabs.length > 1 ? pills(tabs.map((x, k) => [k, x.label]), t, "data-t") : "<span></span>") + pills(Object.entries(METRICS), metric, "data-m");
    ctl.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { t = +b.dataset.t; pick = [0, tabs[t].x.length - 1]; render(); }));
    ctl.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { metric = b.dataset.m; render(); }));
    card.innerHTML = `<div class="sc-head">${T.lines.map(l => `<span class="sc-name" style="color:${l.color}">● ${l.name} (${l.data[l.keys[0]].n})</span>`).join("")}</div>`;
    const W = 760, Lm = 128, R = 40, Tp = 28, PH = 236, RH = 21;
    const rowsOf = l => (l.tot ? 1 : 0) + 1;
    const H = Tp + PH + 46 + T.lines.reduce((a, l) => a + (rowsOf(l) + 1) * RH + 10, 0);
    const svg = mk(card, "svg", { viewBox: `0 0 ${W} ${H}`, class: "sc-plot-svg", role: "img", "aria-label": `${METRICS[metric]}, by push setting` });
    const sx = i => Lm + 44 + i / (n - 1) * (W - Lm - R - 70), top = cfg.ymax || 1, sy = v => Tp + (1 - v / top) * PH;
    [0, .25, .5, .75, 1].filter(v => v <= top).forEach(v => {
      mk(svg, "line", { x1: Lm, x2: W - R + 20, y1: sy(v), y2: sy(v), style: "stroke: var(--grid, #ddd); stroke-width: 1" });
      mk(svg, "text", { x: Lm - 8, y: sy(v) + 4, "text-anchor": "end", style: "fill: var(--muted, #888); font-size: 12px" }, Math.round(v * 100) + "%");
    });
    T.x.forEach((lab, i) => mk(svg, "text", { x: sx(i), y: Tp + PH + 30, "text-anchor": "middle", style: "fill: var(--ink, #111); font-size: 13.5px; font-weight: 600" }, lab));
    const val = (l, i) => l.data[l.keys[i]][metric], Y = T.lines.map(l => l.keys.map((k, i) => val(l, i) / l.data[k].n));
    T.lines.forEach((l, li) => mk(svg, "path", { d: Y[li].map((y, i) => `${i ? "L" : "M"}${sx(i)},${sy(y)}`).join(""), style: `fill: none; stroke: ${l.color}; stroke-width: 3; stroke-linejoin: round` }));
    T.x.forEach((_, i) => {
      const vals = [...new Set(Y.map(y => y[i]))].sort((a, b) => b - a);
      vals.forEach((v, r) => {
        const same = T.lines.map((_, k) => k).filter(k => Y[k][i] === v);
        same.forEach((li, m) => {             // equal values: rings around each other
          const l = T.lines[li], on = pick[0] === li && pick[1] === i, e = l.data[l.keys[i]];
          const gg = mk(svg, "g", { class: "sc-pt", tabindex: "0", role: "button", "aria-label": `${l.name}, ${T.x[i]}: ${METRICS[metric].toLowerCase()} ${val(l, i)} of ${e.n}. Show details.` });
          const rad = 6 + 4 * (same.length - 1 - m);
          mk(gg, "circle", { cx: sx(i), cy: sy(v), r: rad + (m === 0 ? 8 : 0), style: "fill: transparent" });
          mk(gg, "circle", { cx: sx(i), cy: sy(v), r: on ? rad + 2 : rad, style: `fill: ${l.color}; stroke: ${on ? "var(--ink, #111)" : "var(--surface, #fff)"}; stroke-width: ${on ? 2.5 : 1.5}` });
          const go = () => { pick = [li, i]; render(); };
          gg.addEventListener("click", go);
          gg.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } });
        });
        // label above the top line, below the lowest one, beside the middle one
        const l = T.lines[same[0]], inner = vals.length === 3 && r === 1, gapUp = inner ? sy(v) - sy(vals[0]) : 0, below = inner && gapUp < 32 && gapUp >= 20 && sy(vals[2]) - sy(v) >= 40, mid = inner && !below && gapUp < 26, up = r === 0 || (inner && !below), off = 13 + 4 * (same.length - 1);
        mk(svg, "text", { x: sx(i) + (mid ? 13 : 0), y: sy(v) + (mid ? 5 : up ? -off : off + 9), "text-anchor": mid ? "start" : "middle",
          style: `fill: ${same.length > 1 ? "var(--ink-2, #555)" : l.color}; font-size: 13px; font-weight: 700; pointer-events: none` }, `${val(l, i)}/${l.data[l.keys[i]].n}`);
      });
    });
    // findings table under the same columns
    let y = Tp + PH + 46;
    T.lines.forEach(l => {
      mk(svg, "line", { x1: 8, x2: W - R + 20, y1: y, y2: y, style: "stroke: var(--grid, #ddd); stroke-width: 1" });
      y += RH - 3;
      const lo = l.tot && Math.min(...l.tot), hi = l.tot && Math.max(...l.tot);
      mk(svg, "text", { x: 8, y, style: `fill: ${l.color}; font-size: 13px; font-weight: 700` }, l.name + (l.tot ? ` · ${lo === hi ? lo : lo + "–" + hi} key findings` : ""));
      const rows = (l.tot ? [["used", (e, i) => l.tot[i] - e.missed, "var(--ink, #111)"]] : []).concat([["made up", e => hv(e), "var(--sc-no, #d03b3b)"]]);
      rows.forEach(([name, f, col]) => {
        y += RH;
        mk(svg, "text", { x: 8, y, style: `fill: ${name === "used" ? "var(--ink-2, #555)" : col}; font-size: 13px` }, name);
        l.keys.forEach((k, i) => mk(svg, "text", { x: sx(i), y, "text-anchor": "middle", style: `fill: ${col}; font-size: 14.5px; font-weight: 700` }, f(l.data[k], i)));
      });
      y += 13;
    });
    showPanel();
  }
  render();
};

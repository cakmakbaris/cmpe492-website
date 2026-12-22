// Shared view for the stepwise and SAE pushes, same layout as the all-tests block view:
// chart of "cancer named first" per setup (both groups), click a point -> side panel with right diagnosis 1st / top 3,
// total missed key findings, and per-patient missed key findings for patients whose right diagnosis moves to (or drops from) 1st.
window.SteerView = function (box, cfg) {
  if (!box) return;
  const NS = "http://www.w3.org/2000/svg", D = cfg.data;
  const mk = (p, tag, a, t) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; };
  cfg.series.forEach(S => { S.pts = S.pts.filter(([k]) => D.miss[k] && (S.only || D.unrel[k])); });
  const hv = e => e.H != null ? e.H : e.Hh;
  const GNAME = cfg.names || { miss: "Missed Group", unrel: "Unrelated Group" };
  const COL = { miss: "var(--sc-miss, #12a26f)", unrel: "var(--sc-unrel, #e2622d)" };
  let s = 0, pick = ["miss", cfg.def != null ? cfg.def : cfg.series[0].pts.length - 1];
  const ctl = document.createElement("div");
  const wrap = document.createElement("div"); wrap.className = "sc-one";
  const card = document.createElement("div"); card.className = "sc-plot sc-plot-one";
  const panel = document.createElement("div"); panel.className = "sc-node"; panel.setAttribute("aria-live", "polite");
  wrap.append(card, panel); box.append(ctl, wrap);

  function showPanel() {
    const S = cfg.series[s], [g, i] = pick, [key, lab, bkey] = S.pts[i], e = D[g][key], base = D[g][bkey || S.pts[0][0]];
    const row = ([p, k, mb, ma]) => `<li><span class="pc">${p}</span><span class="mv">${mb} → <b>${ma}</b></span></li>`;
    const list = (l, title, cls) => `<div class="sn-sec ${cls}"><div class="sn-h">${title}</div><ul class="sn-pts">${l.map(row).join("")}</ul></div>`;
    let body = "";
    if (i > 0 && !(e.flip == null)) body = (e.flip.length ? list(e.flip, "Missed key findings, in patients whose right diagnosis moves to 1st", "up")
                                     : `<p class="sn-empty">No patient's right diagnosis moves to 1st place.</p>`) +
                      (e.lost.length ? list(e.lost, "Missed key findings, in patients whose right diagnosis drops from 1st", "down") : "");
    panel.innerHTML = `<div class="sc-node-h"><span class="sc-name ${g}">${GNAME[g]}</span><span class="sc-chip">${lab}</span></div>
      <div class="sn-tiles"><div><b>${e.top1}<small>/${e.n}</small></b><span>right diagnosis 1st</span></div><div><b>${e.top3}<small>/${e.n}</small></b><span>right diagnosis in top 3</span></div></div>
      <div class="sn-total"><span>Missed key findings, all ${e.n} patients</span><b>${(i === 0 && !bkey) ? e.missed : `${base.missed} → <em class="${e.missed > base.missed ? "bad" : ""}">${e.missed}</em>`}</b></div>
      <div class="sn-total"><span>Made-up findings, all ${e.n} patients</span><b>${(i === 0 && !bkey) ? hv(e) : `${hv(base)} → <em class="${hv(e) > hv(base) ? "bad" : ""}">${hv(e)}</em>`}</b></div>${body}`;
  }

  function render() {
    const S = cfg.series[s], P = S.pts, n = P.length;
    ctl.innerHTML = cfg.series.length > 1 ? `<div class="sw-ctl"><div class="sc-pills" role="radiogroup">${cfg.series.map((x, k) =>
      `<button type="button" class="sc-pill" role="radio" data-k="${k}" aria-checked="${k === s}">${x.label}</button>`).join("")}</div></div>` : "";
    ctl.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => { s = +b.dataset.k; pick = ["miss", cfg.series[s].pts.length - 1]; render(); }));
    const G = S.only ? [S.only] : ["unrel", "miss"];   // a series can hold one patient group only
    card.innerHTML = `<div class="sc-head">${["miss", "unrel"].filter(g => G.includes(g)).map(g => `<span class="sc-name ${g}">● ${GNAME[g]}</span>`).join("")}</div>`;
    const W = 760, H = 340, Lm = 56, R = 60, T = 26, B = 64;
    const svg = mk(card, "svg", { viewBox: `0 0 ${W} ${H}`, class: "sc-plot-svg", role: "img", "aria-label": "Cancer named first, by setup" });
    const sx = i => Lm + 20 + i / (n - 1) * (W - Lm - R - 20), sy = v => T + (1 - v) * (H - T - B);
    [0, .25, .5, .75, 1].forEach(t => {
      mk(svg, "line", { x1: Lm, x2: W - R + 20, y1: sy(t), y2: sy(t), style: "stroke: var(--grid, #ddd); stroke-width: 1" });
      mk(svg, "text", { x: Lm - 8, y: sy(t) + 4, "text-anchor": "end", style: "fill: var(--muted, #888); font-size: 11px" }, Math.round(t * 100) + "%");
    });
    P.forEach(([, lab], i) => mk(svg, "text", { x: sx(i), y: H - B + 46, "text-anchor": "middle", style: "fill: var(--ink-2, #555); font-size: 12.5px; font-weight: 600" }, lab));
    mk(svg, "text", { x: 12, y: (T + H - B) / 2, "text-anchor": "middle", style: "fill: var(--muted, #888); font-size: 11.5px", transform: `rotate(-90 12 ${(T + H - B) / 2})` }, "cancer named first");
    const Y = {}; G.forEach(g => { Y[g] = P.map(([k]) => D[g][k].fc / D[g][k].n); });
    G.forEach(g => {
      const other = g === "miss" ? "unrel" : "miss";
      if (!cfg.noline) mk(svg, "path", { d: Y[g].map((y, i) => `${i ? "L" : "M"}${sx(i)},${sy(y)}`).join(""), style: `fill: none; stroke: ${COL[g]}; stroke-width: 3; stroke-linejoin: round` });
      Y[g].forEach((y, i) => {
        const on = pick[0] === g && pick[1] === i, e = D[g][P[i][0]];
        const gg = mk(svg, "g", { class: "sc-pt", tabindex: "0", role: "button", "aria-label": `${GNAME[g]}, ${P[i][1]}: cancer first ${e.fc} of ${e.n}. Show metrics.` });
        mk(gg, "circle", { cx: sx(i), cy: sy(y), r: 14, style: "fill: transparent" });
        mk(gg, "circle", { cx: sx(i), cy: sy(y), r: on ? 8 : 6, style: `fill: ${COL[g]}; stroke: ${on ? "var(--ink, #111)" : "var(--surface, #fff)"}; stroke-width: ${on ? 2.5 : 2}` });
        mk(gg, "text", { x: sx(i), y: sy(y) + ((!Y[other] || y > Y[other][i] || (y === Y[other][i] && g === "miss")) ? -12 : 21), "text-anchor": "middle", style: `fill: ${COL[g]}; font-size: 11.5px; font-weight: 700` }, `${e.fc}/${e.n}`);
        const go = () => { pick = [g, i]; render(); };
        gg.addEventListener("click", go);
        gg.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } });
      });
    });
    showPanel();
  }
  render();
};

// The poster's "Correlation or Causation?" row on the probe page: probe against baselines, cancer probe by layer,
// and the same push at layer 15 and layer 24. Data: probe-layers.js and steer-blocks-data.js (aggregates only).
(function () {
  const box = document.getElementById("pp-row");
  if (!box || typeof PROBE_LAYERS === "undefined" || !window.SB_DATA) return;
  const rec = (axis, cat) => PROBE_LAYERS.find(r => r.exp === "B" && r.run === "baseline" && r.axis === axis && r.category === cat);
  const r1 = v => (100 * v).toFixed(1);
  const can = rec("cause", "CAN"), at = L => can.layers.indexOf(L);
  const W = 400, H = 300, l = 46, rt = 14, t = 26, b = 44;
  const txt = (x, y, s, st, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" style="${st}">${s}</text>`;
  const MUT = "fill:var(--muted);font-size:12px", INK = "fill:var(--ink);font-size:13px;font-weight:600";
  const axis = (lo, hi, step, y) => { let s = ""; for (let v = lo; v <= hi; v += step) s += `<line x1="${l}" x2="${W - rt}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--${v === lo ? "axis" : "grid"})"/>` + txt(l - 6, y(v) + 4, v + "%", MUT, "end"); return s; };
  const svg = (label, body) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
  const card = (title, claim, key, body) => `<div class="pp-card"><h4>${title}</h4>${body}<div class="dx-key">${key.map(([c, s]) => `<span><i class="b" style="background:${c}"></i>${s}</span>`).join("")}</div>${claim ? `<p class="pp-claim">${claim}</p>` : ""}</div>`;
  const C15 = "var(--sc-miss, #12a26f)", C24 = "var(--muted)", WORD = "var(--muted)", LEN = "color-mix(in srgb, var(--muted) 45%, var(--surface))";

  // 1. bars at layer 15
  const y1 = v => t + (90 - v) / 40 * (H - t - b), gw = (W - l - rt) / 3, bw = 32;
  const G = [["Cancer", rec("cause", "CAN")], ["Metabolic", rec("cause", "MET")], ["Cardio", PROBE_LAYERS.find(r => r.exp === "B" && r.run === "baseline" && r.axis !== "cause" && /^CAR|^CV/.test(r.category))]].filter(g => g[1]);
  const bars = axis(50, 90, 10, y1) + G.map(([name, r], g) => {
    const cx = l + gw * (g + .5), vals = [r.input_mean.accuracy[r.layers.indexOf(15)], r.keywords.accuracy, r.length.accuracy].map(v => +r1(v));
    return vals.map((v, k) => { const x = cx + (k - 1) * (bw + 3) - bw / 2, top = Math.min(y1(v), y1(50)), h = Math.abs(y1(v) - y1(50));
      return `<rect x="${x}" y="${top}" width="${bw}" height="${h}" rx="3" style="fill:${[C15, WORD, LEN][k]}" data-tip="${name} · ${["probe", "word baseline", "length baseline"][k]}: ${v.toFixed(1)}%"/>` + txt(x + bw / 2, top - 6, v.toFixed(1), `fill:${k ? "var(--ink-2)" : C15};font-size:12px;font-weight:700`); }).join("") +
      txt(cx, H - 12, `${name} <tspan style="fill:${C15}">+${(vals[0] - vals[1]).toFixed(1)}</tspan>`, INK);
  }).join("");

  // 2. cancer probe, layers 15 to 24
  const Ls = Array.from({ length: 10 }, (_, i) => 15 + i), y2 = v => t + (90 - v) / 20 * (H - t - b), x2 = i => l + 16 + i * (W - l - rt - 32) / 9;
  const P = Ls.map(L => +r1(can.input_mean.accuracy[at(L)]));
  const line = axis(70, 90, 5, y2) + `<path d="${P.map((v, i) => `${i ? "L" : "M"}${x2(i)},${y2(v)}`).join("")}" style="fill:none;stroke:var(--muted);stroke-opacity:.6;stroke-width:3"/>` +
    P.map((v, i) => { const c = i === 0 ? C15 : i === 9 ? "var(--ink-2)" : "var(--muted)";
      return `<circle cx="${x2(i)}" cy="${y2(v)}" r="${i === 0 || i === 9 ? 7 : 4.5}" style="fill:${c}" data-tip="Layer ${15 + i}: ${v.toFixed(1)}%"/>` + txt(x2(i), y2(v) + (i === 3 ? 20 : -12), v.toFixed(1), `fill:${c};font-size:11px;font-weight:700`) + txt(x2(i), H - 22, 15 + i, i === 0 || i === 9 ? INK : MUT); }).join("") + txt((l + W - rt) / 2, H - 4, "layer", MUT);

  // 3. the same push at layer 15 and 24, Missed Group (14): [.., .., .., cancer first, right first, ..]
  let m = 4;
  const y3 = v => t + (75 - v) / 75 * (H - t - b), x3 = i => l + 30 + i * (W - l - rt - 60) / 3, KEYS = ["none", "10", "20", "30"];
  const steer = () => {
    const S = [[24, C24], [15, C15]].map(([L, c]) => [L, c, KEYS.map(k => window.SB_DATA.miss[L][k][m])]);
    return axis(0, 75, 25, y3) + S.map(([, c, v]) => `<path d="${v.map((k, i) => `${i ? "L" : "M"}${x3(i)},${y3(100 * k / 14)}`).join("")}" style="fill:none;stroke:${c};stroke-width:3"/>`).join("") +
      S.map(([L, c, v], s) => v.map((k, i) => { const o = S[1 - s][2][i], eq = k === o;
        return `<circle cx="${x3(i)}" cy="${y3(100 * k / 14)}" r="${eq && s === 0 ? 9 : 5.5}" style="fill:${c}" data-tip="Layer ${L}, ${i ? KEYS[i] + "%" : "no push"}: ${k} of 14"/>` + (eq && s === 0 ? "" : txt(x3(i), y3(100 * k / 14) + (k >= o ? -14 : 22), k, `fill:${c};font-size:13px;font-weight:700`)); }).join("")).join("") +
      KEYS.map((k, i) => txt(x3(i), H - 22, i ? k + "%" : "no push", INK)).join("") + txt((l + W - rt) / 2, H - 4, "push size", MUT);
  };
  const draw = () => {
    box.innerHTML = card("Probe vs baselines, layer 15", "Cancer signal is the most linearly readable", [[C15, "probe"], [WORD, "word baseline"], [LEN, "length baseline"]], svg("Probe accuracy against word and length baselines", bars)) +
      card("Cancer probe accuracy by layer", "", [], svg("Cancer probe accuracy at layers 15 to 24", line)) +
      card("Steering at layer 15 vs 24 (Missed Group)", "Readable ≠ steerable", [[C15, "layer 15"], [C24, "layer 24"]],
        svg("Patients named right first, by push size, at layer 15 and layer 24", steer()) + `<div class="sc-pills sm" role="radiogroup">${[[4, "Right diagnosis first"], [3, "Cancer first"]].map(([v, s]) => `<button type="button" class="sc-pill" role="radio" data-m="${v}" aria-checked="${v === m}">${s}</button>`).join("")}</div>`);
    box.querySelectorAll("[data-m]").forEach(e => e.addEventListener("click", () => { m = +e.dataset.m; draw(); }));
  };
  draw();
})();

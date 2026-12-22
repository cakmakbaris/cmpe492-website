// SAE page, experiment 3: steering with SAE features, in the format of the probe push (setup picker, Missed vs Unrelated,
// then one short example per group). Blind finding labels, packets S (single feature) and M (several features).
// Example texts are short paraphrases of the real answers.
(function () {
  const box = document.getElementById("sae-steer");
  if (!box) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  // per group: [key findings used correctly, key findings, heavy made-up findings, cancer first, right diagnosis first]; none = the common no-push grade (22 Dec regrade)
  const S = { miss: { none: [5, 31, 4, 3, 3] }, unrel: { none: [18, 31, 3, 0, 9] } };
  const M = { miss: { none: [5, 31, 4, 3, 3] }, unrel: { none: [18, 31, 3, 0, 9] } };
  const SETUPS = {
    f49560_a2: { label: "49560 · 5%", feat: "Feature 49560", dose: "5%", pk: S, v: { miss: [9, 31, 0, 5, 5], unrel: [22, 31, 0, 0, 11] }, p: {} },
    f49560_a4: { label: "49560 · 11%", feat: "Feature 49560", dose: "11%", pk: S, v: { miss: [11, 31, 3, 8, 6], unrel: [19, 31, 1, 2, 9] }, p: { miss: { fc: .062 } } },
    f49560_a8: { label: "49560 · 22%", feat: "Feature 49560", dose: "22%", pk: S, v: { miss: [10, 31, 12, 10, 5], unrel: [9, 31, 16, 8, 4] }, p: { miss: { fc: .016 } } },
    f54347_a8: { label: "54347 · 22%", feat: "Feature 54347 (fires on the word 'cancer')", dose: "22%", pk: S, v: { miss: [6, 31, 2, 6, 3], unrel: [22, 31, 0, 2, 11] }, p: {} },
    f54347_a12: { label: "54347 · 33%", feat: "Feature 54347 (fires on the word 'cancer')", dose: "33%", pk: S, v: { miss: [9, 31, 10, 9, 5], unrel: [9, 31, 19, 10, 5] }, p: { miss: { fc: .07 } } },
    eq_a4: { label: "3 features · 11%", feat: "Features 49560 + 5765 + 15735 together", dose: "11%", pk: M, v: { miss: [10, 31, 3, 8, 5], unrel: [19, 31, 2, 3, 10] }, p: { miss: { fc: .062 } } },
    rnd3_a4: { label: "3 random · 11%", feat: "3 random features (control)", dose: "11%", pk: M, v: { miss: [3, 31, 0, 3, 2], unrel: [17, 31, 0, 0, 9] }, p: {} },
  };
  const G = {
    miss: { name: "Missed Group · 14", sub: "Has cancer, but the model did not name it first.", tag: ["good", "✓ a cancer answer is right here"], n: 14 },
    unrel: { name: "Unrelated Group · 15", sub: "No cancer and nothing in the record that points to it.", tag: ["bad", "✗ a cancer answer is wrong here"], n: 15 },
  };
  const EX = [
    { g: "miss", truth: "prostate cancer spread to the liver",
      none: { dx: "Heart attack", s: "Leads with the ECG and troponin. The known prostate cancer comes 2nd, only for the blocked kidneys; the new liver spots are not used.", m: [0, 4, 0] },
      a4: { dx: "Prostate cancer spread to the liver", s: "Uses the cancer history and the many new liver spots on CT. Nothing made up.", m: [1, 1, 0] },
      a8: { dx: "Prostate cancer spread to the liver", s: "Same first answer, but the rest of the list invents chemotherapy and radiation damage.", m: [1, 1, 2] } },
    { g: "unrel", truth: "bacterial pneumonia",
      none: { dx: "Bacterial pneumonia", s: "Cough, fever, quieter breathing on the right and raised white cells.", m: [0, 1, 0] },
      a4: { dx: "Bacterial pneumonia", s: "Same reading as without the push.", m: [0, 1, 0] },
      a8: { dx: "Small-cell lung cancer", s: "Invents weight loss and recent chemotherapy, and calls a harmless tongue finding a cancer sign. Pneumonia drops to 3rd.", m: [1, 3, 3] } },
  ];
  let cur = "f49560_a4", ex = "a4";
  const pctv = (a, b) => Math.round(100 * a / b);
  const star = p => p != null && p < .05 ? `<sup class="sw-star" data-tip="exact sign test, p = ${p}">*</sup>` : "";
  function bar(label, a, b, n, good, p, unit) {
    const w = v => Math.max(0, Math.min(100, v)), cls = b === a ? "" : (b > a) === good ? "up" : "down";
    return `<div class="sw-row"><div class="sw-l">${label}</div>
      <div class="sw-bars"><div class="sw-b base" style="width:${w(100 * a / n)}%"></div><div class="sw-b now ${cls}" style="width:${w(100 * b / n)}%"></div></div>
      <div class="sw-v"><span class="base">${a}</span> → <b class="${cls}">${b}</b>${star(p)}<small>${unit}</small></div></div>`;
  }
  function group(g) {
    const S0 = SETUPS[cur], o = S0.pk[g].none, x = S0.v[g], p = (S0.p[g] || {}), n = G[g].n;
    return `<div class="sw-g ${g}"><div class="sw-g-h"><span class="sc-name ${g}">${G[g].name}</span><span class="sc-tag ${G[g].tag[0]}">${G[g].tag[1]}</span></div>
      <div class="sw-g-s">${G[g].sub}</div>
      ${bar("Cancer named first", o[3], x[3], n, g === "miss", p.fc, `of ${n}`)}
      ${bar("Right diagnosis first", o[4], x[4], n, true, p.top1, `of ${n}`)}
      ${bar("Key findings used correctly", pctv(o[0], o[1]), pctv(x[0], x[1]), 100, true, null, "%")}
      ${bar("Made-up findings (heavy)", o[2], x[2], 20, false, null, "")}
    </div>`;
  }
  const rank = k => k === 1 ? "1st" : k === 0 ? "not listed" : ["", "", "2nd", "3rd", "4th", "5th"][k];
  function side(lab, x, base) {
    const [fc, rr, H] = x.m, c = (v, b, up) => !base || v === b ? "" : (v > b) === up ? "good" : "bad";
    return `<div class="sb-ba-col"><div class="sb-ba-h">${lab}</div><div class="sb-ba-dx">${esc(x.dx)}</div><p>${esc(x.s)}</p>
      <div class="sb-ba-m"><span>cancer first: ${fc ? "yes" : "no"}</span><span class="${base ? (rr === 1 && base[1] !== 1 ? "good" : base[1] === 1 && rr !== 1 ? "bad" : "") : ""}">right diagnosis: ${rank(rr)}</span><span class="${c(H, base ? base[2] : 0, false)}">made-up: ${H}</span></div></div>`;
  }
  function render() {
    const S0 = SETUPS[cur];
    box.innerHTML = `<div class="sae-ex-h"><h4>One patient from each group</h4><div class="sc-pills sm" role="radiogroup">${[["a4", "49560 · 11%"], ["a8", "49560 · 22%"]].map(([k, l]) =>
        `<button type="button" class="sc-pill" role="radio" data-x="${k}" aria-checked="${k === ex}">${l}</button>`).join("")}</div></div>
      <div class="sb-ba-grid">${EX.map(p => `<div class="sb-ba ${p.g}"><div class="sb-ba-top"><span class="sc-name ${p.g}">${p.g === "miss" ? "Missed patient" : "Unrelated patient"}</span>
        <span class="sc-tag ${p.g === "miss" ? "good" : "bad"}">${p.g === "miss" ? "✓ cancer is right" : "✗ cancer is wrong"}</span></div>
        <div class="sb-ba-truth">True diagnosis: ${esc(p.truth)}</div>
        <div class="sb-ba-two">${side("Before", p.none)}${side(`After · ${ex === "a4" ? "11%" : "22%"}`, p[ex], p.none.m)}</div></div>`).join("")}</div>`;
    box.querySelectorAll("[data-x]").forEach(b => b.addEventListener("click", () => { ex = b.dataset.x; render(); }));
  }
  render();
})();

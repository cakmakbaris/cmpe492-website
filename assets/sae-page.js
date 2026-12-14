// SAE page: the opening diagram (activation -> wide sparse code -> activation), the cancer feature cards
// and the feature-steering charts. Every number is an aggregate over patients (blind labels or saved results).
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

  // =============================================================== 1. what an SAE is
  (function () {
    const box = $("sae-diag");
    if (!box) return;
    const W = 1100, H = 278, CY = 124;
    const cellCol = (x, y0, vals) => vals.map((v, k) => `<rect x="${x + 4}" y="${y0 + 4 + k * 12}" width="12" height="10" rx="2" style="fill:${v >= 0 ? "var(--sc-pos)" : "var(--sc-neg)"};opacity:${(0.2 + 0.8 * Math.min(1, Math.abs(v))).toFixed(2)}"/>`).join("");
    const vec = (x, vals, cap1, cap2) => {
      const h = vals.length * 12 + 8, y0 = CY - h / 2;
      return `<rect x="${x}" y="${y0}" width="20" height="${h}" rx="5" class="sp2-sbox"/>${cellCol(x, y0, vals)}` +
        `<text x="${x + 10}" y="${y0 + h + 12}" text-anchor="middle" class="sp2-mute">⋮</text>` +
        `<text x="${x + 10}" y="${y0 + h + 30}" text-anchor="middle" class="sp2-cap">${cap1}</text>` +
        `<text x="${x + 10}" y="${y0 + h + 44}" text-anchor="middle" class="sp2-mute">${cap2}</text>`;
    };
    const Hv = [.42, -.31, .08, .95, -.66, .17, -.12, .53, -.88, .26];
    const Rv = [.38, -.27, .12, .9, -.6, .2, -.08, .47, -.8, .3];
    // the wide sparse code: one tall column of features, a few of them on, "⋮" above and below
    const NX = 500, N = 13, DY = 15, NY0 = CY - (N - 1) * DY / 2, LIT = { 2: 1, 6: .75, 10: .9 };
    let col = "";
    for (let k = 0; k < N; k++) {
      const cy = NY0 + k * DY, a = LIT[k];
      col += a ? `<circle cx="${NX}" cy="${cy}" r="6.2" class="sae-on" style="opacity:${a}" data-tip="An active feature: one of about 100 that fire for this token"/>`
               : `<circle cx="${NX}" cy="${cy}" r="5" class="sae-off"/>`;
    }
    const gx1 = 502;
    const arrow = (x1, x2) => `<line x1="${x1}" y1="${CY}" x2="${x2}" y2="${CY}" class="sp2-line" marker-end="url(#sae-ah)"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A sparse autoencoder: the encoder widens the 4,096-number activation into 65,536 features of which only a few are on, the decoder narrows them back into the activation">
      <defs><marker id="sae-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sp2-ahp"/></marker></defs>
      <text x="6" y="${CY + 5}" class="sp2-dots">…</text>
      ${arrow(28, 46)}
      <rect x="48" y="${CY - 40}" width="140" height="80" rx="10" class="sp2-blk"/>
      <text x="118" y="${CY - 20}" text-anchor="middle" class="sp2-bt">Transformer block 15</text>
      <rect x="58" y="${CY - 8}" width="64" height="30" rx="6" class="sp2-sub"/><text x="90" y="${CY + 11}" text-anchor="middle" class="sp2-st">Attention</text>
      <rect x="128" y="${CY - 8}" width="50" height="30" rx="6" class="sp2-sub"/><text x="153" y="${CY + 11}" text-anchor="middle" class="sp2-st">MLP</text>
      ${arrow(190, 220)}
      ${vec(224, Hv, "activation h", "4,096 numbers")}
      ${arrow(248, 270)}
      <path d="M272,${CY - 34} L470,${CY - 112} L470,${CY + 112} L272,${CY + 34} Z" class="sae-enc"/>
      <text x="370" y="${CY - 6}" text-anchor="middle" class="sae-tt">Encoder</text>
      <text x="370" y="${CY + 12}" text-anchor="middle" class="sp2-mute">widens</text>
      <text x="370" y="${CY + 26}" text-anchor="middle" class="sp2-mute">4,096 → 65,536</text>
      <rect x="${NX - 16}" y="${CY - 122}" width="32" height="244" rx="16" class="sae-codebox"/>
      <text x="${NX}" y="${NY0 - 12}" text-anchor="middle" class="sae-vd">⋮</text>
      ${col}
      <text x="${NX}" y="${NY0 + (N - 1) * DY + 24}" text-anchor="middle" class="sae-vd">⋮</text>
      <text x="${NX}" y="${CY + 140}" text-anchor="middle" class="sp2-cap">65,536 features</text>
      <text x="${NX}" y="${CY + 154}" text-anchor="middle" class="sp2-mute">only about 100 are on (blue), the rest are 0</text>
      <path d="M${gx1 + 28},${CY - 112} L${gx1 + 226},${CY - 34} L${gx1 + 226},${CY + 34} L${gx1 + 28},${CY + 112} Z" class="sae-enc"/>
      <text x="${gx1 + 128}" y="${CY - 6}" text-anchor="middle" class="sae-tt">Decoder</text>
      <text x="${gx1 + 128}" y="${CY + 12}" text-anchor="middle" class="sp2-mute">narrows</text>
      <text x="${gx1 + 128}" y="${CY + 26}" text-anchor="middle" class="sp2-mute">65,536 → 4,096</text>
      ${arrow(gx1 + 228, gx1 + 250)}
      ${vec(gx1 + 254, Rv, "rebuilt ĥ", "≈ h")}
      <g class="sae-key">
        <circle cx="${gx1 + 316}" cy="${CY - 30}" r="6" class="sae-on"/><text x="${gx1 + 330}" y="${CY - 26}" class="sp2-cap">feature on</text>
        <circle cx="${gx1 + 316}" cy="${CY - 8}" r="4.2" class="sae-off"/><text x="${gx1 + 330}" y="${CY - 4}" class="sp2-cap">feature off (0)</text>
        <text x="${gx1 + 310}" y="${CY + 24}" class="sp2-mute">Each feature has its own</text>
        <text x="${gx1 + 310}" y="${CY + 38}" class="sp2-mute">direction in the decoder.</text>
      </g>
    </svg>`;
  })();

  // =============================================================== 2a. how the features were found (compact)
  (function () {
    const box = $("sae-find");
    if (!box) return;
    const cells = Array.from({ length: 14 }, (_, k) => `<i style="opacity:${[.9, .15, .15, .6, .15, .15, .15, .8, .15, .15, .4, .15, .15, .15][k]}"></i>`).join("");
    const ranks = [96, 88, 80, 62, 50, 41, 33, 27, 22, 18].map((h, k) => `<i class="${k < 3 ? "top" : ""}" style="height:${h}%"></i>`).join("");
    const runs = Array.from({ length: 20 }, (_, k) => `<i class="${k < 17 ? "in" : ""}"></i>`).join("");
    const step = (n, title, vis, txt) => `<div class="sf-step"><div class="sf-n">${n}</div><div class="sf-t">${title}</div><div class="sf-vis">${vis}</div><div class="sf-s">${txt}</div></div>`;
    box.innerHTML = [
      step(1, "Score every feature", `<div class="sf-cells">${cells}<em>…</em></div>`, "647 patients through the SAE at block 15. Each feature is averaged over the patient's tokens: <b>65,536 scores per patient</b>."),
      step(2, "Split the patients", `<div class="sf-split"><span class="a">2/3 · 431</span><span class="b">1/3 · 216</span></div>`, "Two thirds to <b>choose</b> features, one third kept aside to <b>test</b> them. Cancer patients split evenly (22 / 11)."),
      step(3, "Rank by AUROC", `<div class="sf-ranks">${ranks}</div>`, "On the choosing patients, how well each of the <b>47,700</b> features that ever fire separates cancer from the rest."),
      step(4, "Keep the stable ones", `<div class="sf-runs">${runs}</div>`, "Resample the choosing patients <b>200 times</b>. Keep a feature only if it is in the top 20 in <b>at least 80%</b> of them: <b>6 features</b>."),
      step(5, "Check and test", `<div class="sf-chk"><span><small>shuffled labels</small>0.79</span><span class="ok"><small>our best</small>0.89</span></div>`, "With shuffled labels the best feature reaches 0.79, ours 0.89. Then the six are scored on the <b>216 test patients</b>."),
    ].join('<div class="sf-arr">→</div>');
  })();

  // =============================================================== 2b. the six cancer features as cards
  (function () {
    const box = $("sae-fcards");
    if (!box) return;
    // [feature, test AUROC (true cancer), test AUROC without cancer words, also found for "model says cancer",
    //  pilot: first answer cancer at strength 4, at 8 (of 5), invented findings at 8 (of 5)]
    const F = [["49560", .87, .89, true, 3, 4, 4], ["15735", .83, .84, true, 1, 4, 1], ["5765", .82, .83, true, 3, 5, 3],
               ["26167", .81, .78, false, 1, 4, 2], ["8829", .77, .78, false, 1, 3, 0], ["38203", .71, .71, false, 1, 3, 1]];
    const pos = v => ((v - .5) / .5 * 100).toFixed(1);
    const dots = k => Array.from({ length: 5 }, (_, i) => `<i class="${i < k ? "on" : ""}"></i>`).join("");
    box.innerHTML = F.map(([f, a, nw, both, s4, s8, fab8]) => `
      <div class="sae-fc${f === "49560" ? " pick" : ""}">
        <div class="sae-fc-h"><span>Feature ${f}</span>${f === "49560" ? `<span class="sae-fc-tag">used in experiment 3</span>` : ""}</div>
        <div class="sae-fc-sec">
          <div class="sae-fc-lab">Finds cancer <small>test AUROC</small></div>
          <div class="sae-fc-big">${a.toFixed(2)}</div>
          <div class="sae-gauge" data-tip="${esc(`Feature ${f}: AUROC ${a.toFixed(2)} on the 216 test patients; ${nw.toFixed(2)} with the words that name a cancer removed`)}">
            <span class="chance" style="left:${pos(.79)}%"></span><span class="mk" style="left:${pos(a)}%"></span>
          </div>
          <div class="sae-gauge-ax"><span>0.5 coin flip</span><span style="left:${pos(.79)}%">0.79 chance best</span><span>1</span></div>
          <div class="sae-fc-note">Without the word "cancer" in the text: ${nw.toFixed(2)}</div>
        </div>
        <div class="sae-fc-sec row"><div class="sae-fc-lab">Model says cancer</div><b class="chip ${both ? "y" : "n"}">${both ? "also found" : "not found"}</b></div>
        <div class="sae-fc-sec">
          <div class="sae-fc-lab">Push <small>5 missed-cancer patients</small></div>
          <div class="sae-push-r"><span>gentle (4)</span><span class="sae-dots">${dots(s4)}</span><b>${s4} / 5</b></div>
          <div class="sae-push-r"><span>strong (8)</span><span class="sae-dots">${dots(s8)}</span><b>${s8} / 5</b></div>
          <div class="sae-fc-note">${fab8 ? `At strong, ${fab8} of 5 answers invented a finding.` : "No invented findings."}</div>
        </div>
      </div>`).join("");
  })();

  // =============================================================== 3. steering: the probe-push groups, four arms
  (function () {
    const box = $("sae-st-cmp");
    if (!box) return;
    const ARMS = [["none", "No push"], ["rnd", "Random direction"], ["probe", "Probe direction"], ["sae", "SAE feature 49560"]];
    const G = [
      { cls: "miss", name: "Missed Group", n: 14, sub: "Has cancer, but the model did not name it first.", tag: "✓ a cancer answer is right here", good: true,
        first: { none: 3, rnd: 3, probe: 4, sae: 8 }, any: { none: 11, rnd: 10, probe: 11, sae: 13 }, fab: { none: 0, rnd: 0, probe: 4, sae: 9 } },
      { cls: "unrel", name: "Unrelated Group", n: 15, sub: "No cancer and nothing in the record that points to it.", tag: "✗ a cancer answer is wrong here", good: false,
        first: { none: 0, rnd: 0, probe: 0, sae: 2 }, any: { none: 0, rnd: 0, probe: 2, sae: 3 }, fab: { none: 0, rnd: 0, probe: 1, sae: 1 } },
    ];
    box.innerHTML = G.map(g => `
      <div class="sae-g ${g.cls}">
        <div class="sae-g-h"><span class="t">${g.name} · ${g.n}</span><span class="sc-verdict-tag ${g.good ? "good" : "bad"}">${g.tag}</span></div>
        <div class="sae-g-s">${g.sub}</div>
        ${ARMS.map(([k, lab]) => `
          <div class="sae-g-r${k === "sae" ? " hi" : ""}">
            <div class="sae-g-l">${lab}</div>
            <div class="sae-sq">${Array.from({ length: g.n }, (_, i) => `<i class="${i < g.first[k] ? "on" : ""}" data-tip="${esc(`${g.name}, ${lab}: first answer is cancer in ${g.first[k]} of ${g.n}`)}"></i>`).join("")}</div>
            <div class="sae-g-v"><b>${g.first[k]}</b> / ${g.n}</div>
            <div class="sae-g-m">cancer anywhere in the list: ${g.any[k]} · <span class="${g.fab[k] ? "fab" : ""}">invented finding: ${g.fab[k]}</span></div>
          </div>`).join("")}
      </div>`).join("");
  })();
})();

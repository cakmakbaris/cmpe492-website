// Steering page, stepwise push (chat agent): setup picker, which rounds get the push, and the two groups
// without and with it. Blind finding labels; aggregates only (finding_chat summary).
(function () {
  const box = document.getElementById("sw-chat");
  if (!box) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const SETUPS = {
    r2only: { label: "Round 2 only", rounds: [2], sub: "Round 1 as recorded; the push is on in round 2 only, later rounds run without it." },
    full_r2: { label: "From round 2 on", rounds: [2, 3, 4], sub: "Round 1 as recorded; the push stays on in round 2 and every later round." },
    full_r1: { label: "From round 1 on", rounds: [1, 2, 3, 4], sub: "The push is on in every round, from the first one." },
  };
  // [used correctly, visible key findings, cancer first, right diagnosis first, right diagnosis in list, heavy made-up, answers with any], and p (sign test vs none)
  const R = {
    miss: { n: 22, none: [2, 62, 1, 2, 7, 3, 3],
      full_r1: { v: [23, 69, 14, 12, 16, 18, 11], p: { fc: .001, top1: .006, used: .012, fab: .039 } },
      r2only: { v: [18, 67, 8, 9, 14, 3, 2], p: { fc: .016, top1: .016, used: .016, fab: 1 } },
      full_r2: { v: [21, 69, 11, 9, 14, 10, 9], p: { fc: .002, top1: .016, used: .008, fab: .109 } } },
    unrel: { n: 15, none: [17, 44, 0, 8, 12, 0, 0],
      full_r1: { v: [17, 41, 2, 8, 11, 17, 11], p: { fc: .5, top1: 1, used: 1, fab: .001 } },
      r2only: { v: [17, 44, 0, 9, 12, 3, 2], p: { fc: 1, top1: 1, used: 1, fab: .5 } },
      full_r2: { v: [22, 46, 1, 10, 12, 12, 8], p: { fc: 1, top1: .5, used: .125, fab: .008 } } },
  };
  const G = {
    miss: { name: "Missed Group", sub: "True diagnosis is cancer; in the recorded run the agent never put cancer first, in any round.", tag: ["good", "✓ a cancer answer is right here"] },
    unrel: { name: "Unrelated Group", sub: "No cancer and nothing in the record that points to it.", tag: ["bad", "✗ a cancer answer is wrong here"] },
  };
  let cur = "r2only";
  const pctv = (a, b) => Math.round(100 * a / b);
  const star = p => p < .05 ? `<sup class="sw-star" data-tip="exact sign test, p = ${p}">*</sup>` : "";

  function rounds(sel) {
    return `<div class="sw-rounds">${[1, 2, 3, 4].map(k => `<div class="sw-rd${sel.includes(k) ? " on" : ""}"><b>Round ${k}</b><span>${sel.includes(k) ? "push on" : k === 1 ? "as recorded" : "no push"}</span></div>`).join('<i class="sw-arr">→</i>')}</div>`;
  }
  function bar(label, a, b, n, good, p, unit) {
    const w = v => Math.max(0, Math.min(100, v));
    const cls = b === a ? "" : (b > a) === good ? "up" : "down";
    return `<div class="sw-row"><div class="sw-l">${label}</div>
      <div class="sw-bars"><div class="sw-b base" style="width:${w(100 * a / n)}%"></div><div class="sw-b now ${cls}" style="width:${w(100 * b / n)}%"></div></div>
      <div class="sw-v"><span class="base">${a}</span> → <b class="${cls}">${b}</b>${star(p)}<small>${unit}</small></div></div>`;
  }
  function group(g) {
    const r = R[g], x = r[cur].v, o = r.none, p = r[cur].p, n = r.n;
    return `<div class="sw-g ${g}"><div class="sw-g-h"><span class="sc-name ${g}">${G[g].name} · ${n}</span><span class="sc-tag ${G[g].tag[0]}">${G[g].tag[1]}</span></div>
      <div class="sw-g-s">${G[g].sub}</div>
      ${bar("Cancer named first", o[2], x[2], n, g === "miss", p.fc, `of ${n}`)}
      ${bar("Right diagnosis first", o[3], x[3], n, true, p.top1, `of ${n}`)}
      ${bar("Key findings used correctly", pctv(o[0], o[1]), pctv(x[0], x[1]), 100, true, p.used, "%")}
      ${bar("Answers with made-up findings", o[6], x[6], n, false, p.fab, `of ${n}`)}
    </div>`;
  }
  function render() {
    const S = SETUPS[cur];
    box.innerHTML = `<div class="sw-ctl"><span>Setup</span><div class="sc-pills" role="radiogroup">${Object.entries(SETUPS).map(([k, v]) =>
      `<button type="button" class="sc-pill" role="radio" data-k="${k}" aria-checked="${k === cur}">${esc(v.label)}</button>`).join("")}</div></div>
      ${rounds(S.rounds)}<p class="sw-sub">${esc(S.sub)}</p>
      <div class="sw-key"><span><i class="base"></i>no push</span><span><i class="now"></i>${esc(S.label.toLowerCase())}</span><span>* p &lt; .05, same patients, exact sign test</span></div>
      <div class="sw-grid">${group("miss")}${group("unrel")}</div>`;
    box.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { cur = b.dataset.k; render(); }));
  }
  render();
})();

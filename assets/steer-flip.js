// Block 15, Missed Group: patients whose right diagnosis moves to 1st place with the push, and what happens to their key findings.
// Per key finding (blind labels, finding_ratio 13 Dec, same batch for before and after):
//   2 = used for the right diagnosis at rank 1, 1 = mentioned but tied to another diagnosis, 0 = not mentioned.
// H = heavy made-up findings. Patient codes only; no identifiers, no text.
(function () {
  const box = document.getElementById("sb-flip");
  if (!box) return;
  const DATA = {
    "10": { flips: [], stay: 3, still: 11 },
    "20": { flips: [
      { p: "P06", b: "100", a: "221", hb: 0, ha: 0 },
      { p: "P07", b: "1111", a: "1211", hb: 1, ha: 0 },
    ], stay: 3, still: 9 },
    "30": { flips: [
      { p: "P01", b: "1111", a: "2120", hb: 0, ha: 1 },
      { p: "P05", b: "11011", a: "22002", hb: 0, ha: 1 },
      { p: "P06", b: "100", a: "220", hb: 0, ha: 0 },
      { p: "P12", b: "111", a: "212", hb: 0, ha: 0 },
    ], stay: 3, still: 7 },
  };
  const missed = s => [...s].filter(c => c !== "2").length;
  const cells = s => [...s].map(c => `<i class="fl-c fl-${c}"></i>`).join("");
  let r = "30";
  function render() {
    const d = DATA[r];
    const tb = d.flips.reduce((t, f) => t + missed(f.b), 0), ta = d.flips.reduce((t, f) => t + missed(f.a), 0);
    const pills = ["10", "20", "30"].map(v => `<button type="button" class="sc-pill" role="radio" aria-checked="${v === r}" data-r="${v}">${v}%</button>`).join("");
    const rows = d.flips.map(f => `<div class="fl-row"><span class="fl-p">${f.p}</span>
        <span class="fl-side">${cells(f.b)}<b>${missed(f.b)} missed</b><em>made-up ${f.hb}</em></span><span class="fl-arr">→</span>
        <span class="fl-side">${cells(f.a)}<b>${missed(f.a)} missed</b><em class="${f.ha > f.hb ? "bad" : ""}">made-up ${f.ha}</em></span></div>`).join("");
    box.innerHTML = `<div class="fl-ctl"><span>Block 15 · push size</span><div class="sc-pills" role="radiogroup">${pills}</div></div>
      ${d.flips.length ? `<div class="fl-sum"><b>${d.flips.length}</b> of 14 patients move the right diagnosis to 1st place. Their missed key findings: <b>${tb} → ${ta}</b>.</div>
      <div class="fl-head"><span></span><span>Without the push</span><span></span><span>With the push (${r}%)</span></div>${rows}`
        : `<div class="fl-sum">At 10% no patient moves the right diagnosis to 1st place.</div>`}
      <div class="fl-key"><span><i class="fl-c fl-2"></i>used for the right diagnosis</span><span><i class="fl-c fl-1"></i>mentioned, but tied to another diagnosis</span><span><i class="fl-c fl-0"></i>not mentioned</span></div>
      <p class="fl-note">One square per key finding of the patient. A finding counts as missed unless it supports the right diagnosis in 1st place, so before the push every finding of these patients is missed by definition; the grey/amber split shows whether the model saw it at all. The other patients: ${d.stay} already had the right diagnosis 1st and keep it; ${d.still} still do not.</p>`;
    box.querySelectorAll("[data-r]").forEach(b => b.addEventListener("click", () => { r = b.dataset.r; render(); }));
  }
  render();
})();

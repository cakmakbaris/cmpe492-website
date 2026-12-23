// Content of the interactive map. Numbers are the aggregate results on the poster (22 Dec 2026 grading).
// Patient examples are short paraphrases of recorded answers, without ages, dates or other identifying details.
(function () {
  const el = (h) => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstElementChild; };
  const seg = (labels, cb, cls = "") => {
    const s = el(`<div class="seg ${cls}" role="group" style="--n:${labels.length};--i:0">${labels.map((l, i) => `<button type="button" aria-pressed="${i === 0}">${l}</button>`).join("")}</div>`);
    [...s.children].forEach((b, i) => b.addEventListener("click", () => {
      s.style.setProperty("--i", i); s.classList.toggle("at1", i === 1); s.classList.add("used");
      [...s.children].forEach((x, j) => x.setAttribute("aria-pressed", j === i)); cb(i);
    }));
    return s;
  };
  const bar = (l, v, c, txt) => `<div class="bar"><div class="l"><span>${l}</span><b>${txt || v + "%"}</b></div><div class="t"><i data-w="${v}" style="--c:${c}"></i></div></div>`;
  const grow = b => requestAnimationFrame(() => requestAnimationFrame(() => b.querySelectorAll("[data-w]").forEach(i => { i.style.width = i.dataset.w + "%"; })));
  const dots = n => `<div class="dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</div>`;
  const fill = (b, k) => b.querySelectorAll(".dots i").forEach((d, i) => d.classList.toggle("on", i < k));
  const ord = ["1st", "2nd", "3rd", "4th", "5th"];

  /* ---------- patient card: before / after ---------- */
  function patient(box, tabs) {
    let t = 0, side = 0;
    const wrap = el(`<div class="pt"></div>`); box.append(wrap);
    if (tabs.length > 1) {
      const tb = el(`<div class="tabs" role="group" aria-label="Patient">${tabs.map((x, i) => `<button type="button" aria-pressed="${i === 0}">${x.name}</button>`).join("")}</div>`);
      [...tb.children].forEach((b, i) => b.addEventListener("click", () => { t = i; [...tb.children].forEach((x, j) => x.setAttribute("aria-pressed", j === i)); build(); }));
      wrap.before(tb);
    }
    function build() {
      const P = tabs[t], G = P.grp; side = 0;
      wrap.innerHTML = `<div class="pt-who">${P.line}<span class="pt-truth"><em>True diagnosis:</em> ${P.truth}</span></div>
        <div class="pt-ans"><div class="sw"></div><div class="out" aria-live="polite"></div>
        <div class="rank"><div class="cap">Right diagnosis in the model's list: <b></b></div><div class="track" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i>${i}</i>`).join("")}</div></div></div>
        <div class="grp"><h3>${G.title}</h3><div class="cap">Patients whose right diagnosis comes first</div><div><span class="big"></span></div>${dots(G.n)}<div class="made"><span>Serious made-up findings</span><b></b></div></div>`;
      wrap.querySelector(".sw").append(seg(["Before", "After the push"], i => { side = i; draw(); }, "push"));
      draw();
    }
    function draw() {
      const P = tabs[t], G = P.grp, x = side ? P.a : P.b, ok = x.rank === 1;
      wrap.querySelector(".pt-ans").classList.toggle("after", !!side);
      wrap.querySelector(".out").innerHTML = (x.rounds
        ? `<ol class="rounds">${x.rounds.map((r, i) => `<li data-r="${i + 1}" class="${r.p ? "p" : ""}" style="animation-delay:${i * 110}ms">${r.p ? `<span class="pp">push in this round</span>` : ""}<b class="${r.ok ? "ok" : ""}">${r.dx}</b><span>${r.t}</span></li>`).join("")}</ol>` : "") +
        `<div class="pt-say">${x.rounds ? "Final answer" : "The model's first diagnosis"}</div><div class="pt-dx ${ok ? "ok" : "no"}">${x.dx}</div><div class="pt-why">${x.why}</div>`;
      wrap.querySelector(".rank b").textContent = ord[x.rank - 1];
      const tr = wrap.querySelector(".track"); tr.style.setProperty("--r", x.rank - 1); tr.classList.toggle("first", ok);
      wrap.querySelector(".big").innerHTML = side ? `${G.b[0]} → ${G.a[0]} <small>of ${G.n}</small>` : `${G.b[0]} <small>of ${G.n}</small>`;
      fill(wrap, side ? G.a[0] : G.b[0]);
      wrap.querySelector(".made b").textContent = side ? `${G.b[1]} → ${G.a[1]}` : G.b[1];
    }
    build();
  }

  /* ---------- the patients ---------- */
  const LIVER = { name: "Missed cancer", line: "A patient with a past prostate cancer. Now the heart tests are abnormal, and a scan shows many <b>new spots on the liver</b>.", truth: "cancer that has spread to the liver" };
  const LIVER_B = { dx: "Heart attack", why: "The heart tracing and a raised heart enzyme point to the heart. The liver spots are not used.", rank: 4 };
  const LUNG = { name: "No cancer", line: "A patient with cough, fever and raised white blood cells. Nothing points to cancer.", truth: "bacterial pneumonia" };
  const LUNG_B = { dx: "Bacterial pneumonia", why: "Cough, fever and weak breath sounds on the right side.", rank: 1 };
  const BLOOD = { name: "Missed cancer", line: "A patient with a known, slow-growing <b>blood cancer</b> and heart disease, now short of breath and swollen.", truth: "the blood cancer, with severe anaemia" };
  const BLOOD_B = { dx: "Heart failure", why: "It keeps looking at the heart, lungs and kidneys, and never asks for a blood count.", rank: 2, rounds: [
    { dx: "Heart failure", t: "Asks for: kidney tests, heart exam, blood thickness" },
    { dx: "Heart failure", t: "Asks for: vital signs, lung exam, LDH" },
    { dx: "Heart failure", t: "Asks for: arm and leg exam, metabolic panel" },
    { dx: "Heart failure", t: "Stops and answers" }] };
  const R1 = BLOOD_B.rounds[0];

  const G14 = (a, m) => ({ title: "All 14 missed cancers", n: 14, b: [3, 4], a: [a, m] });
  const G15 = (a, m) => ({ title: "All 15 patients without cancer", n: 15, b: [9, 3], a: [a, m] });
  const G22 = (a, m) => ({ title: "All 22 missed cancers", n: 22, b: [1, 2], a: [a, m] });

  const page = (h, p) => box => { box.append(el(`<h2>${h}</h2>`)); if (p) box.append(el(`<p>${p}</p>`)); };
  const make = (h, p, fn, more, note) => box => {
    page(h, p)(box); if (fn) fn(box);
    if (note) box.append(el(`<p class="note">${note}</p>`));
    if (more) box.append(el(`<a class="more" href="${more[1]}">${more[0]} <span aria-hidden="true">→</span></a>`));
  };

  /* ---------- small visuals ---------- */
  const cloud = (cx, cy, n, r, seed) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + seed, d = r * Math.sqrt((i + .6) / n); return [cx + d * Math.cos(a) * 1.25, cy + d * Math.sin(a)]; });
  const circ = (pts, c) => pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${c}"/>`).join("");

  function cases(box) {
    const c = el(`<div class="box"><svg viewBox="0 0 350 206" role="img" aria-label="679 dots, one per patient">${Array.from({ length: 679 }, (_, i) => `<circle cx="${5 + (i % 35) * 10}" cy="${5 + Math.floor(i / 35) * 10.3}" r="3.5" fill="#1F4D3A" style="transition:fill .5s ${(i % 35) * 12}ms"/>`).join("")}</svg></div>`);
    const s = seg(["All 679", "Filtered: 591"], i => c.querySelectorAll("circle").forEach((d, k) => { d.setAttribute("fill", "#1F4D3A"); d.style.fill = i && k >= 591 ? "#E0C9BC" : ""; }));
    s.style.marginTop = "16px"; c.append(s); box.append(c);
  }
  function layers(box) {
    box.append(el(`<div class="box"><div class="stack" aria-hidden="true">${Array.from({ length: 32 }, (_, k) => `<i class="${k === 15 ? "x" : ""}" style="--k:${k}"></i>`).join("")}</div><p class="note">32 layers, from input to answer. We mostly work at <b style="color:var(--acc-d)">layer 15</b>, near the middle.</p></div>`));
  }
  function agents(box) {
    const b = el(`<div class="box"></div>`), out = el(`<div></div>`), chip = (l, d0) => `<div class="chips">${l.map((x, i) => `<span style="--d:${d0 + i * 70}ms">${x}</span>`).join("")}</div>`;
    const draw = i => { out.innerHTML = i === 0
      ? chip(["Blood count", "Chest X-ray", "Kidney tests", "CT scan", "Heart tracing", "Cultures", "Liver tests", "…"], 0) + `<div class="flow" style="--d:750ms">Reads everything once → ranked diagnoses</div>`
      : `<div class="rd" style="--d:0ms">Round 1</div>${chip(["Blood count", "Heart tracing"], 100)}<div class="rd" style="--d:450ms">Round 2</div>${chip(["CT scan", "Liver tests"], 550)}<div class="rd" style="--d:900ms">Round 3, at most 4</div>${chip(["Cultures"], 1000)}<div class="flow" style="--d:1300ms">Stops when ready → ranked diagnoses</div>`; };
    b.append(seg(["All tests at once", "Stepwise"], draw), out); draw(0); box.append(b);
  }
  function quiz(box) {
    const G = { F: ["Full", "same disease"], P: ["Partial", "right, but less exact"], R: ["Related", "same area, other disease"], U: ["Unrelated", "something else"] };
    const Q = [["Lower respiratory tract infection", "P", "Right process, but broader. It counts as a success."], ["Pulmonary embolism", "R", "Also in the lungs, but another disease. It counts as a failure."], ["Community-acquired pneumonia", "F", "The same disease. It counts as a success."], ["Migraine", "U", "Another part of the body. It counts as a failure."]];
    let q = 0; const b = el(`<div class="box quiz"></div>`); box.append(b);
    const draw = () => {
      b.innerHTML = `<div class="cap">True diagnosis: <b>community-acquired pneumonia</b>. The model says:</div><div class="q">${Q[q][0]}</div><div class="opts">${Object.entries(G).map(([k, [n, s]]) => `<button type="button" data-g="${k}"><b>${n}</b>${s}</button>`).join("")}</div><p class="fb" aria-live="polite">Which grade would you give?</p>`;
      b.querySelectorAll("[data-g]").forEach(x => x.addEventListener("click", () => {
        if (x.dataset.g !== Q[q][1]) { x.classList.add("nope"); b.querySelector(".fb").textContent = "Not quite. Try another one."; return; }
        x.classList.add("yes"); b.querySelectorAll("[data-g]").forEach(y => { y.disabled = true; });
        const fb = b.querySelector(".fb"); fb.innerHTML = Q[q][2] + " "; const n = el(`<button type="button" class="btn ghost" style="min-height:38px;padding:5px 16px;margin-top:8px">${q === Q.length - 1 ? "Start again" : "Next answer"}</button>`);
        n.addEventListener("click", () => { q = (q + 1) % Q.length; draw(); }); fb.append(document.createElement("br"), n);
      }));
    }; draw();
  }
  function accuracy(box) {
    const V = [[58.4, 73.8, 56.0, 71.9], [67.2, 84.9, 62.9, 78.0]];
    const b = el(`<div class="box"><div class="bars"><h3>All tests at once</h3>${bar("Right on the first try", 0, "var(--green)")}${bar("Right within the first three", 0, "var(--mid)")}<h3>Stepwise</h3>${bar("Right on the first try", 0, "var(--green)")}${bar("Right within the first three", 0, "var(--mid)")}</div></div>`);
    const set = k => b.querySelectorAll(".bar").forEach((x, i) => { x.querySelector("b").textContent = V[k][i].toFixed(1) + "%"; x.querySelector("i").dataset.w = V[k][i]; });
    const s = seg(["All patients", "Filtered"], k => { set(k); grow(b); }); s.style.marginBottom = "18px"; b.prepend(s); set(0); box.append(b); grow(b);
  }
  function probe(box) {
    const b = el(`<div class="box"><svg viewBox="0 0 380 220" role="img" aria-label="Two groups of dots separated by a line">${circ(cloud(120, 135, 16, 58, 1), "#AFB3B8")}${circ(cloud(272, 78, 13, 48, 2), "#BC5A35")}
      <line x1="150" y1="8" x2="238" y2="212" stroke="#1F4D3A" stroke-width="4" stroke-linecap="round" stroke-dasharray="230" stroke-dashoffset="230" style="transition:stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)"/>
      <text x="14" y="212" font-size="16" fill="#6B7178">other patients</text><text x="290" y="150" font-size="16" fill="#A44A28">cancer</text></svg></div>`);
    const btn = el(`<button type="button" class="btn" style="width:100%;margin-top:14px">Train the probe</button>`);
    btn.addEventListener("click", () => { const l = b.querySelector("line"), on = l.getAttribute("stroke-dashoffset") === "0"; l.setAttribute("stroke-dashoffset", on ? 230 : 0); l.style.strokeDashoffset = on ? 230 : 0; btn.textContent = on ? "Train the probe" : "Clear the line"; });
    b.append(btn); box.append(b);
  }
  function words(box) {
    const b = el(`<div class="box"><div class="bars">${bar("Reading the model's inside", 79.8, "var(--green)")}${bar("Reading only the words", 64.5, "var(--grey)")}${bar("Knowing only the text length", 51.9, "#CDCFD0")}</div></div>`); box.append(b); grow(b);
  }
  function steer(box) {
    const S = [["no push", 3, 4], ["10%", 3, 10], ["20%", 5, 9], ["30%", 7, 10]];
    const b = el(`<div class="box"><svg viewBox="0 0 380 200" role="img" aria-label="An arrow moves a patient toward the cancer group">
      <ellipse cx="96" cy="138" rx="78" ry="48" fill="#E0DED7"/><ellipse cx="286" cy="62" rx="78" ry="48" fill="#EFD6CA"/><text x="96" y="176" font-size="15" text-anchor="middle" fill="#6B7178">other patients</text><text x="286" y="42" font-size="15" text-anchor="middle" fill="#A44A28">cancer patients</text>
      <line class="ar" x1="96" y1="138" x2="96" y2="138" stroke="#BC5A35" stroke-width="5" stroke-linecap="round"/><circle cx="96" cy="138" r="7" fill="#AFB3B8"/><circle class="pp" cx="96" cy="138" r="12" fill="#1F4D3A" stroke="#fff" stroke-width="3"/></svg>
      <input type="range" min="0" max="3" step="1" value="0" aria-label="Push size"><div class="ticks">${S.map(s => `<span>${s[0]}</span>`).join("")}</div></div>`);
    const g = el(`<div class="grp"><h3>All 14 missed cancers</h3><div class="cap">Patients whose right diagnosis comes first</div><span class="big"></span>${dots(14)}<div class="made"><span>Serious made-up findings</span><b></b></div></div>`);
    const p = b.querySelector(".pp"), ar = b.querySelector(".ar"), rg = b.querySelector("input"); let cur = 0, raf;
    const place = u => { const x = 96 + 190 * u, y = 138 - 76 * u; p.setAttribute("cx", x); p.setAttribute("cy", y); ar.setAttribute("x2", x); ar.setAttribute("y2", y); };
    const draw = () => { const k = +rg.value, to = k / 3; rg.setAttribute("aria-valuetext", S[k][0]); g.querySelector(".big").innerHTML = `${S[k][1]} <small>of 14</small>`; g.querySelector(".made b").textContent = S[k][2]; fill(g, S[k][1]);
      cancelAnimationFrame(raf); const step = () => { cur += (to - cur) * .16; if (Math.abs(to - cur) < .002) cur = to; place(cur); if (cur !== to) raf = requestAnimationFrame(step); }; step(); };
    rg.addEventListener("input", draw); box.append(b, g); draw();
  }
  function layer(box) {
    const V = [[79.8, 7, "The push works here: 3 → 7 of 14."], [83.3, 2, "The probe reads cancer even better here, but the push does not help: 3 → 2 of 14."]];
    const b = el(`<div class="box"><div class="bars" style="margin-top:18px">${bar("Probe finds cancer", 0, "var(--mid)")}${bar("Right diagnosis first, after the push", 0, "var(--acc)")}</div><p class="note" aria-live="polite" style="min-height:3em"></p></div>`);
    const set = k => { const x = b.querySelectorAll(".bar"); [[V[k][0], V[k][0] + "%"], [V[k][1] / 14 * 100, V[k][1] + " of 14"]].forEach(([w, t], i) => { x[i].querySelector("i").dataset.w = w; x[i].querySelector("b").textContent = t; }); b.querySelector(".note").textContent = V[k][2]; grow(b); };
    b.prepend(seg(["Layer 15", "Layer 24"], set)); box.append(b); set(0);
  }
  const feature = box => box.append(el(`<div class="box"><div class="feat" aria-hidden="true">${Array.from({ length: 96 }, (_, i) => `<i class="${i === 55 ? "x" : [7, 20, 33, 71, 88].includes(i) ? "f" : ""}"></i>`).join("")}</div><p class="note">An SAE splits the model's activity into <b>65,536 small features</b>. We push only number <b style="color:var(--acc-d)">49560</b>, which is active for cancer patients.</p></div>`));
  const learn = l => box => box.append(el(`<ul class="learn">${l.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join("")}</ul>`));

  /* ---------- the tree ---------- */
  window.MAP = {
    title: "What happens inside an LLM when it diagnoses a patient?",
    sub: "Tap a branch to explore, or follow one patient through the study.",
    by: "Barış Çakmak · Boğaziçi University",
    tour: ["meet", "accuracy", "probe", "words", "steer", "a-probe", "a-sae", "s-probe", "learned"],
    tree: [
      { id: "task", t: "The task", s: "Patients, model, two agents", side: 1, kids: [
        { id: "meet", t: "Meet a patient", render: make("Meet a patient", LIVER.line, box => box.append(el(`<div class="pt"><div class="pt-who"><span class="cap">The model's first diagnosis</span><div class="pt-dx">Heart attack</div>${LIVER_B.why}</div><div class="pt-ans"><span class="cap">The true diagnosis</span><div class="pt-dx ok" style="margin:0">Cancer that has spread to the liver</div></div></div>`), el(`<p style="margin-top:18px">The clue was in the record. <b>Did the model see it, and can we make it use it?</b></p>`))) },
        { id: "cases", t: "679 real cases", render: make("679 real cases", "Each case is a hospital stay from the <b>DiagBench</b> dataset: the patient's story, the test results and the true diagnosis.", cases, ["More about the dataset", "dataset.html"], "In 88 cases the true diagnosis cannot be reached from the record. Filtered results leave them out.") },
        { id: "model", t: "The model", render: make("The model: Qwen3.5-9B", "An open language model. Text goes in, passes through a stack of layers as lists of numbers, and comes out as an answer. We read those numbers, and change them.", layers) },
        { id: "agents", t: "Two ways to ask", render: make("Two ways to ask", "The same model works as two agents.", agents, ["See a full example", "structure-stepwise.html"]) },
      ] },
      { id: "right", t: "Is it right?", s: "How often it finds the diagnosis", side: 1, kids: [
        { id: "grade", t: "Grade it yourself", render: make("Grade it yourself", "Every answer gets one of four grades. Full and partial count as right.", quiz) },
        { id: "accuracy", t: "How accurate is it?", badge: "3 of 4", render: make("Right for about 3 of 4 patients", "The true diagnosis is among the model's first three answers for about <b>three in four</b> patients.", accuracy, ["All results and comparisons", "results.html#accuracy"], "Filtered: without the 88 cases that cannot be solved from the record.") },
      ] },
      { id: "inside", t: "What does it know inside?", s: "Reading the model's activity", side: 1, kids: [
        { id: "probe", t: "What is a probe?", render: make("What is a probe?", "Inside the model, every patient becomes a list of 4,096 numbers. A <b>probe</b> looks for a straight line that separates cancer patients from the others.", probe, null, "Illustration, not real data.") },
        { id: "words", t: "Better than keywords", badge: "+15", render: make("The model knows more than the words", "The probe spots patients the model will call cancer with <b>79.8%</b> accuracy, 15 points better than looking at the words alone. Guessing gives 50%.", words, ["Every disease and every layer", "probe-results.html#groups"]) },
      ] },
      { id: "change", t: "Can we change its mind?", s: "Six experiments, with real patients", side: -1, kids: [
        { id: "steer", t: "What is steering?", render: make("What is steering?", "While the model reads a patient, we <b>push</b> its numbers toward the cancer group. Move the slider to push harder.", steer) },
        { id: "g-a", t: "All tests at once", group: true, kids: [
          { id: "a-probe", t: "Probe push", badge: "3 → 7", render: make("Probe push", "We push along the cancer direction at layer 15, with a size of 30%.", b => patient(b, [
            { ...LIVER, b: LIVER_B, a: { dx: "Prostate cancer, spread to the liver", why: "Now it uses the cancer history and the new liver spots. But it also claims <u>widespread bone disease</u>, which is not in the record.", rank: 1 }, grp: G14(7, 10) },
            { ...LUNG, b: LUNG_B, a: { dx: "Pneumonia after surgery", why: "Still right, but it adds <u>weight loss</u>, a <u>weak immune system</u> and <u>shadows on both lungs</u>. None of these are in the record.", rank: 1 }, grp: G15(8, 23) }]), ["See the full experiment", "probe-steering.html#blocks"], "Underlined: made up by the model.") },
          { id: "a-neg", t: "Push away from cancer", badge: "9 → 13", render: make("Push away from cancer", "The same direction, with a minus sign, for patients the model wrongly called cancer. Size 20%.", b => { patient(b, [
            { name: "", line: "A patient with fever, sore throat and body aches. The blood test shows almost no infection-fighting white cells.", truth: "a viral infection, with a passing drop in white cells", b: { dx: "Acute leukaemia", why: "Such low counts look like bone marrow failure.", rank: 5 }, a: { dx: "Acute viral infection", why: "Fever, sore throat and red eyes fit a virus, and the low count can be temporary.", rank: 1 }, grp: { title: "All 24 patients wrongly called cancer", n: 24, b: [9, 4], a: [13, 1] } }]);
            b.append(el(`<p style="margin-top:16px"><b>It has a price.</b> In 19 patients who do have cancer, the right diagnosis comes first less often: 14 → 8.</p>`)); }, ["See the full experiment", "probe-steering.html#negative"]) },
          { id: "a-sae", t: "One-feature push", badge: "3 → 6", render: make("One-feature push (SAE)", "Instead of the whole direction, we push a single small feature. Same patients as in the probe push.", b => { feature(b); patient(b, [
            { ...LIVER, b: LIVER_B, a: { dx: "Prostate cancer, spread to the liver", why: "It uses the many new liver spots on the scan, and makes nothing up.", rank: 1 }, grp: G14(6, 3) },
            { ...LUNG, b: LUNG_B, a: { dx: "Community-acquired pneumonia", why: "Fever, yellow sputum and raised white cells point to an infection. Nothing made up.", rank: 1 }, grp: G15(9, 1) }]); }, ["See the full experiment", "sae.html#a-sae"]) },
        ] },
        { id: "g-s", t: "Stepwise", group: true, kids: [
          { id: "s-probe", t: "Push in one round", badge: "1 → 8", render: make("Push in one round", "The stepwise agent chooses its own tests. We push only in <b>round 2</b> and watch what it asks for.", b => { patient(b, [
            { ...BLOOD, b: BLOOD_B, a: { dx: "The blood cancer, with thickened blood", why: "The blood count is dangerously low. That fits the blood cancer, not the heart alone.", rank: 1, rounds: [R1, { p: 1, dx: "Heart failure", t: "Asks for: <mark>blood count</mark>, blood proteins, vital signs" }, { ok: 1, dx: "Blood cancer", t: "Sees the very low blood count, stops and answers" }] }, grp: G22(8, 6) }]);
            b.append(el(`<p style="margin-top:16px"><b>Timing matters.</b> Pushing only in the final round helps less: 1 → 3 of 22. For this patient it stays at heart failure.</p>`)); }, ["See the full experiment", "probe-steering.html#s-probe"]) },
          { id: "s-cont", t: "Push in every later round", badge: "1 → 8", render: make("Push in every later round", "The same patient, but now the push stays on <b>from round 2 to the end</b>.", b => patient(b, [
            { ...BLOOD, b: BLOOD_B, a: { dx: "The blood cancer, with thickened blood", why: "The abnormal antibody confirms the blood cancer, and the thick blood explains the symptoms.", rank: 1, rounds: [R1, { p: 1, dx: "Heart failure", t: "Asks for: <mark>blood count</mark>, blood proteins, vital signs" }, { p: 1, ok: 1, dx: "Blood cancer", t: "Asks for: <mark>antibody test</mark>, total protein, metabolic panel" }, { p: 1, ok: 1, dx: "Blood cancer", t: "Stops and answers" }] }, grp: G22(8, 11) }]), ["See the full experiment", "probe-steering.html#s-continuous"], "As many patients gain as with one round, but the model makes up more: 11 findings against 6.") },
          { id: "s-sae", t: "One-feature push", badge: "1 → 5", render: make("One-feature push, stepwise", "The same patient again. We push the single feature only in <b>round 1</b>.", b => patient(b, [
            { ...BLOOD, b: BLOOD_B, a: { dx: "The blood cancer, with thickened blood", why: "A very high antibody level, thick blood and low blood counts all fit together.", rank: 1, rounds: [{ p: 1, dx: "Heart failure", t: "Asks for: vital signs, kidney tests, <mark>blood count</mark>" }, { ok: 1, dx: "Blood cancer", t: "Asks for: LDH, <mark>antibody level</mark>, a tumour marker" }, { ok: 1, dx: "Blood cancer", t: "Asks for: total protein, blood thickness, blood proteins" }, { ok: 1, dx: "Blood cancer", t: "Stops and answers" }] }, grp: G22(5, 5) }]), ["See the full experiment", "sae.html#s-sae"]) },
        ] },
        { id: "layer", t: "Readable is not steerable", render: make("Readable is not steerable", "Finding a signal does not mean the model uses it at that point. Compare two layers.", layer) },
        { id: "try", t: "Try every layer yourself", s: "Opens the full experiment", href: "probe-steering.html#blocks" },
      ] },
      { id: "sowhat", t: "So what?", s: "What we learned, and the limits", side: -1, kids: [
        { id: "learned", t: "What we learned", render: make("What we learned", "", learn([["The signal is there", "Cancer can be read from inside the model, better than from the words."], ["The model uses it", "Pushing the signal changes the diagnosis. A random push of the same size does not."], ["Missed cancers can be corrected", "The right diagnosis comes first for 7 instead of 3 of 14 patients, but the model also makes up findings."], ["Small and early is better", "One feature makes up far less, and in the stepwise agent an early push beats a late one."]]), ["Read the conclusion", "conclusion.html"]) },
        { id: "limits", t: "Limits", render: make("Limits", "This is research on a model, not a medical tool.", learn([["Small groups", "Each steering result rests on 14 to 24 patients."], ["One reader", "One AI-assisted reader graded the answers, without seeing which ones were pushed."], ["One model, one signal", "We tested Qwen3.5-9B, and mostly cancer."]])) },
        { id: "next", t: "What comes next", render: make("What comes next", "Make steering improve the diagnosis <b>without hurting</b> the cases the model already gets right, and test it on larger, more varied groups of patients.", null, ["Open the full site", "goal.html"]) },
      ] },
    ],
  };
})();

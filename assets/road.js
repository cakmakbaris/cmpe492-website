// The road page: the walk (road, character, step bar) and the interactive parts of each step.
// Counts come from road-data.js, steer-blocks-data.js and probe-layers.js. Aggregates and own-word summaries only.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const G = "var(--green)", ACC = "var(--acc)", ARW = `<svg class="ar" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13h19M15 6l7 7-7 7"/></svg>`;
  const seg = (name, label, opts, val) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}" data-ctl="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join("")}</div></div>`;
  // redraw a chart when its box changes width, so text keeps its size on every screen
  const onWidth = (el, draw) => { let w = 0; new ResizeObserver(() => { const n = Math.round(el.clientWidth); if (n && n !== w) { w = n; draw(); } }).observe(el); };
  // rebuild a widget without losing the keyboard focus
  const keep = (box, draw) => { const a = document.activeElement, k = box.contains(a) && a.dataset.f; draw(); if (k) { const n = box.querySelector(`[data-f="${k}"]`); if (n) n.focus({ preventScroll: true }); } };

  /* ================================================== the walk */
  (function () {
    const walk = $("walk"), svg = $("road"), bot = $("bot"), nav = $("nav"), steps = [...document.querySelectorAll(".step")];
    const ICON = [
      `<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/>`,
      `<ellipse cx="24" cy="11" rx="16" ry="6"/><path d="M8 11v26c0 3.300 7.200 6 16 6s16-2.700 16-6V11M8 24c0 3.300 7.200 6 16 6s16-2.700 16-6"/>`,
      `<rect x="17" y="4" width="14" height="12" rx="3"/><rect x="3" y="32" width="14" height="12" rx="3"/><rect x="31" y="32" width="14" height="12" rx="3"/><path d="M24 16v8M10 32v-8h28v8"/>`,
      `<circle cx="21" cy="21" r="15"/><path d="M32 32l12 12M14 22l5 5 9-11"/>`,
      `<path d="M5 24h30M25 12l12 12-12 12M44 8v32"/>`,
      `<circle cx="10" cy="10" r="4"/><circle cx="24" cy="10" r="4"/><circle cx="38" cy="10" r="4"/><circle cx="10" cy="24" r="4"/><circle cx="24" cy="24" r="6" fill="currentColor"/><circle cx="38" cy="24" r="4"/><circle cx="10" cy="38" r="4"/><circle cx="24" cy="38" r="4"/><circle cx="38" cy="38" r="4"/>`,
      `<path d="M5 44h40M11 44V28M23 44V16M35 44V6"/>`,
      `<path d="M14 6h20v14a10 10 0 01-20 0zM14 10H6c0 8 3 12 9 12M34 10h8c0 8-3 12-9 12M24 30v8M15 44h18l-3-6H18z"/>`];
    nav.innerHTML = steps.map((s, i) => `<a href="#${s.id}" aria-label="Step ${i + 1}: ${esc(s.dataset.name)}"><i>${i + 1}</i><span>${esc(s.dataset.name)}</span></a>`).join("");
    bot.innerHTML = `<div class="bub"></div><svg viewBox="0 0 74 92">
      <g class="lg" id="leg1"><path d="M30 66v17" stroke="#2C6350" stroke-width="7.500" stroke-linecap="round"/><path d="M28 86h9" stroke="#0F172A" stroke-width="7" stroke-linecap="round"/></g>
      <g class="lg" id="leg2"><path d="M44 66v17" stroke="#1F4D3A" stroke-width="7.500" stroke-linecap="round"/><path d="M42 86h9" stroke="#0F172A" stroke-width="7" stroke-linecap="round"/></g>
      <g id="body">
        <g id="arm1"><path d="M21 47l-6 12" stroke="#BCD6C8" stroke-width="7" stroke-linecap="round"/></g>
        <rect x="19" y="39" width="36" height="31" rx="11" fill="#FFFEFB" stroke="#1F4D3A" stroke-width="2.600"/>
        <path d="M37 47v13M30.500 53.500h13" stroke="#BC5A35" stroke-width="4.400" stroke-linecap="round"/>
        <g id="arm2"><path d="M53 47l6 12" stroke="#74B195" stroke-width="7" stroke-linecap="round"/></g>
        <path d="M37 10V4" stroke="#1F4D3A" stroke-width="2.600"/><circle cx="37" cy="4" r="3.600" fill="#BC5A35"/>
        <rect x="13" y="10" width="48" height="30" rx="13" fill="#4E8A6E" stroke="#1F4D3A" stroke-width="2.600"/>
        <g id="face"><rect x="20" y="16" width="34" height="18" rx="8.500" fill="#0F2C21"/><g id="eyes" fill="#D9F2E5"><circle cx="30" cy="24" r="3.200"/><circle cx="44" cy="24" r="3.200"/></g><path d="M33.500 29.500q3.500 2.600 7 0" stroke="#D9F2E5" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>
      </g></svg>`;
    const bub = bot.querySelector(".bub"), L1 = $("leg1"), L2 = $("leg2"), A1 = $("arm1"), A2 = $("arm2"), body = $("body"), face = $("face"), links = [...nav.children];
    let base, done, lanes = [], keys = [], total = 1, cur = 0, phase = 0, last = 0, raf = 0, sts = [], lean = 0;

    function build() {
      const W = walk.clientWidth, H = walk.scrollHeight, small = innerWidth <= 900, m = small ? 25 : Math.min(59, W * .05), R = small ? 25 : 46;
      const xl = m, xr = W - m, top0 = walk.getBoundingClientRect().top;
      lanes = steps.map((s, i) => { const r = s.querySelector(".lane").getBoundingClientRect(); return { y: r.top - top0 + r.height * (small ? .62 : .6), right: i % 2 === 0 }; });
      const probe = document.createElementNS("http://www.w3.org/2000/svg", "path"), len = d => { probe.setAttribute("d", d); return probe.getTotalLength(); };
      const first = small ? xl : xl + 40;
      let d = `M${first},${lanes[0].y}`;
      lanes.forEach((l, i) => {
        const x1 = l.right ? xr : xl, dir = l.right ? 1 : -1;
        l.a = i ? len(d) : 0;
        d += ` H${x1 - dir * R}`; l.b = len(d);
        const next = lanes[i + 1];
        if (next) d += ` Q${x1},${l.y} ${x1},${l.y + R} V${next.y - R} Q${x1},${next.y} ${x1 - dir * R},${next.y}`;
        else d += ` Q${x1},${l.y} ${x1},${l.y + R} V${H - (small ? 60 : 90)}`;
      });
      total = len(d);
      const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
      keys = [];
      lanes.forEach((l, i) => { keys.push([i ? l.y - vh * .66 : 0, l.a], [Math.max(l.y - vh * .24, i ? 0 : 60), l.b]); });
      keys.push([max - 4, total]);
      const pos = l => l.right ? xl + (small ? 60 : 210) : xr - (small ? 60 : 210), r = small ? 19 : 27, sc = small ? .8 : 1.15;
      svg.innerHTML = `<path class="r-base" d="${d}"/><path class="r-done" d="${d}" stroke-dasharray="${total} ${total + 99}"/><path class="r-mid" d="${d}"/>` +
        lanes.map((l, i) => { const x = pos(l), ix = l.right ? xr - (small ? 92 : 250) : xl + (small ? 54 : 195); return `<g class="ic" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" transform="translate(${ix},${l.y - (small ? 60 : 88)}) scale(${sc})">${ICON[i]}</g><g class="st"><circle cx="${x}" cy="${l.y}" r="${r}"/><text x="${x}" y="${l.y + (small ? 6 : 8)}">${i + 1}</text></g>`; }).join("") +
        `<g transform="translate(${steps.length % 2 ? xr : xl},${H - (small ? 60 : 90)})"><path d="M0 0V${small ? -98 : -130}" stroke="#0F172A" stroke-width="4"/><path transform="translate(0 ${small ? -42 : -74})" d="M2-56h30l-8 10 8 10H2z" fill="#BC5A35" stroke="none" style="fill:#BC5A35"/></g>`;
      [base, done] = svg.querySelectorAll("path"); sts = [...svg.querySelectorAll(".st")];
      lanes.forEach(l => { l.st = l.a + Math.abs(pos(l) - (l.right ? xl : xr)); });
      cur = target(); place(cur, 0); kick();
    }
    function target() {
      const s = scrollY;
      if (s <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) { const [a, b] = keys[i - 1], [c, e] = keys[i]; return b + (e - b) * (c > a ? (s - a) / (c - a) : 1); }
      return total;
    }
    function place(l, move) {
      const p = base.getPointAtLength(l), i = lanes.reduce((k, n, j) => l >= n.a - 1 ? j : k, 0), n = lanes[i], on = l <= n.b + 10, back = move < 0;
      done.style.strokeDashoffset = total - l;
      const dir = on ? (n.right !== back ? 1 : -1) : 0;
      lean += (dir - lean) * .18; if (!move) lean = dir;
      phase += Math.abs(move) / 13;
      const w = Math.min(1, Math.abs(move) / 2.5), a = Math.sin(phase) * 27 * w, up = Math.abs(Math.cos(phase)) * 3.4 * w;
      bot.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
      L1.setAttribute("transform", `rotate(${a} 30 64)`); L2.setAttribute("transform", `rotate(${-a} 44 64)`);
      A1.setAttribute("transform", `rotate(${-a * .9} 21 47)`); A2.setAttribute("transform", `rotate(${a * .9} 53 47)`);
      body.setAttribute("transform", `translate(0 ${-up}) rotate(${lean * 3 * w} 37 66)`); face.setAttribute("transform", `translate(${lean * 5} 0)`);
      sts.forEach((s, j) => s.classList.toggle("on", l >= lanes[j].st - 6));
      links.forEach((x, j) => { x.classList.toggle("on", j === i); x.classList.toggle("done", j < i); if (j === i) x.setAttribute("aria-current", "step"); else x.removeAttribute("aria-current"); });
      const show = on && l > n.a + (n.b - n.a) * .16 && l < n.b - (n.b - n.a) * .16;
      if (show && bub.dataset.i !== String(i)) { bub.dataset.i = i; bub.textContent = steps[i].dataset.say; }
      bub.classList.toggle("show", show);
    }
    function tick(t) {
      const dt = Math.min(50, t - last || 16); last = t;
      const goal = target(), gap = goal - cur, stepBy = still.matches ? gap : gap * (1 - Math.exp(-dt / 130));
      if (Math.abs(gap) < .4) { cur = goal; place(cur, 0); raf = 0; return; }
      cur += stepBy; place(cur, stepBy); raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    addEventListener("scroll", kick, { passive: true });
    let t; const again = () => { clearTimeout(t); t = setTimeout(build, 60); };
    new ResizeObserver(again).observe(walk); addEventListener("resize", again); if (document.fonts) document.fonts.ready.then(again);
    build();
  })();

  /* ================================================== tooltip */
  (function () {
    const tip = $("tip");
    addEventListener("pointermove", e => {
      const el = e.pointerType === "mouse" && e.target.closest && e.target.closest("[data-tip]");
      tip.hidden = !el; if (!el) return;
      tip.textContent = el.dataset.tip;
      tip.style.left = Math.min(innerWidth - tip.offsetWidth - 10, e.clientX + 14) + "px"; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px";
    }, { passive: true });
  })();

  /* ================================================== step 3: agents */
  const bx = (cls, b, s, extra = "") => `<div class="bx ${cls}"><b>${b}</b>${s ? `<small>${s}</small>` : ""}${extra}</div>`;
  $("flow-a").innerHTML = bx("", "Presentation", "complaint and history") + `<div class="ar" style="font-size:30px;line-height:1;text-align:center;font-weight:700">+</div>` + bx("", "All test results", "about 28 tests") + ARW + bx("m", "Qwen3.5-9B", "answers once") + ARW + bx("o", "Ranked diagnoses", "up to 5, with reasons");
  (function () {
    const dn = `<svg width="18" height="18" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3v19M6 15l7 7 7-7"/></svg>`;
    const b = (c, t) => `<div class="blk ${c}">${t}</div>`, rd = (n, inner, out) => `<div class="rd"><span>Round ${n}</span><div class="stk">${inner}</div><div class="out">${dn}${out}</div></div>`;
    $("flow-s").innerHTML =
      `<div class="card ver"><h4>Notes</h4><p>Every round is one fresh message with <b>all results so far</b> and a <b>short log of its earlier answers</b>.</p><div class="rounds">` +
      rd(1, b("p", "Patient"), "diagnoses, asks tests") + rd(2, b("p", "Patient") + b("r", "All results so far") + b("n", "Log: round 1"), "diagnoses, asks tests") + rd(3, b("p", "Patient") + b("r big", "All results so far") + b("n", "Log: rounds 1, 2"), "final diagnosis") + `</div></div>` +
      `<div class="card ver"><h4>Conversation</h4><p>One chat that keeps growing. Each message brings <b>only the new results</b>, and the model still sees <b>its own full earlier replies</b>.</p><div class="rounds">` +
      rd(1, b("p", "Patient"), "diagnoses, asks tests") + rd(2, b("p old", "Patient") + b("n old", "Reply 1") + b("r", "New results"), "diagnoses, asks tests") + rd(3, b("p old", "Patient") + b("n old", "Reply 1") + b("r old", "Results 2") + b("n old", "Reply 2") + b("r", "New results"), "final diagnosis") + `</div></div>`;
  })();
  (function () {
    // [patients, right first, right in the first three]; all patients with an answer, and the filtered set
    const R = [["All-tests", G, [671, 392, 495], [583, 392, 495]], ["Stepwise, notes", "var(--acc)", [675, 385, 526], [588, 372, 497]], ["Stepwise, conversation", "#D99A7E", [675, 378, 485], [587, 369, 458]]];
    let set = "all"; const box = $("acc"), ctl = $("acc-ctl");
    function draw() {
      const W = Math.max(280, box.clientWidth - 48), sm = W < 560, H = sm ? 300 : 330, t = 26, b = 34, l = 40, gw = (W - l) / 2, bw = Math.min(sm ? 38 : 96, gw / 3.7), y = v => t + (100 - v) / 100 * (H - t - b);
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top-1 and Top-3 accuracy of the three agents">`;
      for (const v of [0, 25, 50, 75, 100]) s += `<line class="gr" x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 8}" y="${y(v) + 5}" text-anchor="end">${v}%</text>`;
      ["Top-1", "Top-3"].forEach((n, g) => {
        const cx = l + gw * (g + .5), gap = sm ? 5 : 8;
        R.forEach(([name, col, all, fil], i) => { const q = set === "all" ? all : fil, v = 100 * q[g + 1] / q[0], x = cx + (i - 1) * (bw + gap) - bw / 2;
          s += `<rect x="${x}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="6" style="fill:${col}" data-tip="${name}, ${n}: ${q[g + 1]} of ${q[0]} patients"/><text class="vl" x="${x + bw / 2}" y="${y(v) - 7}" text-anchor="middle"${sm ? ' style="font-size:14px"' : ""}>${v.toFixed(1)}</text>`; });
        s += `<text class="lb" x="${cx}" y="${H - 8}" text-anchor="middle">${n}</text>`;
      });
      box.innerHTML = `<div class="leg">${R.map(r => `<span><i style="background:${r[1]}"></i>${r[0]}</span>`).join("")}</div>${s}</svg>`;
      ctl.innerHTML = seg("set", "Patients", [["all", "All (679)"], ["fil", "Filtered (591)"]], set);
    }
    ctl.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { set = b.dataset.v; draw(); ctl.querySelector(`[data-v=${set}]`).focus({ preventScroll: true }); } });
    onWidth(box, draw);
  })();

  /* ================================================== step 4: probes */
  const nums = `<div class="nums">${[.9, .3, .6, .2, .75, .45, .15, 1].map(o => `<i style="opacity:${o}"></i>`).join("")}</div>`;
  $("flow-p").innerHTML = bx("", "Patient record", "read by the model") + ARW + bx("m", "One layer of Qwen", "layers 0 to 31") + ARW + bx("", "4,096 numbers", "", nums) + ARW + bx("o", "Linear probe", "“cancer” or “not cancer”");
  (function () {
    const box = $("probe"), D = PROBE_LAYERS.filter(r => r.exp === "B");
    const RUN = { baseline: "All-tests", stepwise_all: "Stepwise, all rounds", stepwise_final: "Stepwise, final round" };
    const NAME = { CAN: "Cancer / mass", INF: "Infection", TRA: "Trauma / fracture", VAS: "Vascular", INFL: "Inflammatory", MET: "Metabolic / toxic", STR: "Structural", FUN: "Functional / psychiatric", CV: "Heart and vessels", NEU: "Nervous system", RES: "Lungs", GI: "Digestive", REN: "Kidney / urinary", MSK: "Bones and muscles", OBG: "Pregnancy / gynaecology", PSY: "Psychiatric", SKN: "Skin", HEM: "Blood", END: "Hormones / metabolism", SYS: "Whole body", OTH: "Other" };
    const ORD = { cause: ["CAN", "INF", "VAS", "STR", "TRA", "MET", "FUN", "INFL", "OTH"], system: ["GI", "NEU", "CV", "MSK", "REN", "RES", "SKN", "END", "HEM", "OBG", "PSY", "SYS", "OTH"] };
    const st = { axis: "cause", run: "baseline", cat: "CAN", layer: 15, pos: "input_mean" };
    const rec = (run, cat) => D.find(r => r.run === run && r.axis === st.axis && r.category === cat), p1 = v => (100 * v).toFixed(1);
    box.innerHTML = `<div class="ctl" data-r="c"></div><div class="card heat" data-r="t"></div><div class="card plot" data-r="l" style="margin-top:16px"></div><div class="pr-d" data-r="d"></div>`;
    const part = k => box.querySelector(`[data-r=${k}]`);
    function table() {
      part("c").innerHTML = seg("axis", "Group the diagnoses by", [["cause", "Cause"], ["system", "Organ system"]], st.axis);
      const cats = ORD[st.axis].filter(c => D.some(r => r.axis === st.axis && r.category === c));
      part("t").innerHTML = `<table><thead><tr><th>Layer ${st.layer}</th>${Object.values(RUN).map(n => `<th style="text-align:center">${n}</th>`).join("")}</tr></thead><tbody>${cats.map(c => `<tr><td>${NAME[c]}</td>${Object.keys(RUN).map(run => {
        const r = rec(run, c); if (!r) return `<td class="h no" data-tip="Fewer than 40 patients, too few to train on">–</td>`;
        const i = r.layers.indexOf(st.layer), a = r[st.pos].accuracy[i], g = a - r.keywords.accuracy, lv = Math.max(.08, Math.min(1, (a - .5) / .42)), on = run === st.run && c === st.cat;
        return `<td class="h"><button type="button" class="${lv > .88 ? "dk" : ""}" style="--l:${lv.toFixed(2)}" data-run="${run}" data-cat="${c}" data-f="h-${run}-${c}" aria-pressed="${on}" aria-label="${NAME[c]}, ${RUN[run]}: ${p1(a)}%, ${p1(g)} points against words"><b>${p1(a)}%</b><small>${g >= 0 ? "+" : "−"}${p1(Math.abs(g))}</small></button></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    }
    function curve() {
      const r = rec(st.run, st.cat), el = part("l"), W = Math.max(270, el.clientWidth - (el.clientWidth < 500 ? 32 : 48)), sm = W < 560, H = sm ? 270 : 330, l = 42, rt = 10, t = 14, b = 44, Ls = r.layers, A = r[st.pos].accuracy, kw = r.keywords.accuracy;
      const lo = .45, hi = Math.min(1, Math.ceil((Math.max(...A, kw) + .03) * 20) / 20), x = L => l + L / 31 * (W - l - rt), y = v => t + (hi - v) / (hi - lo) * (H - t - b), best = A.indexOf(Math.max(...A));
      let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Probe accuracy at every layer">`;
      for (let v = .5; v <= hi + 1e-9; v += .1) s += `<line class="gr" x1="${l}" x2="${W - rt}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 7}" y="${y(v) + 5}" text-anchor="end">${Math.round(v * 100)}%</text>`;
      for (const L of Ls) if (L % (sm ? 5 : 3) === 0 || L === 31 && !sm) s += `<text class="ax" x="${x(L)}" y="${H - b + 21}" text-anchor="middle">${L}</text>`;
      s += `<text class="ax" x="${(l + W) / 2}" y="${H - 3}" text-anchor="middle">Layer</text>`;
      s += `<line x1="${l}" x2="${W - rt}" y1="${y(kw)}" y2="${y(kw)}" style="stroke:var(--acc)" stroke-width="2.500" stroke-dasharray="7 6"/><line x1="${l}" x2="${W - rt}" y1="${y(.5)}" y2="${y(.5)}" style="stroke:var(--soft)" stroke-width="2" stroke-dasharray="2 5"/>`;
      s += `<line x1="${x(st.layer)}" x2="${x(st.layer)}" y1="${t}" y2="${H - b}" style="stroke:var(--sky)" stroke-width="${sm ? 9 : 20}" stroke-linecap="round"/><polyline points="${Ls.map((L, i) => `${x(L)},${y(A[i])}`)}" fill="none" style="stroke:${G}" stroke-width="3" stroke-linejoin="round"/>`;
      Ls.forEach((L, i) => { const on = L === st.layer; s += `<circle cx="${x(L)}" cy="${y(A[i])}" r="${on ? 8 : sm ? 3.6 : 5}" style="fill:${on ? ACC : "var(--card)"};stroke:${on ? "#fff" : G}" stroke-width="2.200"/><rect class="hot" x="${x(L) - (W - l) / 64}" y="${t}" width="${(W - l) / 32}" height="${H - t - b}" fill="transparent" data-layer="${L}" data-f="n-${L}" tabindex="${on ? 0 : -1}" role="button" aria-label="Layer ${L}: ${p1(A[i])}%" data-tip="Layer ${L}: ${p1(A[i])}%"/>`; });
      el.innerHTML = `<p class="ttl">${NAME[st.cat]}, ${RUN[st.run]}: every layer</p><div class="leg"><span><i class="ln" style="background:${G}"></i>Probe (best: ${p1(A[best])}% at layer ${Ls[best]})</span><span><i class="ln" style="background:${ACC}"></i>Words ${p1(kw)}%</span><span><i class="ln" style="background:var(--soft)"></i>Chance 50%</span></div>${s}</svg>`;
    }
    function detail() {
      const r = rec(st.run, st.cat), i = r.layers.indexOf(st.layer), p = r[st.pos], [tp, fp, fn, tn] = p.confusion[i], c = NAME[st.cat].toLowerCase(), k = r.keywords;
      const row = (n, a, pr, re, au) => `<tr><td>${n}</td>${[a, pr, re].map(v => `<td>${v == null ? "–" : p1(v) + "%"}</td>`).join("")}<td>${au == null ? "–" : au.toFixed(2)}</td></tr>`;
      part("d").innerHTML = `<div class="card"><h4>Confusion matrix, layer ${st.layer}</h4><div class="conf"><span></span><span>Probe: yes</span><span>Probe: no</span><span class="s">Model says<br>${esc(c)}</span><div class="ok"><b>${tp}</b>found</div><div class="no"><b>${fn}</b>missed</div><span class="s">Model says<br>something else</span><div class="no"><b>${fp}</b>false alarm</div><div class="ok"><b>${tn}</b>correct</div></div></div>` +
        `<div class="card"><h4>How good is it?</h4><table><thead><tr><th></th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>AUROC</th></tr></thead><tbody>${row("<b>Probe</b>", p.accuracy[i], p.precision[i], p.recall[i], p.auroc[i])}${row("Words", k.accuracy, k.precision, k.recall, k.auroc)}${row("Chance", .5, null, null, .5)}</tbody></table><p style="margin:14px 0 0"><b>Precision</b>: when the probe says yes, how often is it right? <b>Recall</b>: of all real yes cases, how many does it find? Counts are summed over 5 repeats.</p></div>`;
    }
    const all = () => keep(box, () => { table(); curve(); detail(); });
    box.addEventListener("click", e => {
      const h = e.target.closest("[data-cat]"), n = e.target.closest("[data-layer]"), a = e.target.closest("[data-ctl=axis] button");
      if (h) { st.cat = h.dataset.cat; st.run = h.dataset.run; all(); const q = part("l").getBoundingClientRect(); if (q.top > innerHeight - 260) scrollBy({ top: q.top - innerHeight * .3, behavior: still.matches ? "auto" : "smooth" }); }
      else if (n) { st.layer = +n.dataset.layer; all(); }
      else if (a && a.dataset.v !== st.axis) { st.axis = a.dataset.v; st.cat = ORD[st.axis][0]; st.run = "baseline"; all(); }
    });
    box.addEventListener("keydown", e => {
      const n = e.target.closest("[data-layer]"); if (!n) return;
      const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!s) return;
      e.preventDefault(); st.layer = Math.max(0, Math.min(31, st.layer + s)); all(); box.querySelector(`[data-f="n-${st.layer}"]`).focus({ preventScroll: true });
    });
    table(); detail(); onWidth(part("l"), curve);
  })();
  $("quiz").addEventListener("click", e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    $("qa").hidden = false;
    $("qa").innerHTML = `${b.dataset.a === "y" ? "That is what we thought too." : "Good instinct."} The layer where a signal is easiest to read is not always the layer where a push changes the answer. We tested both. <a href="#steering">See what happened ↓</a>`;
  });

  /* ================================================== line chart shared by the steering parts */
  // series: [{ name, col, v: [..] }], xs: labels. opt: { max, sel, pick, hot }
  function lines(W, H, xs, series, opt) {
    const l = 34, r = 20, t = 22, b = 34, n = xs.length, cw = (W - l - r) / n, x = i => l + cw * (i + .5), mx = opt.max, y = v => t + (mx - v) / mx * (H - t - b), st = mx > 16 ? 6 : 3;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(opt.label)}">`;
    if (opt.sel != null) s += `<rect x="${x(opt.sel) - cw / 2 + 3}" y="${t - 14}" width="${cw - 6}" height="${H - t + 10}" rx="12" style="fill:var(--acc-p)"/>`;
    for (let v = 0; v <= mx; v += st) s += `<line class="gr" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 9}" y="${y(v) + 5}" text-anchor="end">${v}</text>`;
    series.forEach((q, k) => {
      s += `<polyline points="${q.v.map((v, i) => `${x(i)},${y(v)}`)}" fill="none" style="stroke:${q.col}" stroke-width="${k ? 3.2 : 7}" stroke-linejoin="round" stroke-linecap="round"/>`;
    });
    xs.forEach((n0, i) => {
      const vs = series.map(q => q.v[i]);
      series.forEach((q, k) => {
        const v = q.v[i], other = vs[1 - k], same = other === v, upper = other == null || v > other || (same && k === 0);
        s += `<circle cx="${x(i)}" cy="${y(v)}" r="${same && k ? 4 : i === opt.sel ? 9 : 7}" style="fill:${same && k ? q.col : i === opt.sel ? q.col : "var(--card)"};stroke:${q.col}" stroke-width="3"/>`;
        const low = !upper && y(v) + 30 > H - b, near = low && y(v) - y(other) < 40;
        if (!(same && k)) s += `<text class="vl" x="${x(i) + (near ? 18 : 0)}" y="${y(v) + (near ? 5 : upper || low ? -14 : 26)}" text-anchor="middle">${v}</text>`;
      });
      s += `<text class="${i === opt.sel ? "lb" : "ax"}" x="${x(i)}" y="${H - 9}" text-anchor="middle">${n0}</text>`;
      if (opt.hot && i) s += `<rect class="hot" x="${x(i) - cw / 2}" y="0" width="${cw}" height="${H}" fill="transparent" data-dose="${i}" data-f="d-${i}" tabindex="0" role="button" aria-label="${n0} push" aria-pressed="${i === opt.sel}"/>`;
    });
    return s + `</svg>`;
  }

  /* ================================================== step 5: layer 15 or 24 */
  const sb = (g, L) => { const q = SB_DATA[g][L], c = a => [a[4], a[3], a[2], a[5]]; return { none: c(q.none), r10: c(q[10]), r20: c(q[20]), r30: c(q[30]) }; };
  $("l1524").innerHTML = `<div class="card"><p class="ttl">Which layer reads cancer better?</p><div class="rb g"><span>Layer 15<b>79.8%</b></span><i style="width:79.8%"></i></div><div class="rb"><span>Layer 24<b>83.3%</b></span><i style="width:83.3%"></i></div></div><div class="card pl"><p class="ttl">Which layer corrects more missed cancers?</p><div class="leg"><span><i class="ln" style="background:${G}"></i>Push at layer 15</span><span><i class="ln" style="background:#858B93"></i>Push at layer 24</span></div><div data-r="c"></div></div>`;
  (function () { const el = $("l1524").querySelector("[data-r=c]"), D = ["none", "r10", "r20", "r30"], a = sb("miss", 15), b = sb("miss", 24);
    onWidth(el, () => { el.innerHTML = lines(el.clientWidth, 240, ["No push", "10%", "20%", "30%"], [{ col: G, v: D.map(d => a[d][0]) }, { col: "#858B93", v: D.map(d => b[d][0]) }], { max: 9, label: "Patients with the right diagnosis first, out of 14 missed patients" }) + `<p style="margin:6px 0 0">Patients with the right diagnosis first, out of 14 with a missed cancer.</p>`; }); })();

  /* ================================================== the lab: pick an experiment, see the counts, read one patient */
  const MISS = { name: "Missed", desc: "These patients have cancer, but the model did not name it first. A push towards cancer should help them.", good: true };
  const UNREL = { name: "Unrelated", desc: "These patients have no cancer and nothing in the record points to one. A push should not change them.", good: false };
  const P10 = { r10: "10%", r20: "20%", r30: "30%" }, S5 = { r5: "5.5%", r11: "11%", r22: "22%" };
  const stepGroups = (T, ex) => ({ miss: { ...MISS, n: 22, get: s => ({ none: T.miss.none, ...T.miss[s] }), ex: ex + "_miss" }, unrel: { ...UNREL, n: 15, get: s => ({ none: T.unrel.none, ...T.unrel[s] }), ex: ex + "_unrel" } });
  const LABS = {
    probe: { a: { tab: "A – Probe", sub: "All-tests agent", desc: "We push the model <b>towards cancer</b> while it reads all the test results. Pick any layer.", dose: P10, layers: true,
        g: { miss: { ...MISS, n: 14, key: 31, get: (s, L) => sb("miss", L), ex: "a_miss" }, unrel: { ...UNREL, n: 15, key: 31, get: (s, L) => sb("unrel", L), ex: "a_unrel" } } },
      neg: { tab: "A – Probe / Negative Direction", sub: "All-tests agent", desc: "The same direction, but <b>away from cancer</b>, at layer 15.", dose: { r10: "−10%", r20: "−20%", r30: "−30%" }, minus: true,
        g: { wrong: { name: "Said cancer wrongly", desc: "The model called it cancer, but the true diagnosis is something else. A push away from cancer should help these patients.", good: false, n: 24, key: 46, get: () => ROAD_T.neg.wrong.d, ex: "neg_wrong" }, real: { name: "Really has cancer", desc: "The cancer is real. A push away from it should hurt these patients.", good: true, n: 19, key: 33, get: () => ROAD_T.neg.real.d, ex: "neg_real" } } },
      s: { tab: "S – Probe", sub: "Stepwise agent", desc: "We push towards cancer at layer 15 in <b>one round only</b>. The other rounds run without a push.", dose: P10, last: true, set: { r2only: "Round 2 only", final: "Final round only", r1only: "Round 1 only" }, g: stepGroups(ROAD_T.s, "s") },
      c: { tab: "S – Continuous Push", sub: "Stepwise agent", desc: "We push towards cancer at layer 15 and <b>keep pushing</b> until the last round.", dose: P10, last: true, set: { r2on: "From round 2 on", all: "All rounds" }, g: stepGroups(ROAD_T.s, "s") } },
    sae: { a: { tab: "A – SAE", sub: "All-tests agent", desc: "We push with <b>feature 49560</b> at layer 15 instead of the probe direction.", dose: S5, g: { miss: { ...MISS, n: 14, key: 31, get: () => ROAD_T.saeA.miss.d, ex: "sae_a_miss" }, unrel: { ...UNREL, n: 15, key: 31, get: () => ROAD_T.saeA.unrel.d, ex: "sae_a_unrel" } } },
      s: { tab: "S – SAE", sub: "Stepwise agent", desc: "The same feature in <b>one round</b> of the stepwise agent.", dose: S5, last: true, set: { r1only: "Round 1 only", r2only: "Round 2 only", final: "Final round only" }, g: stepGroups(ROAD_T.saeS, "sae_s") } },
  };
  const ORDN = ["Not in the list", "1st", "2nd", "3rd", "4th", "5th"];
  function lab(box, X, st) {
    const TWO = Object.keys(X).length;
    box.innerHTML = `<div class="tabs" style="${TWO === 2 ? "--k:2" : "--k:4"}" data-r="tabs"></div><p class="ldesc" data-r="desc"></p><div class="ctl" data-r="ctl"></div><p class="gdesc" data-r="gd"></p><div class="card strip" data-r="strip"></div><div class="lgrid"><div class="card pl"><div class="leg"><span><i class="ln" style="background:${G}"></i>Right diagnosis first</span><span><i class="ln" style="background:${ACC}"></i>Cancer named first</span></div><div data-r="plot"></div></div><div class="card tbl" data-r="table"></div></div>
      <div class="try"><svg width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="#A44A28" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 40V6M10 19L23 6l13 13"/></svg><div><h4>Try it yourself!</h4><p data-r="hint"></p></div></div><div data-r="ex" aria-live="polite"></div>`;
    const part = k => box.querySelector(`[data-r=${k}]`);
    const e = () => X[st.e], g = () => e().g[st.g], data = () => g().get(st.s, st.L), doses = () => Object.keys(e().dose).filter(d => data()[d]);
    function fix() {
      if (!e().g[st.g]) st.g = Object.keys(e().g)[0];
      if (e().set && !e().set[st.s]) st.s = Object.keys(e().set)[0];
      const d = doses(); if (!d.includes(st.d)) st.d = d[d.length - 1];
    }
    function plot() {
      const el = part("plot"), d = ["none", ...doses()], T = data(), n = g().n, W = Math.max(250, el.clientWidth);
      el.innerHTML = lines(W, W < 420 ? 270 : 300, d.map(k => k === "none" ? "No push" : e().dose[k]), [{ col: G, v: d.map(k => T[k][0]) }, { col: ACC, v: d.map(k => T[k][1]) }], { max: n > 20 ? 24 : n > 15 ? 21 : 15, sel: d.indexOf(st.d), hot: true, label: `Patients out of ${n}` }) + `<p style="margin:4px 0 0">Patients, out of ${n}. ${d.length === 2 ? "This setting was run at 30% only." : ""}</p>`;
    }
    function table() {
      const d = ["none", ...doses()], T = data(), q = g(), key = q.key ? ` <small style="color:var(--text);font-weight:400">of ${q.key}</small>` : "";
      const rows = [["Right diagnosis first", 0, 1], ["Cancer named first", 1, q.good ? 1 : -1], ["Key findings used" + key, 2, 1], ["Made-up findings", 3, -1]];
      part("table").innerHTML = `<table><thead><tr><th></th>${d.map(k => k === "none" ? "<th>No push</th>" : `<th><button type="button" data-dose="${d.indexOf(k)}" data-f="t-${k}" aria-pressed="${k === st.d}">${e().dose[k]}</button></th>`).join("")}</tr></thead><tbody>${rows.map(([n, i, up]) => `<tr><td>${n}</td>${d.map(k => { const v = T[k][i], c = v - T.none[i]; return `<td class="${k === st.d ? "sel" : ""}">${v}${k === "none" ? "" : `<small class="${!c ? "eq" : c * up > 0 ? "up" : "dn"}">${c ? (c > 0 ? "▲" : "▼") + Math.abs(c) : "same"}</small>`}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    }
    function strip() {
      const el = part("strip"); el.hidden = !e().layers; if (el.hidden) return;
      el.innerHTML = `<div class="hd"><button type="button" data-step="-1" data-f="s-1" aria-label="Previous layer">‹</button><b>Layer ${st.L}</b><button type="button" data-step="1" data-f="s1" aria-label="Next layer">›</button><p>Bar: missed patients who get cancer first at 30%</p></div><div class="bars">${Array.from({ length: 32 }, (_, L) => { const v = SB_DATA.miss[L][30][3]; return `<button type="button" data-l="${L}" data-f="l-${L}" aria-pressed="${L === st.L}" aria-label="Layer ${L}: ${v} of 14" data-tip="Layer ${L}: ${v} of 14"><i style="height:${Math.max(3, v / 9 * 78)}%"></i><small>${L % 5 === 0 || L === st.L && L % 5 > 1 && L % 5 < 4 ? L : ""}</small></button>`; }).join("")}</div>`;
    }
    function card(cls, k, a, q) {
      const ok = a[2] === 1;
      return `<div class="an ${cls}"><span class="k">${k}</span><h5>${esc(a[0])}</h5><span class="v ${ok ? "y" : "n"}">${ok ? "✓ Right diagnosis" : "✗ Not the right diagnosis"}</span><p>${esc(a[1])}</p><dl><dt>Right diagnosis in the list</dt><dd>${ORDN[a[2]]}</dd><dt>Key findings used</dt><dd>${a[3]}${q.key ? ` of ${q.key}` : ""}</dd><dt>Made-up findings</dt><dd class="${a[4] ? "bad" : ""}">${a[4]}</dd></dl></div>`;
    }
    function example(pop) {
      const q = ROAD_EX[g().ex], arm = (e().layers ? `L${st.L}_` : e().set ? st.s + "_" : "") + st.d, a = q.arms[arm], el = part("ex");
      const where = e().layers ? `Layer ${st.L}` : e().set ? e().set[st.s] : "Layer 15";
      el.innerHTML = `<div class="pt"><p><b>The patient:</b> ${esc(q.who)}</p><p><b>Right diagnosis:</b> ${esc(q.ref)}</p>${e().last ? "<p>Both answers are from the last round.</p>" : ""}</div><div class="ba${pop ? " pop" : ""}">${card("before", "No push", q.none, q)}${ARW}${card("after", `${where}, ${e().dose[st.d]} push`, a, q)}</div>`;
    }
    function all(pop) {
      fix();
      keep(box, () => {
        part("tabs").innerHTML = Object.entries(X).map(([k, v]) => `<button type="button" data-e="${k}" data-f="e-${k}" aria-pressed="${k === st.e}"><b>${v.tab}</b><small>${v.sub}</small></button>`).join("");
        part("desc").innerHTML = e().desc;
        part("ctl").innerHTML = seg("g", "Patients", Object.entries(e().g).map(([k, v]) => [k, `${v.name} (${v.n})`]), st.g) + (e().set ? seg("s", "Which rounds do we push?", Object.entries(e().set), st.s) : "");
        part("ctl").querySelectorAll("button").forEach(b => { b.dataset.f = "c-" + b.dataset.v; });
        part("gd").textContent = g().desc;
        part("hint").textContent = `Click ${e().layers ? "a layer or a push level" : e().set ? "a round setting or a push level" : "a push level"} above and see how the answer for one patient changes.`;
        strip(); plot(); table(); example(pop);
      });
    }
    box.addEventListener("click", ev => {
      const b = ev.target.closest("[data-e],[data-ctl] button,[data-l],[data-step],[data-dose]"); if (!b) return;
      if (b.dataset.e) st.e = b.dataset.e;
      else if (b.dataset.l) st.L = +b.dataset.l;
      else if (b.dataset.step) st.L = Math.max(0, Math.min(31, st.L + +b.dataset.step));
      else if (b.dataset.dose) st.d = doses()[b.dataset.dose - 1];
      else st[b.closest("[data-ctl]").dataset.ctl] = b.dataset.v;
      all(true);
    });
    box.addEventListener("keydown", ev => { const r = ev.target.closest("rect[data-dose],rect[data-layer]"); if (r && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); r.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
    all(false); onWidth(part("plot"), plot);
  }
  lab($("lab-probe"), LABS.probe, { e: "a", g: "miss", s: "", L: 15, d: "r30" });
  lab($("lab-sae"), LABS.sae, { e: "a", g: "miss", s: "", L: 15, d: "r11" });

  /* ================================================== step 6: SAE */
  $("flow-sae").innerHTML = bx("", "Activation at layer 15", "", nums) + ARW + bx("m", "SAE encoder", "splits it into features") + ARW + bx("o", "65,536 features", "about 100 are on", `<div class="dots">${Array.from({ length: 20 }, (_, i) => `<i class="${[3, 11, 17].includes(i) ? "on" : ""}"></i>`).join("")}</div>`) + ARW + bx("", "Each feature is a direction", "so we can push along it");
  (function () {
    const D = [["Bone fracture", 48931, .98], ["Seizure, epilepsy", 6220, .98], ["Pregnancy", 27444, .97], ["Biliary disease", 2956, .95], ["Psychosis", 36153, .95], ["Diabetes", 20042, .94], ["Abscess, infection", 28435, .94], ["Vertigo", 29231, .94], ["Major depression", 16132, .92], ["Stroke", 54849, .91], ["Arrhythmia", 26330, .91], ["Pancreatitis", 29477, .90], ["Colitis", 32830, .90], ["Heart failure", 22460, .89], ["Bleeding, ulcer", 52256, .84], ["Thrombosis", 7435, .84], ["Cancer", 54347, .80], ["Bowel obstruction", 19313, .80], ["Heart attack", 4514, .78], ["Anaemia", 33524, .77], ["Trauma", 60077, .75], ["Urinary infection", 16520, .71], ["Pneumonia", 15143, .69], ["Kidney disease", 23441, .66], ["Appendicitis", 17663, .35]];
    const half = Math.ceil(D.length / 2), order = matchMedia("(max-width: 900px)").matches ? D : D.slice(0, half).flatMap((d, i) => [d, D[i + half]]).filter(Boolean);
    $("sae-dis").innerHTML = order.map(([n, f, v]) => `<div class="dz ${n === "Cancer" ? "c" : v < .8 ? "w" : ""}" data-tip="Feature ${f}: AUROC ${v.toFixed(2)}"><span>${n}</span><span class="t"><i style="width:${v * 100}%"></i></span><b>${v.toFixed(2)}</b></div>`).join("");
    $("sift").innerHTML = [["65,536", "features. We average each one over the record of 647 patients."], ["47,700", "of them ever turn on. We rank them by how well they separate cancer patients, using two thirds of the patients."], ["6", "stay in the top 20 in at least 80% of 200 repeats. We test them on the other third."], ["1", "has the best test score: feature 49560, AUROC 0.87."]].map(([b, t]) => `<div><b>${b}</b>${t}</div>`).join("");
    $("six").innerHTML = [["49560", .87], ["15735", .83], ["5765", .82], ["26167", .81], ["8829", .77], ["38203", .71]].map(([f, v], i) => `<div class="${i ? "" : "pick"}"><b>${f}</b><strong>${v.toFixed(2)}</strong>test AUROC</div>`).join("");
  })();

  /* ================================================== step 7: all results */
  (function () {
    const T = ROAD_T, A = sb("miss", 15), U = sb("unrel", 15);
    // name, setting, main group [n, before, after], side group [n, before, after]; counts are [right, cancer, used, made-up]
    const R = [["A – Probe", "layer 15, 30%", "Missed", 14, A.none, A.r30, "Unrelated", 15, U.none, U.r30],
      ["A – Probe / Negative Direction", "layer 15, −20%", "Said cancer wrongly", 24, T.neg.wrong.d.none, T.neg.wrong.d.r20, "Really has cancer", 19, T.neg.real.d.none, T.neg.real.d.r20],
      ["A – SAE", "feature 49560, 11%", "Missed", 14, T.saeA.miss.d.none, T.saeA.miss.d.r11, "Unrelated", 15, T.saeA.unrel.d.none, T.saeA.unrel.d.r11],
      ["S – Probe", "round 2 only, 30%", "Missed", 22, T.s.miss.none, T.s.miss.r2only.r30, "Unrelated", 15, T.s.unrel.none, T.s.unrel.r2only.r30],
      ["S – Continuous Push", "all rounds, 30%", "Missed", 22, T.s.miss.none, T.s.miss.all.r30, "Unrelated", 15, T.s.unrel.none, T.s.unrel.all.r30],
      ["S – SAE", "round 1 only, 22%", "Missed", 22, T.saeS.miss.none, T.saeS.miss.r1only.r22, "Unrelated", 15, T.saeS.unrel.none, T.saeS.unrel.r1only.r22]];
    const box = $("sum-plot");
    onWidth(box, () => {
      const W = Math.max(270, box.clientWidth - (box.clientWidth < 500 ? 32 : 48)), sm = W < 640, l = sm ? 6 : 268, r = 34, rh = sm ? 104 : 78, t = 8, H = t + R.length * rh + 40, x = v => l + v / 100 * (W - l - r);
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of patients with the right diagnosis first, before and after the push">`;
      for (const v of [0, 25, 50, 75, 100]) s += `<line class="gr" x1="${x(v)}" x2="${x(v)}" y1="${t}" y2="${H - 34}"/><text class="ax" x="${x(v)}" y="${H - 12}" text-anchor="middle">${v}%</text>`;
      R.forEach((q, i) => {
        const y0 = t + i * rh, dy = sm ? 26 : 0;
        s += sm ? `<text class="lb" x="${l}" y="${y0 + 20}">${q[0]}</text>` : `<text class="lb" x="0" y="${y0 + 31}">${q[0]}</text><text class="ax" x="0" y="${y0 + 52}">${q[1]}</text>`;
        [[q[2], q[3], q[4], q[5], G, 24, 7.5], [q[6], q[7], q[8], q[9], "#9AA0A6", 52, 5.5]].forEach(([n, k, a, b, col, yy, rad]) => {
          const xa = x(100 * a[0] / k), xb = x(100 * b[0] / k), y = y0 + dy + yy, d = Math.sign(xb - xa);
          s += `<g data-tip="${q[0]}, ${n}: ${a[0]} → ${b[0]} of ${k}"><rect x="${Math.min(xa, xb) - 12}" y="${y - 13}" width="${Math.abs(xb - xa) + 24}" height="26" fill="transparent"/><line x1="${xa}" x2="${xb}" y1="${y}" y2="${y}" style="stroke:${col}" stroke-width="${rad * .75}"/><circle cx="${xa}" cy="${y}" r="${rad}" style="fill:var(--card);stroke:${col}" stroke-width="3"/><circle cx="${xb}" cy="${y}" r="${rad + 1}" style="fill:${col}"/><text class="vl" x="${d < 0 ? Math.max(xa, xb) + 14 : xb + 14}" y="${y + 5.5}" style="fill:${col === G ? G : "var(--soft)"}${col === G ? "" : ";font-size:15px"}">${a[0]} → ${b[0]} of ${k}</text></g>`;
        });
        if (i) s += `<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" class="gr"/>`;
      });
      box.innerHTML = `<div class="leg"><span><i style="background:${G}"></i>Patients we try to help</span><span><i style="background:#9AA0A6"></i>Patients who should not change</span><span>○ before, ● after</span></div>${s}</svg>`;
    });
    const ch = (a, b, up) => `${a} → ${b}`, cls = (a, b, up) => a === b ? "eq" : (b - a) * up > 0 ? "up" : "dn", td = (a, b, up) => `<td><b class="${cls(a, b, up)}" style="color:${a === b ? "" : (b - a) * up > 0 ? "#2B6B50" : "var(--acc-d)"}">${ch(a, b)}</b></td>`;
    $("sum-table").innerHTML = `<table><thead><tr><th>Experiment</th><th>Right diagnosis first</th><th>Key findings used</th><th>Made-up findings</th><th>Right first, other group</th></tr></thead><tbody>${R.map(q => `<tr><td><b>${q[0]}</b><small>${q[1]}</small></td>${td(q[4][0], q[5][0], 1)}${td(q[4][2], q[5][2], 1)}${td(q[4][3], q[5][3], -1)}${td(q[8][0], q[9][0], 1)}</tr>`).join("")}</tbody></table>`;
  })();
})();

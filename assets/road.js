// The road page: the walk (road, character, step bar) and the interactive parts of each step.
// Counts come from road-data.js, steer-blocks-data.js and probe-layers.js. Aggregates and own-word summaries only.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const G = "var(--green)", ACC = "var(--acc)", GREY = "#858B93", ARW = `<svg class="ar" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13h19M15 6l7 7-7 7"/></svg>`;
  const seg = (name, label, opts, val) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}" data-ctl="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join("")}</div></div>`;
  // redraw a chart when its box changes width, so text keeps its size on every screen
  const onWidth = (el, draw) => { let w = 0; new ResizeObserver(() => { const n = Math.round(el.clientWidth); if (n && n !== w) draw(); w = n; }).observe(el); };
  // phones: every step is a row of screens to swipe through. A switch shows one panel of a box at a time, patients open in a sheet
  const PH = matchMedia("(max-width: 620px)");
  const views = (names, on) => `<div class="vw m" role="group" aria-label="What to show">${names.map(([k, n]) => `<button type="button" data-vw="${k}" aria-pressed="${k === on}">${n}</button>`).join("")}</div>`;
  const view = (box, k) => { box.querySelectorAll("[data-vw]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vw === k)); box.querySelectorAll("[data-p]").forEach(p => p.classList.toggle("off", !p.dataset.p.split(" ").includes(k))); };
  const viewBox = (box, k) => { view(box, k); box.addEventListener("click", e => { const b = e.target.closest("[data-vw]"); if (b) view(box, b.dataset.vw); }); };
  const enter = ev => { const r = ev.target.closest("rect[data-pt],[data-row]"); if (r && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); r.dispatchEvent(new MouseEvent("click", { bubbles: true })); } };
  // rebuild a widget without losing the keyboard focus
  const keep = (box, draw) => { const a = document.activeElement, k = box.contains(a) && a.dataset.f; draw(); if (k) { const n = box.querySelector(`[data-f="${k}"]`); if (n) n.focus({ preventScroll: true }); } };

  // phones: 32 layers as a strip, ten in view. It starts at 10-19 and slides by itself when the chosen layer is outside
  function reel(host) {
    host.innerHTML = `<div class="rs"><div class="ri"></div>${[0, 10, 20, 22].map(f => `<i style="left:${f * 10}%"></i>`).join("")}</div><div class="rg">${[[0, "0–9"], [10, "10–19"], [20, "20–29"], [22, "22–31"]].map(([f, n]) => `<button type="button" data-fr="${f}" aria-label="Layers ${n}">${n}</button>`).join("")}</div>`;
    const sc = host.querySelector(".rs"), ri = host.querySelector(".ri"), bs = [...host.querySelectorAll("[data-fr]")]; let first = 10, w = 0;
    const paint = () => { const k = first <= 5 ? 0 : first <= 15 ? 1 : first < 21.5 ? 2 : 3; bs.forEach((b, i) => b.setAttribute("aria-pressed", i === k)); };
    const go = (f, soft) => { const left = f / 10 * sc.clientWidth; sc.scrollTo({ left, behavior: soft && !still.matches ? "smooth" : "instant" }); };
    sc.addEventListener("scroll", () => { if (!w || sc.clientWidth !== w) return; first = sc.scrollLeft / w * 10; paint(); }, { passive: true });
    new ResizeObserver(() => { const n = sc.clientWidth; if (n && n !== w) { const f = first; w = 0; go(f); w = n; first = f; paint(); } }).observe(sc);
    host.addEventListener("click", e => { const b = e.target.closest("[data-fr]"); if (b) go(+b.dataset.fr, true); });
    paint();
    return { width: () => sc.clientWidth, show: html => { ri.innerHTML = html; }, see: L => { if (L < first - .4 || L > first + 9.4) go(L >= 30 ? 22 : Math.floor(L / 10) * 10, true); } };
  }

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
      `<path d="M14 6h20v14a10 10 0 01-20 0zM14 10H6c0 8 3 12 9 12M34 10h8c0 8-3 12-9 12M24 30v8M15 44h18l-3-6H18z"/>`,
      `<path d="M8 40l3-11L33 7l8 8-22 22zM28 12l8 8M8 44h32"/>`];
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
      if (PH.matches) return;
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
      // the last lane may be too close to the end of the page: leave room to walk down to the flag
      const lk = keys.length, lim = max - Math.min(170, vh * .2); if (keys[lk - 1][0] > lim) { keys[lk - 1][0] = lim; keys[lk - 2][0] = Math.min(keys[lk - 2][0], lim - vh * .3); }
      keys.push([max - 4, total]);
      const pos = l => l.right ? xl + (small ? 60 : 210) : xr - (small ? 60 : 210), r = small ? 19 : 27, sc = small ? .8 : 1.15;
      svg.innerHTML = `<path class="r-base" d="${d}"/><path class="r-done" d="${d}" stroke-dasharray="${total} ${total + 99}"/><path class="r-mid" d="${d}"/>` +
        lanes.map((l, i) => { const x = pos(l), ix = l.right ? xr - (small ? 92 : 250) : xl + (small ? 54 : 195); return `<g class="ic" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" transform="translate(${ix},${l.y - (small ? 60 : 88)}) scale(${sc})">${ICON[i]}</g><g class="st"><circle cx="${x}" cy="${l.y}" r="${r}"/><text x="${x}" y="${l.y + (small ? 6 : 8)}">${i + 1}</text></g>`; }).join("") +
        `<g transform="translate(${steps.length % 2 ? xr : xl},${H - (small ? 60 : 90)})"><path d="M0 0V${small ? -98 : -130}" stroke="#0F172A" stroke-width="4"/><path transform="translate(0 ${small ? -42 : -74}) scale(${steps.length % 2 ? -1 : 1} 1)" d="M2-56h30l-8 10 8 10H2z" fill="#BC5A35" stroke="none" style="fill:#BC5A35"/></g>`;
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
    function pose(move) {
      phase += Math.abs(move) / 13;
      const w = Math.min(1, Math.abs(move) / 2.5), a = Math.sin(phase) * 27 * w, up = Math.abs(Math.cos(phase)) * 3.4 * w;
      L1.setAttribute("transform", `rotate(${a} 30 64)`); L2.setAttribute("transform", `rotate(${-a} 44 64)`);
      A1.setAttribute("transform", `rotate(${-a * .9} 21 47)`); A2.setAttribute("transform", `rotate(${a * .9} 53 47)`);
      body.setAttribute("transform", `translate(0 ${-up}) rotate(${lean * 3 * w} 37 66)`); face.setAttribute("transform", `translate(${lean * 5} 0)`);
    }
    function place(l, move) {
      const p = base.getPointAtLength(l), i = lanes.reduce((k, n, j) => l >= n.a - 1 ? j : k, 0), n = lanes[i], on = l <= n.b + 10, back = move < 0;
      done.style.strokeDashoffset = total - l;
      const dir = on ? (n.right !== back ? 1 : -1) : 0;
      lean += (dir - lean) * .18; if (!move) lean = dir;
      pose(move);
      bot.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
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
    function kick() { if (!raf && !PH.matches) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    addEventListener("scroll", kick, { passive: true });
    let t; const again = () => { clearTimeout(t); t = setTimeout(build, 60); };
    new ResizeObserver(again).observe(walk); addEventListener("resize", again); if (document.fonts) document.fonts.ready.then(again);
    build();

    /* ---------- phones: the road lies on top and the screens go sideways */
    const pages = [...walk.querySelectorAll(".pg")], own = pages.map(p => steps.indexOf(p.closest(".step")));
    const at = i => own.indexOf(i), size = i => own.filter(o => o === i).length;
    const strip = document.createElement("div"), foot = document.createElement("div"), home = bot.nextSibling;
    strip.className = "mt m"; foot.className = "mb m";
    strip.innerHTML = `<svg aria-hidden="true"></svg>`; foot.innerHTML = `<button type="button" class="bk" aria-label="Previous screen">‹</button><div class="wh" aria-live="polite"><b></b><span></span></div><button type="button" class="nx"></button><i class="mo" aria-hidden="true">↓</i>`;
    document.body.append(strip, foot);
    const bk = foot.querySelector(".bk"), nx = foot.querySelector(".nx"), ttl = foot.querySelector("b"), dots = foot.querySelector("span"), more = foot.querySelector(".mo");
    let X = [], ry = () => 0, mdone, mst = [], len = 1, mc = 0, mr = 0, ml = 0, here = -1, want = -1, wt = 0;
    const now = () => walk.scrollLeft / (walk.clientWidth || 1);
    // screens of a step share the stretch of road up to the next stop
    const along = p => { const k = Math.max(0, Math.min(pages.length - 1, Math.floor(p))), a = X[k], b = X[Math.min(k + 1, pages.length - 1)]; return a + (b - a) * (p - k); };
    function mbuild() {
      if (!PH.matches) return;
      const W = strip.clientWidth, x1 = 58, x2 = W - 56, gap = (x2 - x1) / (steps.length - 1), Y = 62, stop = i => i < 0 ? 22 : i >= steps.length ? W - 22 : x1 + gap * i;
      ry = x => Y + 4 * Math.sin((x - x1) / gap * Math.PI);
      X = pages.map((_, k) => { const i = own[k], n = i < 0 ? 1 : size(i), j = k - at(i), last = i === steps.length - 1; return stop(i) + (stop(i + 1) - stop(i)) * j / (last ? n - 1 : n); });
      let d = ""; for (let x = -12; x <= W + 12; x += 6) d += `${d ? "L" : "M"}${x},${ry(x).toFixed(1)}`;
      strip.firstChild.outerHTML = `<svg aria-hidden="true" width="${W}" height="88"><path class="r-base" d="${d}"/><path class="r-done" d="${d}"/><path class="r-mid" d="${d}"/>${steps.map((_, i) => `<g class="ms"><circle cx="${stop(i)}" cy="${ry(stop(i))}" r="13"/><text x="${stop(i)}" y="${ry(stop(i)) + 5}">${i + 1}</text></g>`).join("")}<path d="M${W - 12} ${ry(W - 12)}v-36" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/><path d="M${W - 13} ${ry(W - 12) - 36}h-19l5 6.500-5 6.500h19z" fill="#BC5A35"/></svg>`;
      strip.querySelectorAll("button").forEach(b => b.remove());
      steps.forEach((s, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Step ${i + 1}: ${s.dataset.name}`); b.style.cssText = `left:${stop(i) - gap / 2}px;width:${gap}px`; b.onclick = () => go(at(i)); strip.append(b); });
      mdone = strip.querySelector(".r-done"); mst = [...strip.querySelectorAll(".ms")]; len = mdone.getTotalLength();
      mc = along(now()); mplace(0); mark();
    }
    function mplace(move) {
      const W = strip.clientWidth; lean += (Math.sign(move) - lean) * .18; pose(move * 2.2);
      bot.style.transform = `translate3d(${mc}px,${ry(mc) - 6}px,0)`;
      mdone.style.strokeDasharray = `${len * (mc + 12) / (W + 24)} ${len}`;
      mst.forEach((g, i) => { const c = 58 + (W - 114) / (steps.length - 1) * i; g.classList.toggle("on", mc >= c - 3); });
    }
    function mark() {
      const k = Math.max(0, Math.min(pages.length - 1, Math.round(now()))); if (k !== here) {
        here = k; const i = own[k], n = i < 0 ? 0 : size(i), j = k - at(i);
        ttl.textContent = i < 0 ? "" : steps[i].dataset.name; dots.innerHTML = n > 1 ? Array.from({ length: n }, (_, q) => `<i class="${q === j ? "on" : ""}"></i>`).join("") : "";
        bk.disabled = !k; nx.hidden = k === pages.length - 1; nx.textContent = k ? "Next ›" : "Start ›";
        mst.forEach((g, q) => g.classList.toggle("cur", q === i));
        const say = i >= 0 && !j; if (say) bub.textContent = steps[i].dataset.say; bub.classList.toggle("show", say); bub.classList.toggle("lf", i > 3);
      }
      const p = pages[k]; more.classList.toggle("show", p.scrollHeight - p.clientHeight - p.scrollTop > 28);
    }
    function go(k) {
      k = Math.max(0, Math.min(pages.length - 1, k)); pages[k].scrollTop = 0;
      want = k; clearTimeout(wt); wt = setTimeout(() => { want = -1; }, 450); // a quick second tap counts from where the first one goes
      walk.scrollTo({ left: k * walk.clientWidth, behavior: still.matches || Math.abs(k - now()) > 1.5 ? "instant" : "smooth" });
    }
    function mtick(t) {
      const dt = Math.min(50, t - ml || 16), goal = along(now()), gap = goal - mc; ml = t;
      if (Math.abs(gap) < .15) { mc = goal; mplace(0); mr = 0; return; }
      const by = still.matches ? gap : gap * (1 - Math.exp(-dt / 110)); mc += by; mplace(by); mr = requestAnimationFrame(mtick);
    }
    const mkick = () => { if (PH.matches && !mr && X.length) { ml = performance.now(); mr = requestAnimationFrame(mtick); } };
    walk.addEventListener("scroll", e => { if (!PH.matches) return; if (e.target === walk) mkick(); mark(); }, { passive: true, capture: true });
    const from = () => want < 0 ? here : want; bk.onclick = () => go(from() - 1); nx.onclick = () => go(from() + 1);
    more.onclick = () => pages[here].scrollBy({ top: pages[here].clientHeight * .7, behavior: "smooth" });
    new ResizeObserver(() => { if (PH.matches) mark(); }).observe(walk); pages.forEach(p => new MutationObserver(() => PH.matches && mark()).observe(p, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] }));
    function mode() {
      if (PH.matches) { strip.append(bot); here = -1; scrollTo(0, 0); mbuild(); } else { walk.insertBefore(bot, home); bub.classList.remove("lf", "show"); build(); }
    }
    PH.addEventListener("change", mode);
    let mw = innerWidth; addEventListener("resize", () => { if (!PH.matches || innerWidth === mw) return; mw = innerWidth; const k = here; mbuild(); if (k > 0) walk.scrollTo({ left: k * walk.clientWidth, behavior: "instant" }); });
    if (PH.matches) mode();
  })();

  /* ================================================== phones: one patient in a sheet from below */
  const sheet = (function () {
    const el = document.createElement("div"); el.className = "sh m"; el.innerHTML = `<div class="bg"></div><div class="bd" role="dialog" aria-modal="true" aria-label="One patient, before and after the push" tabindex="-1"><div class="gb"><i></i><button type="button" aria-label="Close">✕</button></div><div class="in"></div></div>`;
    document.body.append(el);
    const bd = el.querySelector(".bd"), grab = el.querySelector(".gb"); let from = null, y0 = 0, dy = 0;
    const close = () => { if (!el.classList.contains("open")) return; el.classList.remove("open"); bd.style.transform = ""; if (from && from.isConnected) from.focus({ preventScroll: true }); };
    el.querySelector(".bg").onclick = close; grab.querySelector("button").onclick = close;
    addEventListener("keydown", e => { if (e.key === "Escape") close(); }); PH.addEventListener("change", close);
    grab.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; dy = 0; bd.style.transition = "none"; }, { passive: true });
    grab.addEventListener("touchmove", e => { dy = Math.max(0, e.touches[0].clientY - y0); bd.style.transform = `translateY(${dy}px)`; }, { passive: true });
    grab.addEventListener("touchend", () => { bd.style.transition = ""; if (dy > 70) close(); else bd.style.transform = ""; });
    return html => { if (!PH.matches) return; from = document.activeElement; const n = el.querySelector(".in"); n.innerHTML = html; n.scrollTop = 0; el.classList.add("open"); bd.focus({ preventScroll: true }); };
  })();

  /* ================================================== tooltip */
  (function () {
    const tip = $("tip");
    addEventListener("pointerdown", () => { tip.hidden = true; document.body.classList.remove("kb"); });
    addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) document.body.classList.add("kb"); });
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
    $("flow-s").innerHTML = views([["n", "Notes"], ["c", "Conversation"]], "n") +
      `<div class="card ver" data-p="n"><h4>Notes</h4><p>Every round is one fresh message with <b>all results so far</b> and a <b>short log of its earlier answers</b>.</p><div class="rounds">` +
      rd(1, b("p", "Patient"), "diagnoses, asks tests") + rd(2, b("p", "Patient") + b("r", "All results so far") + b("n", "Log: round 1"), "diagnoses, asks tests") + rd(3, b("p", "Patient") + b("r big", "All results so far") + b("n", "Log: rounds 1, 2"), "final diagnosis") + `</div></div>` +
      `<div class="card ver" data-p="c"><h4>Conversation</h4><p>One chat that keeps growing. Each message brings <b>only the new results</b>, and the model still sees <b>its own full earlier replies</b>.</p><div class="rounds">` +
      rd(1, b("p", "Patient"), "diagnoses, asks tests") + rd(2, b("p old", "Patient") + b("n old", "Reply 1") + b("r", "New results"), "diagnoses, asks tests") + rd(3, b("p old", "Patient") + b("n old", "Reply 1") + b("r old", "Results 2") + b("n old", "Reply 2") + b("r", "New results"), "final diagnosis") + `</div></div>`;
    viewBox($("flow-s"), "n");
  })();
  (function () {
    // [patients, right first, right in the first three]; all patients with an answer, and the filtered set
    const R = [["All-tests", G, [671, 392, 495], [583, 392, 495]], ["Stepwise, notes", "var(--acc)", [675, 385, 526], [588, 372, 497]], ["Stepwise, conversation", "#D99A7E", [675, 378, 485], [587, 369, 458]]];
    const box = $("acc");
    function draw() {
      const W = Math.max(280, box.clientWidth - 48), sm = W < 560, H = PH.matches ? 250 : sm ? 300 : 330, t = 26, b = 34, l = 40, gw = (W - l) / 2, bw = Math.min(sm ? 38 : 96, gw / 3.7), y = v => t + (90 - v) / 50 * (H - t - b);
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top-1 and Top-3 accuracy of the three agents">`;
      for (const v of [40, 50, 60, 70, 80, 90]) s += `<line class="gr" x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 8}" y="${y(v) + 5}" text-anchor="end">${v}%</text>`;
      ["Top-1", "Top-3"].forEach((n, g) => {
        const cx = l + gw * (g + .5), gap = sm ? 5 : 8;
        R.forEach(([name, col, all, fil], i) => { const v = 100 * all[g + 1] / all[0], f = 100 * fil[g + 1] / fil[0], x = cx + (i - 1) * (bw + gap) - bw / 2, fs = sm ? ` style="font-size:${bw < 36 ? 13 : 14}px"` : "";
          s += `<g data-tip="${name}, ${n}: ${all[g + 1]} of ${all[0]} patients, filtered ${fil[g + 1]} of ${fil[0]}"><rect x="${x}" y="${y(f)}" width="${bw}" height="${y(40) - y(f)}" rx="6" style="fill:${col}" opacity=".26"/><rect x="${x}" y="${y(v)}" width="${bw}" height="${y(40) - y(v)}" rx="6" style="fill:${col}"/><text class="vl fa" x="${x + bw / 2}" y="${y(f) - 7}" text-anchor="middle"${fs}>${f.toFixed(1)}</text><text class="vl${i < 2 ? " in" : ""}" x="${x + bw / 2}" y="${y(v) + 21}" text-anchor="middle"${fs}>${v.toFixed(1)}</text></g>`; });
        s += `<text class="lb" x="${cx}" y="${H - 8}" text-anchor="middle">${n}</text>`;
      });
      box.innerHTML = `<div class="leg">${R.map(r => `<span><i style="background:${r[1]}"></i>${r[0]}</span>`).join("")}</div><div class="leg"><span><i style="background:#5B6169"></i>All patients (679)</span><span><i style="background:#5B6169;opacity:.28"></i>Filtered set (591)</span></div>${s}</svg>`;
    }

    onWidth(box, draw);
  })();

  /* ================================================== step 4: probes */

  (function () {
    const box = $("probe"), D = PROBE_LAYERS.filter(r => r.exp === "B");
    const RUN = { baseline: "All-tests", stepwise_all: "Stepwise, all rounds", stepwise_final: "Stepwise, final round" };
    const NAME = { CAN: "Cancer / mass", INF: "Infection", TRA: "Trauma / fracture", VAS: "Vascular", INFL: "Inflammatory", MET: "Metabolic / toxic", STR: "Structural", FUN: "Functional / psychiatric", CV: "Heart and vessels", NEU: "Nervous system", RES: "Lungs", GI: "Digestive", REN: "Kidney / urinary", MSK: "Bones and muscles", OBG: "Pregnancy / gynaecology", PSY: "Psychiatric", SKN: "Skin", HEM: "Blood", END: "Hormones / metabolism", SYS: "Whole body", OTH: "Other" };
    const ORD = { cause: ["CAN", "INF", "VAS", "STR", "TRA", "MET", "FUN", "INFL", "OTH"], system: ["GI", "NEU", "CV", "MSK", "REN", "RES", "SKN", "END", "HEM", "OBG", "PSY", "SYS", "OTH"] };
    const st = { axis: "cause", run: "baseline", cat: "CAN", layer: 15, pos: "input_mean" };
    const rec = (run, cat) => D.find(r => r.run === run && r.axis === st.axis && r.category === cat), p1 = v => (100 * v).toFixed(1);
    box.innerHTML = `<div class="ctl" data-r="c"></div><div class="card heat" data-r="t"></div><div class="card plot" data-r="l" style="margin-top:16px"></div><div class="pr-d" data-r="d"></div>`;
    let rl = null;
    const part = k => box.querySelector(`[data-r=${k}]`);
    function table() {
      part("c").innerHTML = seg("axis", "Group the diagnoses by", [["cause", "Cause"], ["system", "Organ system"]], st.axis);
      const cats = ORD[st.axis].filter(c => D.some(r => r.axis === st.axis && r.category === c));
      part("t").innerHTML = `<table><thead><tr><th>Layer ${st.layer}</th>${Object.values(RUN).map(n => `<th style="text-align:center">${n}</th>`).join("")}</tr></thead><tbody>${cats.map(c => `<tr><td>${NAME[c]}</td>${Object.keys(RUN).map(run => {
        const r = rec(run, c); if (!r) return `<td class="h no" data-tip="Fewer than 40 patients, too few to train on">–</td>`;
        const i = r.layers.indexOf(st.layer), a = r[st.pos].accuracy[i], g = a - r.keywords.accuracy, lv = Math.max(.08, Math.min(1, (a - .5) / .42)), on = run === st.run && c === st.cat;
        return `<td class="h"><button type="button" class="${lv > .88 ? "dk" : ""}" style="--l:${lv.toFixed(2)}" data-run="${run}" data-cat="${c}" data-f="h-${run}-${c}" aria-pressed="${on}" aria-label="${NAME[c]}, ${RUN[run]}: ${p1(a)}%, ${p1(g)} points against words"><b>${p1(a)}%</b><small>${g >= 0 ? "+" : "−"}${p1(Math.abs(g))}</small></button></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    }
    // the axis starts just under the lowest value, so the ups and downs show; the chance line is drawn only when it is in range
    const span = (A, kw) => { const mn = Math.min(...A, kw), mx = Math.max(...A, kw), pad = Math.max(.01, (mx - mn) * .12), lo = mn - pad, hi = Math.min(1, mx + pad), st = hi - lo > .3 ? 10 : hi - lo > .12 ? 5 : 2, tk = []; for (let v = Math.ceil(lo * 100 / st) * st; v <= hi * 100; v += st) tk.push(v / 100); return { lo, hi, tk, ch: lo <= .5 }; };
    // the same curve on a phone: the axis stays, the layers slide
    function slide() {
      const r = rec(st.run, st.cat), el = part("l"), Ls = r.layers, A = r[st.pos].accuracy, kw = r.keywords.accuracy, best = A.indexOf(Math.max(...A)), i = Ls.indexOf(st.layer), { lo, hi, tk, ch } = span(A, kw);
      if (!rl) { el.innerHTML = `<div data-r="lh"></div><div class="rx"><svg data-r="la" width="38" height="236" aria-hidden="true"></svg><div class="rl"></div></div>`; rl = reel(el.querySelector(".rl")); }
      part("lh").innerHTML = `<p class="ttl">${NAME[st.cat]}, ${RUN[st.run]}</p><div class="hd"><button type="button" data-go="-1" data-f="g-1" aria-label="Previous layer">‹</button><b>Layer ${st.layer}<span class="ac">${p1(A[i])}%</span></b><button type="button" data-go="1" data-f="g1" aria-label="Next layer">›</button></div><div class="leg"><span><i class="ln" style="background:${G}"></i>Probe (best: ${p1(A[best])}% at layer ${Ls[best]})</span><span><i class="ln" style="background:${ACC}"></i>Words ${p1(kw)}%</span>${ch ? `<span><i class="ln" style="background:var(--soft)"></i>Chance 50%</span>` : ""}</div>`;
      const F = rl.width() || 280, cw = F / 10, W = cw * 32, H = 236, t = 28, b = 42, x = L => cw * (L + .5), y = v => t + (hi - v) / (hi - lo) * (H - t - b);
      const lf = st.layer % 10 === 0 || st.layer === 22, rt = st.layer % 10 === 9 || st.layer === 31; // the label stays inside its frame
      let ax = "", s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Probe accuracy at every layer">`;
      for (const v of tk) { s += `<line class="gr" x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}"/>`; ax += `<text class="ax" x="32" y="${y(v) + 5}" text-anchor="end">${Math.round(v * 100)}%</text>`; }
      s += `<rect x="${x(st.layer) - cw / 2 + 1}" y="4" width="${cw - 2}" height="${H - 24}" rx="9" style="fill:var(--acc-p)"/><line x1="0" x2="${W}" y1="${y(kw)}" y2="${y(kw)}" style="stroke:var(--acc)" stroke-width="2.500" stroke-dasharray="7 6"/>${ch ? `<line x1="0" x2="${W}" y1="${y(.5)}" y2="${y(.5)}" style="stroke:var(--soft)" stroke-width="2" stroke-dasharray="2 5"/>` : ""}<polyline points="${Ls.map((L, k) => `${x(L)},${y(A[k])}`)}" fill="none" style="stroke:${G}" stroke-width="3" stroke-linejoin="round"/>`;
      Ls.forEach((L, k) => { const on = L === st.layer; s += `<circle cx="${x(L)}" cy="${y(A[k])}" r="${on ? 9 : 6.5}" style="fill:${on ? ACC : G};stroke:var(--card)" stroke-width="2.200"/><text class="${on ? "lb" : "ax"}" x="${x(L)}" y="${H - 26}" text-anchor="middle">${L}</text><rect class="hot" x="${x(L) - cw / 2}" y="0" width="${cw}" height="${H}" fill="transparent" data-layer="${L}" data-f="n-${L}" tabindex="${on ? 0 : -1}" role="button" aria-label="Layer ${L}: ${p1(A[k])}%"/>`; });
      rl.show(s + `<text class="vl" x="${x(st.layer) + (lf ? -cw / 2 + 2 : rt ? cw / 2 - 2 : 0)}" y="${y(A[i]) - 16}" text-anchor="${lf ? "start" : rt ? "end" : "middle"}" style="fill:var(--acc-d)">${p1(A[i])}%</text></svg>`); part("la").innerHTML = ax; rl.see(st.layer);
    }
    function curve() {
      if (PH.matches) return slide();
      rl = null;
      const r = rec(st.run, st.cat), el = part("l"), W = Math.max(270, el.clientWidth - (el.clientWidth < 500 ? 32 : 48)), sm = W < 560, H = PH.matches ? 240 : sm ? 270 : 330, l = 42, rt = 10, t = 26, b = 44, Ls = r.layers, A = r[st.pos].accuracy, kw = r.keywords.accuracy;
      const { lo, hi, tk, ch } = span(A, kw), x = L => l + L / 31 * (W - l - rt), y = v => t + (hi - v) / (hi - lo) * (H - t - b), best = A.indexOf(Math.max(...A));
      let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Probe accuracy at every layer">`;
      for (const v of tk) s += `<line class="gr" x1="${l}" x2="${W - rt}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 7}" y="${y(v) + 5}" text-anchor="end">${Math.round(v * 100)}%</text>`;
      for (const L of Ls) if (L % (sm ? 5 : 3) === 0 || L === 31 && !sm) s += `<text class="ax" x="${x(L)}" y="${H - b + 21}" text-anchor="middle">${L}</text>`;
      s += `<text class="ax" x="${(l + W) / 2}" y="${H - 3}" text-anchor="middle">Layer</text>`;
      s += `<line x1="${l}" x2="${W - rt}" y1="${y(kw)}" y2="${y(kw)}" style="stroke:var(--acc)" stroke-width="2.500" stroke-dasharray="7 6"/>${ch ? `<line x1="${l}" x2="${W - rt}" y1="${y(.5)}" y2="${y(.5)}" style="stroke:var(--soft)" stroke-width="2" stroke-dasharray="2 5"/>` : ""}`;
      s += `<line x1="${x(st.layer)}" x2="${x(st.layer)}" y1="${t}" y2="${H - b}" style="stroke:var(--sky)" stroke-width="${sm ? 9 : 20}" stroke-linecap="round"/><polyline points="${Ls.map((L, i) => `${x(L)},${y(A[i])}`)}" fill="none" style="stroke:${G}" stroke-width="3" stroke-linejoin="round"/>`;
      Ls.forEach((L, i) => { const on = L === st.layer; s += `<circle cx="${x(L)}" cy="${y(A[i])}" r="${on ? 8 : sm ? 3.6 : 5}" style="fill:${on ? ACC : "var(--card)"};stroke:${on ? "#fff" : G}" stroke-width="2.200"/><rect class="hot" x="${x(L) - (W - l) / 64}" y="${t}" width="${(W - l) / 32}" height="${H - t - b}" fill="transparent" data-layer="${L}" data-f="n-${L}" tabindex="${on ? 0 : -1}" role="button" aria-label="Layer ${L}: ${p1(A[i])}%" data-tip="Layer ${L}: ${p1(A[i])}%"/>`; });
      { const v = A[Ls.indexOf(st.layer)]; s += `<text class="vl" x="${Math.max(l + 22, Math.min(W - 24, x(st.layer)))}" y="${y(v) - 15}" text-anchor="middle" style="fill:var(--acc-d);pointer-events:none">${p1(v)}%</text>`; }
      el.innerHTML = `<p class="ttl">${NAME[st.cat]}, ${RUN[st.run]}: every layer</p><div class="hd"><button type="button" data-go="-1" data-f="g-1" aria-label="Previous layer">‹</button><b>Layer ${st.layer}<span class="ac">${p1(A[Ls.indexOf(st.layer)])}%</span></b><button type="button" data-go="1" data-f="g1" aria-label="Next layer">›</button></div><div class="leg"><span><i class="ln" style="background:${G}"></i>Probe (best: ${p1(A[best])}% at layer ${Ls[best]})</span><span><i class="ln" style="background:${ACC}"></i>Words ${p1(kw)}%</span>${ch ? `<span><i class="ln" style="background:var(--soft)"></i>Chance 50%</span>` : ""}</div>${s}</svg>`;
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
      if (h) { st.cat = h.dataset.cat; st.run = h.dataset.run; all(); if (PH.matches) { const pg = box.closest(".pg"); pg.scrollTo({ top: pg.scrollTop + part("l").getBoundingClientRect().top - pg.getBoundingClientRect().top - 12, behavior: still.matches ? "instant" : "smooth" }); } }
      else if (n) { st.layer = +n.dataset.layer; all(); }
      else if (e.target.closest("[data-go]")) { st.layer = Math.max(0, Math.min(31, st.layer + +e.target.closest("[data-go]").dataset.go)); all(); }
      else if (a && a.dataset.v !== st.axis) { st.axis = a.dataset.v; st.cat = ORD[st.axis][0]; st.run = "baseline"; all(); }
    });
    box.addEventListener("keydown", e => {
      const n = e.target.closest("[data-layer]"); if (!n) return;
      const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!s) return;
      e.preventDefault(); st.layer = Math.max(0, Math.min(31, st.layer + s)); all(); box.querySelector(`[data-f="n-${st.layer}"]`).focus({ preventScroll: true });
    });
    table(); detail(); onWidth(part("l"), curve); PH.addEventListener("change", curve);
  })();
  $("quiz").addEventListener("click", e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    $("qa").hidden = false;
    $("qa").innerHTML = `${b.dataset.a === "y" ? "That is what we thought too." : "Good instinct."} The layer where a signal is easiest to read is not always the layer where a push changes the answer. We tested both. The next step shows what happened.`;
  });

  /* ================================================== line chart shared by the steering parts */
  // y is the share of the group, labels are patient counts. series: [{ id, name, col, n, v: [counts or null] }], xs: labels
  // opt: { max, sel: [series, x], hot, label }
  function lines(W, H, xs, series, opt) {
    const l = 46, r = 12, t = 26, b = 34, cw = (W - l - r) / xs.length, x = i => l + cw * (i + .5), mx = opt.max, y = v => t + (mx - v) / mx * (H - t - b), pc = (q, i) => q.v[i] == null ? null : 100 * q.v[i] / q.n, [sk, si] = opt.sel || [], dg = series.length > 1 ? Math.min(15, cw * .23) : 0, X = (i, k) => x(i) + (k ? dg : -dg);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(opt.label)}">`, hot = "";
    for (let v = 0; v <= mx; v += 25) s += `<line class="gr" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 8}" y="${y(v) + 5}" text-anchor="end">${v}%</text>`;
    series.map((q, k) => [q, k]).reverse().forEach(([q, k]) => {
      const at = xs.map((_, i) => i).filter(i => q.v[i] != null), gap = at.some((i, j) => j && i - at[j - 1] > 1);
      s += `<polyline points="${at.map(i => `${X(i, k)},${y(pc(q, i))}`).join(" ")}" fill="none" style="stroke:${q.col}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"${gap ? ' stroke-dasharray="3 9"' : ""}/>`;
    });
    xs.forEach((n0, i) => {
      const ys = series.map(q => pc(q, i) == null ? null : y(pc(q, i)));
      series.map((q, k) => [q, k]).reverse().forEach(([q, k]) => {
        const yy = ys[k], o = ys[1 - k]; if (yy == null) return;
        const on = k === sk && i === si, same = o != null && Math.abs(yy - o) <= 1, up = o == null || (same ? k === 0 : yy < o) || yy + 34 > H - b;
        if (on) s += `<circle class="ring" cx="${X(i, k)}" cy="${yy}" r="14.500" style="fill:var(--acc-p);stroke:${ACC}" stroke-width="3.500"/>`;
        s += `<circle cx="${X(i, k)}" cy="${yy}" r="8.500" style="fill:${q.col};stroke:var(--card)" stroke-width="2"/>`;
        s += `<text class="vl" x="${X(i, k)}" y="${yy + (up ? on ? -23 : -16 : on ? 34 : 28)}" text-anchor="middle" style="fill:${on ? "var(--acc-d)" : q.ink || q.col}">${q.v[i]}</text>`;
        if (opt.hot) { // each point owns half of its column: side by side when the two are close, otherwise above and below
          const near = o != null && Math.abs(o - yy) < 90, mid = o == null || near ? 0 : (o + yy) / 2, top = mid && yy > o ? mid : 0, end = mid && yy < o ? mid : H, x0 = near && k ? x(i) : x(i) - cw / 2, w0 = near ? cw / 2 : cw;
          hot += `<rect class="hot" x="${x0}" y="${top}" width="${w0}" height="${end - top}" fill="transparent" data-pt="${q.id},${i}" data-f="p-${q.id}-${i}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${q.name}, ${n0}: ${q.v[i]} of ${q.n}"/>`;
        }
      });
      s += `<text class="${i === si ? "lb" : "ax"}" x="${x(i)}" y="${H - 9}" text-anchor="middle">${n0}</text>`;
    });
    return s + hot + `</svg>`;
  }

  /* ================================================== step 5: layer 15 or 24 */
  const sb = (g, L) => { const q = SB_DATA[g][L], c = a => [a[4], a[3], a[2], a[5]]; return { none: c(q.none), r10: c(q[10]), r20: c(q[20]), r30: c(q[30]) }; };
  $("l1524").innerHTML = `<div class="card"><p class="ttl">Which layer reads cancer better?</p><div class="rb g"><span>Layer 15<b>79.8%</b></span><i style="width:79.8%"></i></div><div class="rb"><span>Layer 24<b>83.3%</b></span><i style="width:83.3%"></i></div></div><div class="card pl"><p class="ttl">Which layer corrects more missed cancers?</p><div class="leg"><span><i class="ln" style="background:${G}"></i>Push at layer 15</span><span><i class="ln" style="background:#858B93"></i>Push at layer 24</span></div><div data-r="c"></div></div>`;
  (function () { const el = $("l1524").querySelector("[data-r=c]"), D = ["none", "r10", "r20", "r30"], a = sb("miss", 15), b = sb("miss", 24);
    onWidth(el, () => { el.innerHTML = lines(el.clientWidth, PH.matches ? 185 : 240, ["No push", "10%", "20%", "30%"], [{ col: G, n: 14, v: D.map(d => a[d][0]) }, { col: GREY, ink: "var(--soft)", n: 14, v: D.map(d => b[d][0]) }], { max: 75, label: "Patients with the right diagnosis first, out of 14 missed patients" }) + `<p style="margin:6px 0 0">Patients with the right diagnosis first, out of 14 with a missed cancer.</p>`; }); })();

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
  // one patient, before and after
  // the same 14 missed patients, pushed with one feature or the other
  const DUEL = { a: { desc: "", dose: { r5: "5.5%", r11: "11%" }, who: "The same patient, pushed with", g: {
    ours: { name: "Feature 49560", desc: "Our feature. It follows the meaning of cancer.", n: 14, key: 31, get: () => { const { none, r5, r11 } = ROAD_T.saeA.miss.d; return { none, r5, r11 }; }, ex: "sae_a_miss" },
    word: { name: "Feature 54347", desc: "The feature described as cancer online. It fires on the word itself.", n: 14, key: 31, get: () => ROAD_T.word.d, ex: "sae_word" } } } };
  const ORDN = ["Not in the list", "1st", "2nd", "3rd", "4th", "5th"];
  function card(cls, k, a, q) {
    const ok = a[2] === 1;
    return `<div class="an ${cls}"><span class="k">${k}</span><h5>${esc(a[0])}</h5><span class="v ${ok ? "y" : "n"}">${ok ? "✓ Right diagnosis" : "✗ Not the right diagnosis"}</span><p>${esc(a[1])}</p><dl><dt>Right diagnosis in the list</dt><dd>${ORDN[a[2]]}</dd><dt>Key findings used</dt><dd>${a[3]}${q.key ? ` of ${q.key}` : ""}</dd><dt>Made-up findings</dt><dd class="${a[4] ? "bad" : ""}">${a[4]}</dd></dl></div>`;
  }
  const both = (a, b, label, q) => { const k = q.key ? ` of ${q.key}` : ""; return `<table class="cmp m"><thead><tr><th></th><th>No push</th><th>${label.split(", ").pop()}</th></tr></thead><tbody><tr><td>Right diagnosis in the list</td><td>${ORDN[a[2]]}</td><td>${ORDN[b[2]]}</td></tr><tr><td>Key findings used</td><td>${a[3]}${k}</td><td>${b[3]}${k}</td></tr><tr><td>Made-up findings</td><td>${a[4]}</td><td>${b[4]}</td></tr></tbody></table>`; };
  const pair = (q, arm, label, last, pop) => `<div class="pt"><p><b>The patient:</b> ${esc(q.who)}</p><p><b>Right diagnosis:</b> ${esc(q.ref)}</p>${last ? "<p>Both answers are from the last round.</p>" : ""}</div><div class="ba${pop ? " pop" : ""}">${card("before", "No push", q.none, q)}${ARW}${card("after", label, q.arms[arm], q)}</div>${both(q.none, q.arms[arm], label, q)}`;
  const TRY = `<div class="try"><svg width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="#A44A28" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 40V6M10 19L23 6l13 13"/></svg><div><h4>Try it yourself!</h4><p><span class="w">Click</span><span class="m">Tap</span> any point in the plot to see one patient of that group, before and after the push.</p></div></div>`;
  function lab(box, X, st) {
    const TWO = Object.keys(X).length;
    box.innerHTML = `<div class="tabs" style="${TWO === 2 ? "--k:2" : "--k:4"}" data-r="tabs"></div><p class="ldesc" data-r="desc"></p><div class="ctl" data-r="ctl"></div><div class="card strip" data-r="strip"></div><div class="grp" data-r="gd"></div><div class="lgrid"><div class="card m pat" data-r="pat"></div><div class="card pl"><p class="ttl">Right diagnosis named first</p><p class="m hint">Tap any point in the plot</p><div data-r="plot"></div><span class="tip l" data-r="tl" aria-hidden="true">←\u00a0Scroll left to see the patient</span><span class="tip r" data-r="tr" aria-hidden="true">Scroll right to see findings\u00a0→</span></div><div class="card tbl" data-r="table"></div></div>${TWO > 1 ? TRY : TRY.replace("one patient of that group, before and after the push", "how the answer for one patient changes with that feature")}<p class="m defs"><b>Key findings</b>: facts in the record that point to the right diagnosis. <b>Made-up findings</b>: facts in the answer that are not in the record. All answers were graded without knowing which push produced them.</p><div class="exb" data-r="ex" aria-live="polite"></div>`;
    let rl = null;
    const part = k => box.querySelector(`[data-r=${k}]`);
    // phones: patient, plot, findings side by side. It opens on the plot, and at rest the row is as tall as the card in view
    const row = box.querySelector(".lgrid"), cards = [...row.children]; let rw = 0, at = 1, tipT = 0;
    const spot = i => i === 0 ? 0 : i === 2 ? row.scrollWidth - row.clientWidth : cards[1].offsetLeft + cards[1].offsetWidth / 2 - cards[0].offsetLeft + 18 - row.clientWidth / 2;
    const tall = () => {
      if (!PH.matches) { row.style.height = ""; rw = 0; return; }
      const w = row.clientWidth; if (!w) return;
      if (w !== rw) { rw = w; row.scrollTo({ left: spot(at), behavior: "instant" }); }
      const x = row.scrollLeft; at = [0, 1, 2].reduce((a, b) => Math.abs(spot(b) - x) < Math.abs(spot(a) - x) ? b : a);
      row.style.height = cards[at].offsetHeight + 4 + "px";
    };
    const hush = () => { clearTimeout(tipT); part("tl").classList.remove("on"); part("tr").classList.remove("on"); };
    const tips = () => { if (!PH.matches) return; hush(); void box.offsetWidth; part("tl").classList.add("on"); part("tr").classList.add("on"); tipT = setTimeout(hush, 2800); };
    // the height changes only once the row is at rest: a change on the way makes Safari skip a card
    let rest = 0; row.addEventListener("scroll", () => { clearTimeout(rest); rest = setTimeout(tall, 110); if (rw && Math.abs(row.scrollLeft - spot(1)) > 50) hush(); }, { passive: true });
    const e = () => X[st.e], ids = () => Object.keys(e().g), get = k => e().g[k].get(st.s, st.L), doses = () => Object.keys(e().dose).filter(d => ids().some(k => get(k)[d])), col = i => i ? GREY : G;
    function fix() {
      if (!e().g[st.g]) st.g = ids()[0];
      if (e().set && !e().set[st.s]) st.s = Object.keys(e().set)[0];
      const d = doses().filter(k => get(st.g)[k]); if (!d.includes(st.d)) st.d = d[d.length - 1];
    }
    const name = k => k === "none" ? "No push" : e().dose[k];
    function plot() {
      const d = ["none", ...doses()], W = Math.max(250, part("plot").clientWidth);
      const ser = ids().map((k, i) => ({ id: k, name: e().g[k].name, col: col(i), ink: i ? "var(--soft)" : G, n: e().g[k].n, v: d.map(x => get(k)[x] ? get(k)[x][0] : null) }));
      const few = ids().filter(k => doses().filter(x => get(k)[x]).length === 1).map(k => e().g[k].name);
      part("plot").innerHTML = lines(W, PH.matches ? 236 : W < 420 ? 290 : 330, d.map(name), ser, { max: e().last ? 75 : 100, sel: [ids().indexOf(st.g), d.indexOf(st.d)], hot: true, label: "Share of patients with the right diagnosis first" }) + `<p style="margin:4px 0 0">Labels are numbers of patients${TWO === 1 ? ", out of 14 missed" : ""}.${few.length ? ` ${few.length === 2 ? "This setting" : few[0]}: run at 30% only.` : ""}</p>`;
    }
    function table() {
      const d = ["none", ...doses()];
      part("table").innerHTML = `<table><thead><tr><th>Findings</th>${d.map(k => `<th>${name(k)}</th>`).join("")}</tr></thead>${ids().map((k, i) => { const q = e().g[k], T = get(k);
        return `<tbody><tr class="gh"><th colspan="${d.length + 1}" style="color:${i ? "var(--soft)" : G}">${q.name}${q.key ? ` · ${q.key} key findings` : ""}</th></tr>${[["Key findings used", 2, 1], ["Made-up findings", 3, -1]].map(([n, c, up]) => `<tr><td>${n}</td>${d.map(x => { if (!T[x]) return "<td>–</td>"; const v = T[x][c], f = v - T.none[c]; return `<td class="${k === st.g && x === st.d ? "sel" : ""}">${v}${x === "none" ? "" : `<small class="${!f ? "eq" : f * up > 0 ? "up" : "dn"}">${f ? (f > 0 ? "▲" : "▼") + Math.abs(f) : "same"}</small>`}</td>`; }).join("")}</tr>`).join("")}</tbody>`; }).join("")}</table>`;
    }
    function strip() {
      const el = part("strip"); el.hidden = !e().layers; if (el.hidden) return;
      if (PH.matches) {
        if (!rl) { el.innerHTML = `<div data-r="sh"></div><div class="rl"></div>`; rl = reel(el.querySelector(".rl")); }
        part("sh").innerHTML = `<div class="hd"><button type="button" data-step="-1" data-f="s-1" aria-label="Previous layer">‹</button><b>Layer ${st.L}</b><button type="button" data-step="1" data-f="s1" aria-label="Next layer">›</button></div><p>Missed patients with the right diagnosis first at 30%, out of 14</p>`;
        rl.show(`<div class="bars">${Array.from({ length: 32 }, (_, L) => { const v = sb("miss", L).r30[0]; return `<button type="button" data-l="${L}" data-f="l-${L}" aria-pressed="${L === st.L}" aria-label="Layer ${L}: ${v} of 14"><i style="height:${Math.max(3, v / 8 * 78)}%"></i><small>${L}</small></button>`; }).join("")}</div>`); rl.see(st.L); return;
      }
      rl = null;
      el.innerHTML = `<div class="hd"><button type="button" data-step="-1" data-f="s-1" aria-label="Previous layer">‹</button><b>Layer ${st.L}</b><button type="button" data-step="1" data-f="s1" aria-label="Next layer">›</button><p>Bar: missed patients with the right diagnosis first at 30%</p></div><div class="bars">${Array.from({ length: 32 }, (_, L) => { const v = sb("miss", L).r30[0]; return `<button type="button" data-l="${L}" data-f="l-${L}" aria-pressed="${L === st.L}" aria-label="Layer ${L}: ${v} of 14" data-tip="Layer ${L}: ${v} of 14"><i style="height:${Math.max(3, v / 8 * 78)}%"></i><small>${L % 5 === 0 || L === st.L && L % 5 > 1 && L % 5 < 4 ? L : ""}</small></button>`; }).join("")}</div>`;
    }
    function example(pop) {
      const q = e().g[st.g], where = e().layers ? `Layer ${st.L}` : e().set ? e().set[st.s] : "Layer 15";
      part("ex").innerHTML = `<p class="who"><i style="background:${col(ids().indexOf(st.g))}"></i>${e().who || "One patient from the group"} <b>${q.name}</b></p>` + pair(ROAD_EX[q.ex], (e().layers ? `L${st.L}_` : e().set ? st.s + "_" : "") + st.d, `${where}, ${e().dose[st.d]} push`, e().last, pop);
      part("pat").innerHTML = `<p class="ttl">One patient, before and after</p>` + part("ex").innerHTML;
    }
    function all(pop) {
      fix();
      keep(box, () => {
        part("tabs").hidden = part("desc").hidden = TWO === 1;
        if (TWO > 1) part("tabs").innerHTML = Object.entries(X).map(([k, v]) => `<button type="button" data-e="${k}" data-f="e-${k}" aria-pressed="${k === st.e}"><b>${v.tab}</b><small>${v.sub}</small></button>`).join("");
        part("desc").innerHTML = e().desc;
        part("ctl").hidden = !e().set;
        part("ctl").innerHTML = e().set ? seg("s", "Which rounds do we push?", Object.entries(e().set), st.s) : "";
        part("ctl").querySelectorAll("button").forEach(b => { b.dataset.f = "c-" + b.dataset.v; });
        part("gd").innerHTML = ids().map((k, i) => `<p><i style="background:${col(i)}"></i><b>${e().g[k].name}${TWO > 1 ? ` (${e().g[k].n})` : ""}</b> ${e().g[k].desc}</p>`).join("");
        strip(); plot(); table(); example(pop);
      });
    }
    box.addEventListener("click", ev => {
      const b = ev.target.closest("[data-e],[data-ctl] button,[data-l],[data-step],[data-pt]"); if (!b) return;
      if (b.dataset.e) st.e = b.dataset.e;
      else if (b.dataset.l) st.L = +b.dataset.l;
      else if (b.dataset.step) st.L = Math.max(0, Math.min(31, st.L + +b.dataset.step));
      else if (b.dataset.pt) { const [k, i] = b.dataset.pt.split(","); st.g = k; if (+i) st.d = doses()[i - 1]; }
      else st[b.closest("[data-ctl]").dataset.ctl] = b.dataset.v;
      all(true); if (b.dataset.pt) tips();
    });
    box.addEventListener("keydown", enter);
    all(false); onWidth(part("plot"), plot); PH.addEventListener("change", () => { strip(); tall(); });
    { const o = new ResizeObserver(tall); o.observe(row); cards.forEach(c => o.observe(c)); }
  }
  lab($("lab-probe"), LABS.probe, { e: "a", g: "miss", s: "", L: 15, d: "r30" });
  lab($("lab-word"), DUEL, { e: "a", g: "word", s: "", L: 15, d: "r11" });
  lab($("lab-sae"), LABS.sae, { e: "a", g: "miss", s: "", L: 15, d: "r11" });

  /* ================================================== step 6: SAE */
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
    const R = [["A – Probe", "layer 15, 30%", "Missed", 14, A.none, A.r30, "Unrelated", 15, U.none, U.r30, "a_miss", "a_unrel", "L15_r30", "Layer 15, 30% push"],
      ["A – Probe / Negative Direction", "layer 15, −20%", "Said cancer wrongly", 24, T.neg.wrong.d.none, T.neg.wrong.d.r20, "Really has cancer", 19, T.neg.real.d.none, T.neg.real.d.r20, "neg_wrong", "neg_real", "r20", "Layer 15, −20% push"],
      ["A – SAE", "feature 49560, 11%", "Missed", 14, T.saeA.miss.d.none, T.saeA.miss.d.r11, "Unrelated", 15, T.saeA.unrel.d.none, T.saeA.unrel.d.r11, "sae_a_miss", "sae_a_unrel", "r11", "Layer 15, 11% push"],
      ["S – Probe", "round 2 only, 30%", "Missed", 22, T.s.miss.none, T.s.miss.r2only.r30, "Unrelated", 15, T.s.unrel.none, T.s.unrel.r2only.r30, "s_miss", "s_unrel", "r2only_r30", "Round 2 only, 30% push"],
      ["S – Continuous Push", "all rounds, 30%", "Missed", 22, T.s.miss.none, T.s.miss.all.r30, "Unrelated", 15, T.s.unrel.none, T.s.unrel.all.r30, "s_miss", "s_unrel", "all_r30", "All rounds, 30% push"],
      ["S – SAE", "round 1 only, 22%", "Missed", 22, T.saeS.miss.none, T.saeS.miss.r1only.r22, "Unrelated", 15, T.saeS.unrel.none, T.saeS.unrel.r1only.r22, "sae_s_miss", "sae_s_unrel", "r1only_r22", "Round 1 only, 22% push"]];
    const box = $("sum-plot"), sel = [0, 0];
    const draw = () => keep(box, () => {
      const W = Math.max(270, box.clientWidth - (box.clientWidth < 500 ? 32 : 48)), sm = W < 640, l = sm ? 6 : 268, r = 34, ph = PH.matches, rh = ph ? 92 : sm ? 126 : 100, t = 8, H = t + R.length * rh + 40, x = v => l + v / 100 * (W - l - r);
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of patients with the right diagnosis first, before and after the push">`;
      for (const v of [0, 25, 50, 75, 100]) s += `<line class="gr" x1="${x(v)}" x2="${x(v)}" y1="${t}" y2="${H - 34}"/><text class="ax" x="${x(v)}" y="${H - 12}" text-anchor="middle">${v}%</text>`;
      R.forEach((q, i) => {
        const y0 = t + i * rh, dy = ph ? 12 : sm ? 26 : 0;
        s += sm ? `<text class="lb" x="${l}" y="${y0 + 20}">${q[0]}</text>` : `<text class="lb" x="0" y="${y0 + 44}">${q[0]}</text><text class="ax" x="0" y="${y0 + 65}">${q[1]}</text>`;
        [[q[2], q[3], q[4], q[5], G, 28, 8.5, 0], [q[6], q[7], q[8], q[9], "#9AA0A6", ph ? 62 : 70, 7, 1]].forEach(([n, k, a, b, col, yy, rad, gi]) => {
          const xa = x(100 * a[0] / k), xb = x(100 * b[0] / k), y = y0 + dy + yy, d = Math.sign(xb - xa);
          const on = sel[0] === i && sel[1] === gi, c0 = on ? ACC : col, x0 = Math.min(xa, xb) - 16, x1 = Math.max(xa, xb) + 122;
          s += `<g class="hot" data-row="${i},${gi}" data-f="r-${i}-${gi}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${q[0]}, ${n}: ${a[0]} to ${b[0]} of ${k}"><rect x="${x0}" y="${y - 14}" width="${x1 - x0}" height="28" rx="14" style="fill:${on ? "var(--acc-p)" : "transparent"}"/><rect x="${l}" y="${y - (ph ? 17 : 21)}" width="${W - l}" height="${ph ? 34 : 42}" fill="transparent"/><line x1="${xa}" x2="${xb}" y1="${y}" y2="${y}" style="stroke:${c0}" stroke-width="${rad * .75}"/><circle cx="${xa}" cy="${y}" r="${rad}" style="fill:var(--card);stroke:${c0}" stroke-width="3"/><circle cx="${xb}" cy="${y}" r="${rad + 1}" style="fill:${c0}"/><text class="vl" x="${d < 0 ? Math.max(xa, xb) + 14 : xb + 14}" y="${y + 5.5}" style="fill:${on ? "var(--acc-d)" : col === G ? G : "var(--soft)"}${col === G ? "" : ";font-size:15px"}">${a[0]} → ${b[0]} of ${k}</text></g>`;
        });
        if (i) s += `<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" class="gr"/>`;
      });
      box.innerHTML = `<p class="ttl">Right diagnosis named first</p><p class="m hint">Tap a point to see one patient</p><div class="leg"><span><i style="background:${G}"></i>Patients we try to help</span><span><i style="background:#9AA0A6"></i>Patients who should not change</span><span>○ before, ● after</span></div>${s}</svg>`;
    });
    const ex = pop => { const q = R[sel[0]], g = sel[1]; $("sum-ex").innerHTML = `<p class="who"><i style="background:${g ? GREY : G}"></i>${q[0]}: one patient from the group <b>${q[g ? 6 : 2]}</b></p>` + pair(ROAD_EX[q[10 + g]], q[12], q[13], sel[0] > 2, pop); };
    $("sum-try").innerHTML = TRY; onWidth(box, draw); ex(false);
    box.addEventListener("click", ev => { const b = ev.target.closest("[data-row]"); if (!b) return; [sel[0], sel[1]] = b.dataset.row.split(",").map(Number); draw(); ex(true); sheet($("sum-ex").innerHTML); });
    box.addEventListener("keydown", enter);
    const ch = (a, b, up) => `${a} → ${b}`, cls = (a, b, up) => a === b ? "eq" : (b - a) * up > 0 ? "up" : "dn", td = (a, b, up, p) => `<td data-p="${p}"><b class="${cls(a, b, up)}" style="color:${a === b ? "" : (b - a) * up > 0 ? "#2B6B50" : "var(--acc-d)"}">${ch(a, b)}</b></td>`;
    $("sum-table").innerHTML = views([["h", "We try to help"], ["u", "Should not change"]], "h") + `<table><thead><tr class="w"><th></th><th colspan="2" style="color:${G}">Patients we try to help</th><th colspan="2" style="color:var(--soft)">Patients who should not change</th></tr><tr><th>Experiment</th><th data-p="h">Key findings used</th><th data-p="h">Made-up findings</th><th data-p="u">Key findings used</th><th data-p="u">Made-up findings</th></tr></thead><tbody>${R.map(q => `<tr><td><b>${q[0]}</b><small>${q[1]}</small></td>${td(q[4][2], q[5][2], 1, "h")}${td(q[4][3], q[5][3], -1, "h")}${td(q[8][2], q[9][2], 1, "u")}${td(q[8][3], q[9][3], -1, "u")}</tr>`).join("")}</tbody></table>`;
    viewBox($("sum-table"), "h");
  })();

  /* ================================================== the author's photo ends where the text ends, always 3 : 4 */
  (function () {
    const n = document.querySelector(".note"), tx = n.lastElementChild, fit = () => {
      if (innerWidth <= 900) return n.style.removeProperty("--pw");
      let a = Math.min(356, n.clientWidth * .45), b = n.clientWidth * .55;
      for (let i = 0; i < 12; i++) { const w = (a + b) / 2; n.style.setProperty("--pw", w + "px"); if (tx.offsetHeight > w * 4 / 3 + 2) a = w; else b = w; }
      n.style.setProperty("--pw", Math.round(b) + "px");
    };
    onWidth(n, fit); if (document.fonts) document.fonts.ready.then(fit);
  })();
})();

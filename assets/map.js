// Interactive map: tree layout, spring animation, camera, detail panel and guided tour. Content: map-content.js.
(function () {
  const $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const stage = $("stage"), world = $("world"), links = $("links"), panel = $("panel"), root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), wideQ = matchMedia("(min-width: 900px)");
  const all = [], byId = {}, seen = new Set();
  let wide = wideQ.matches, open = null, sel = null, tour = -1, lastFocus = null;
  const cam = { x: 0, y: 0, k: 1, tx: 0, ty: 0, tk: 1 };

  /* ---------- nodes ---------- */
  function add(d, parent, type) {
    const n = { d, id: d.id, parent, type, kids: [], x: 0, y: 0, o: 0, s: .7, vx: 0, vy: 0, tx: 0, ty: 0, to: 0, side: d.side || (parent && parent.side) || 1, branch: type === "branch" ? null : parent };
    n.br = type === "branch" ? n : parent && parent.br;
    n.el = document.createElement("div"); n.el.className = "node " + type;
    if (type === "root") {
      n.el.innerHTML = `<h1>${d.title}</h1><p>${d.sub}</p><button type="button" class="btn">Start the tour <span aria-hidden="true">→</span></button><div class="by">${d.by}</div>`;
      n.el.querySelector("button").addEventListener("click", () => startTour());
    } else {
      const tx = `<span class="tx"><b>${d.t}</b>${d.s ? `<small>${d.s}</small>` : ""}</span>`;
      const lead = type === "branch" ? `<span class="n">${MAP.tree.indexOf(d) + 1}</span>` : type === "leaf" ? `<span class="dot"></span>` : "";
      const tail = type === "branch" ? `<span class="chev"></span>` : d.badge ? `<span class="badge">${d.badge}</span>` : "";
      n.el.innerHTML = type === "group" ? `<div class="in">${tx}</div>` : d.href ? `<a class="in" href="${d.href}">${lead}${tx}<span class="badge" aria-hidden="true">↗</span></a>` : `<button type="button" class="in">${lead}${tx}${tail}</button>`;
      n.btn = n.el.querySelector(".in");
      if (type === "branch") { n.btn.setAttribute("aria-expanded", "false"); n.btn.addEventListener("click", () => toggle(n)); }
      else if (type === "leaf" && !d.href) n.btn.addEventListener("click", () => { tour = -1; go(n.id); });
      n.path = document.createElementNS(NS, "path"); links.append(n.path);
      n.pulse = document.createElementNS(NS, "circle"); n.pulse.setAttribute("r", 4); n.pulse.style.opacity = 0; links.append(n.pulse); n.ph = all.length * .37 % 1;
    }
    world.append(n.el); all.push(n); byId[n.id] = n;
    if (parent) parent.kids.push(n);
    (d.kids || (type === "root" ? d.tree : [])).forEach(k => add(k, n, type === "root" ? "branch" : k.group ? "group" : "leaf"));
    return n;
  }
  const R = add({ ...MAP, id: "root" }, null, "root");
  const leaves = all.filter(n => n.type === "leaf" && !n.d.href);
  const vis = n => n.type === "root" || n.type === "branch" || n.br === open;

  /* ---------- layout ---------- */
  function measure() {
    const W = Math.min(innerWidth, 640), pad = 16, ind = { root: 0, branch: 26, group: 52, leaf: 52 };
    all.forEach(n => {
      const deep = n.type === "leaf" && n.parent.type === "group";
      n.left = wide ? 0 : pad + ind[n.type] + (deep ? 24 : 0) + Math.max(0, (innerWidth - 640) / 2);
      n.w = wide ? { root: 330, branch: 268, group: 178, leaf: 262 }[n.type] : W - pad * 2 - ind[n.type] - (deep ? 24 : 0);
      n.el.style.width = n.w + "px"; n.h = n.el.offsetHeight;
    });
  }
  function layout(jump) {
    const list = n => n.kids.filter(vis);
    if (wide) {
      const gap = n => n.type === "branch" ? 26 : 13;
      const H = n => { const k = list(n); n.sh = Math.max(n.h, k.reduce((a, c) => a + H(c), 0) + Math.max(0, k.length - 1) * (k[0] ? gap(k[0]) : 0)); return n.sh; };
      const put = (n, x, y) => { n.tx = x; n.ty = y; const k = list(n); if (!k.length) return; let yy = y - (k.reduce((a, c) => a + c.sh, 0) + (k.length - 1) * gap(k[0])) / 2; k.forEach(c => { put(c, x + n.side * (n.w / 2 + 62 + c.w / 2), yy + c.sh / 2); yy += c.sh + gap(c); }); };
      R.tx = R.ty = 0;
      [1, -1].forEach(s => { const b = R.kids.filter(n => n.side === s); b.forEach(H); let y = -(b.reduce((a, c) => a + c.sh, 0) + (b.length - 1) * 30) / 2; b.forEach(n => { put(n, s * (R.w / 2 + 84 + n.w / 2), y + n.sh / 2); y += n.sh + 30; }); });
    } else {
      let y = 72; const put = n => { n.tx = n.left + n.w / 2; n.ty = y + n.h / 2; y += n.h + (n.type === "root" ? 22 : n.type === "branch" && !list(n).length ? 14 : 11); list(n).forEach(put); if (n.type === "branch" && list(n).length) y += 12; };
      put(R); stage.style.height = y + 60 + "px";
    }
    all.forEach(n => {
      const v = vis(n); n.to = v ? 1 : 0;
      if (v && n.el.hidden) { n.el.hidden = false; n.x = n.parent ? n.parent.x : n.tx; n.y = n.parent ? n.parent.y : n.ty; n.s = .7; n.o = 0; n.h = n.el.offsetHeight || n.h; }
      if (!v) { let p = n.parent; while (!vis(p)) p = p.parent; n.tx = p.tx; n.ty = p.ty; }
      if (jump || calm.matches) { n.x = n.tx; n.y = n.ty; n.o = n.to; n.s = 1; n.vx = n.vy = 0; if (!v) n.el.hidden = true; }
      n.el.classList.toggle("open", n === open); if (n.type === "branch") n.btn.setAttribute("aria-expanded", n === open);
      if (n.path) n.path.classList.toggle("on", n === open || n.br === open);
      n.el.inert = !v;
    });
    dirty = true;
  }

  /* ---------- animation loop ---------- */
  let dirty = true, last = 0;
  function linkPath(n) {
    const p = n.parent;
    if (wide) { const s = n.side, x0 = p.x + s * p.w / 2 * p.s, x1 = n.x - s * n.w / 2 * n.s, m = (x1 - x0) * .55; return `M${x0} ${p.y}C${x0 + m} ${p.y} ${x1 - m} ${n.y} ${x1} ${n.y}`; }
    const x0 = p.x - p.w / 2 + 12, y0 = p.y + p.h / 2 - 4, x1 = n.x - n.w / 2 * n.s, r = Math.max(0, Math.min(12, n.y - y0, x1 - x0));
    return `M${x0} ${y0}V${Math.max(y0, n.y - r)}Q${x0} ${n.y} ${x0 + r} ${n.y}H${x1}`;
  }
  function frame(t) {
    const dt = last ? Math.min(.3, (t - last) / 1000) : .016, sub = Math.max(1, Math.ceil(dt / .017)), h = dt / sub; last = t; let moving = false;
    all.forEach(n => {
      if (n.el.hidden) return;
      for (let i = 0; i < sub; i++) {   // small fixed steps keep the spring in real time on slow phones
        n.vx += ((n.tx - n.x) * 190 - n.vx * 25) * h; n.vy += ((n.ty - n.y) * 190 - n.vy * 25) * h; n.x += n.vx * h; n.y += n.vy * h;
      }
      const e = 1 - Math.exp(-dt * (n.to ? 10 : 17)); n.o += (n.to - n.o) * e; n.s += ((n.to ? 1 : .7) - n.s) * e;
      if (Math.abs(n.tx - n.x) + Math.abs(n.ty - n.y) + Math.abs(n.vx) * .02 + Math.abs(n.vy) * .02 < .06) { n.x = n.tx; n.y = n.ty; n.vx = n.vy = 0; } else moving = true;
      if (Math.abs(n.to - n.o) > .004) moving = true; else { n.o = n.to; n.s = n.to ? 1 : .7; }
      if (!n.to && n.o < .03) { n.el.hidden = true; n.o = 0; n.path.style.opacity = 0; n.pulse.style.opacity = 0; }
    });
    if (moving || dirty) {
      all.forEach(n => { if (n.el.hidden) return; n.el.style.transform = `translate(${n.x - n.w / 2}px,${n.y - n.h / 2}px) scale(${n.s})`; n.el.style.opacity = n.o; });
      all.forEach(n => { if (n.path && !n.el.hidden) { n.path.setAttribute("d", linkPath(n)); n.path.style.opacity = n.o; n.len = 0; } });
    }
    dirty = moving;
    if (!calm.matches) all.forEach(n => {   // signals travelling along the active links
      if (!n.path || n.el.hidden) return;
      const act = !moving && (open ? n === open || n.br === open : n.type === "branch");
      if (!act) { n.pulse.style.opacity = 0; return; }
      if (!n.len) n.len = n.path.getTotalLength();
      const u = (t / 2600 + n.ph) % 1.5; if (u > 1) { n.pulse.style.opacity = 0; return; }
      const q = n.path.getPointAtLength(n.len * u); n.pulse.setAttribute("cx", q.x); n.pulse.setAttribute("cy", q.y); n.pulse.style.opacity = Math.sin(Math.PI * u) * .9;
    });
    if (wide) {
      const e = calm.matches ? 1 : 1 - Math.exp(-dt * 6.5); cam.x += (cam.tx - cam.x) * e; cam.y += (cam.ty - cam.y) * e; cam.k += (cam.tk - cam.k) * e;
      world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; stage.style.backgroundPosition = `${cam.x}px ${cam.y}px`;
    }
    requestAnimationFrame(frame);
  }

  /* ---------- camera ---------- */
  function fit(focus, jump) {
    if (!wide) return;
    const l = (focus || all).filter(n => n.to), pad = 34, x0 = Math.min(...l.map(n => n.tx - n.w / 2)), x1 = Math.max(...l.map(n => n.tx + n.w / 2)), y0 = Math.min(...l.map(n => n.ty - n.h / 2)), y1 = Math.max(...l.map(n => n.ty + n.h / 2));
    const vw = innerWidth - (sel ? 484 : 0) - pad * 2, top = 66, vh = innerHeight - top - pad;
    cam.tk = Math.max(.5, Math.min(1.12, vw / (x1 - x0), vh / (y1 - y0)));
    cam.tx = pad + vw / 2 - cam.tk * (x0 + x1) / 2; cam.ty = top + vh / 2 - cam.tk * (y0 + y1) / 2;
    if (jump) { cam.x = cam.tx; cam.y = cam.ty; cam.k = cam.tk; }
  }
  const focusOpen = () => fit(sel && open ? all.filter(n => n === open || n.br === open) : open ? all.filter(n => n === R || n === open || n.br === open) : null);
  function zoom(f, cx = innerWidth / 2, cy = innerHeight / 2) { const k = Math.max(.35, Math.min(2, cam.tk * f)), r = k / cam.tk; cam.tx = cx - (cx - cam.tx) * r; cam.ty = cy - (cy - cam.ty) * r; cam.tk = k; }
  const pts = new Map(); let moved = 0, pinch = 0;
  stage.addEventListener("pointerdown", e => { if (!wide || e.button) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
  addEventListener("pointermove", e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; cam.x = cam.tx; cam.y = cam.ty; cam.k = cam.tk; return; }
    if (moved > 5) { stage.classList.add("drag"); cam.tx += dx; cam.ty += dy; cam.x += dx; cam.y += dy; }
  });
  ["pointerup", "pointercancel"].forEach(v => addEventListener(v, e => { pts.delete(e.pointerId); pinch = 0; stage.classList.remove("drag"); }));
  stage.addEventListener("click", e => { if (wide && moved > 5) { e.preventDefault(); e.stopPropagation(); } }, true);
  stage.addEventListener("dragstart", e => e.preventDefault());
  stage.addEventListener("wheel", e => { if (!wide) return; e.preventDefault(); if (e.ctrlKey || !e.deltaX && Math.abs(e.deltaY) > 40) zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .004), e.clientX, e.clientY); else { cam.tx -= e.deltaX; cam.ty -= e.deltaY; } }, { passive: false });
  stage.addEventListener("scroll", () => { if (wide) stage.scrollTop = stage.scrollLeft = 0; });
  document.querySelector(".tools").addEventListener("click", e => { const t = e.target.dataset.tool; if (t === "in") zoom(1.25); if (t === "out") zoom(.8); if (t === "fit") focusOpen(); });

  /* ---------- open and close ---------- */
  function toggle(n) {
    open = open === n ? null : n; if (sel && sel.br !== open) close();
    layout(); focusOpen();
    if (!wide && open) scrollTo({ top: Math.max(0, n.ty - n.h / 2 - 74), behavior: calm.matches ? "auto" : "smooth" });
  }
  const order = () => tour >= 0 ? MAP.tour.map(i => byId[i]) : leaves;
  function show(id) {
    const n = byId[id]; if (!n || n.type !== "leaf" || !n.d.render) return hide();
    if (!sel) lastFocus = document.activeElement;
    sel = n; seen.add(id); n.el.classList.add("seen-it");
    if (tour >= 0) { const i = MAP.tour.indexOf(id); if (i < 0) tour = -1; else tour = i; }
    all.forEach(m => m.el.classList.toggle("sel", m === n));
    open = n.br; layout(); focusOpen();
    if (!wide) scrollTo({ top: Math.max(0, n.ty - 130), behavior: "auto" });
    $("seen").innerHTML = `${seen.size} of ${leaves.length}<span> explored</span>`;
    $("p-where").textContent = tour >= 0 ? `Tour · ${tour + 1} of ${MAP.tour.length}` : n.br.d.t + (n.parent.type === "group" ? " · " + n.parent.d.t : "");
    const pg = $("p-prog"); pg.hidden = tour < 0; pg.innerHTML = MAP.tour.map((_, i) => `<i class="${i <= tour ? "on" : ""}"></i>`).join("");
    const b = $("p-body"); b.innerHTML = ""; n.d.render(b); b.scrollTop = 0; const h = b.querySelector("h2"); if (h) h.id = "p-title";
    const o = order(), i = o.indexOf(n), nx = o[i + 1]; $("p-prev").hidden = i < 1; $("p-next").textContent = nx ? (tour >= 0 ? "Next" : "Next: " + nx.d.t) : tour >= 0 ? "Explore the map" : "Back to the map";
    panel.hidden = false; panel.style.removeProperty("--dy"); panel.offsetWidth; panel.classList.add("show"); $("shade").classList.add("show"); root.classList.add("lock"); panel.focus({ preventScroll: true });
  }
  function hide() {
    if (!sel) return; sel.el.classList.remove("sel"); sel = null; tour = -1;
    panel.classList.remove("show"); $("shade").classList.remove("show"); root.classList.remove("lock"); focusOpen();
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }
  // The address keeps the open card, so the phone's back button closes it and a card can be shared.
  function go(id) { const u = "#" + id; if (sel) history.replaceState({ in: history.state && history.state.in }, "", u); else history.pushState({ in: true }, "", u); show(id); }
  function close() { if (history.state && history.state.in) history.back(); else history.replaceState(null, "", location.pathname + location.search); hide(); }
  addEventListener("popstate", () => { const id = location.hash.slice(1); id ? show(id) : hide(); });
  function startTour() { tour = 0; go(MAP.tour[0]); }
  function step(d) { const o = order(), n = o[o.indexOf(sel) + d]; n ? go(n.id) : close(); }
  $("p-x").addEventListener("click", close); $("shade").addEventListener("click", close);
  $("p-next").addEventListener("click", () => step(1)); $("p-prev").addEventListener("click", () => step(-1));
  addEventListener("keydown", e => { if (!sel || e.target.matches("input")) return; if (e.key === "Escape") close(); else if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") { if (order().indexOf(sel) > 0) step(-1); } });

  // phone: pull the sheet down to close it
  let y0 = null, dy = 0;
  [$("grab"), document.querySelector(".p-head")].forEach(g => g.addEventListener("pointerdown", e => { if (wide || e.target.closest("button")) return; y0 = e.clientY; dy = 0; panel.classList.add("pull"); g.setPointerCapture(e.pointerId); }));
  addEventListener("pointermove", e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.setProperty("--dy", dy + "px"); });
  ["pointerup", "pointercancel"].forEach(v => addEventListener(v, () => { if (y0 === null) return; y0 = null; panel.classList.remove("pull"); if (dy > 110) close(); else panel.style.setProperty("--dy", "0px"); }));

  /* ---------- start ---------- */
  function setup(jump) {
    wide = wideQ.matches; root.classList.toggle("wide-map", wide); root.classList.toggle("tall", !wide);
    if (wide) stage.style.height = ""; else { world.style.transform = ""; stage.style.backgroundPosition = ""; }
    all.forEach(n => { n.el.hidden = false; }); measure(); all.forEach(n => { if (!vis(n)) n.el.hidden = true; });
    layout(jump); focusOpen(); if (jump) fit(null, true);
  }
  let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (wide || wideQ.matches || innerWidth !== setup.w) { setup.w = innerWidth; setup(true); focusOpen(); } }, 120); });
  setup.w = innerWidth; setup(true);
  if (!calm.matches && !location.hash) { R.o = 0; R.s = .85; all.forEach(n => { if (n.type === "branch") { n.x = R.x; n.y = R.y; n.o = 0; n.s = .6; } }); }
  dirty = true; requestAnimationFrame(frame);
  if (document.fonts) document.fonts.ready.then(() => { measure(); all.forEach(n => { if (n.el.hidden && vis(n)) n.el.hidden = false; }); const h = all.filter(n => n.el.hidden); h.forEach(n => { n.el.hidden = false; }); measure(); h.forEach(n => { n.el.hidden = true; }); layout(); focusOpen(); });
  if (location.hash) show(location.hash.slice(1));
})();

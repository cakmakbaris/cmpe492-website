// Shared page components: in-page section nav (sidebar), experiment map, tab switches,
// patient-dot charts, patient bins, stacked bars and simple bars.
// Every number is an aggregate over patients; patient labels are short paraphrases, never record text.
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };

  // ------------------------------------------------------------ in-page nav in the sidebar
  // Lists the page's h3 headings (outside experiment panels and pop-ups) under the active page link.
  function buildSubNav() {
    const active = $(".toc a.active");
    if (!active) return null;
    return null; // sub-items in the sidebar are turned off on every page
    const heads = $$("main h3").filter(h => !h.closest(".exp, [hidden], .pop-src, .addl-exp, details, .ti-step, .xp, dialog") && !h.classList.contains("no-nav"));
    if (heads.length < 2) return null;
    const ol = document.createElement("ol");
    ol.className = "toc-sub";
    heads.forEach((h, i) => {
      if (!h.id) h.id = "s-" + (h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || i);
      const li = document.createElement("li");
      li.innerHTML = `<a href="#${h.id}">${esc(h.dataset.nav || h.textContent)}</a>`;
      ol.appendChild(li);
    });
    active.parentNode.appendChild(ol);
    // highlight the heading currently in view
    const links = $$("a", ol);
    const onScroll = () => {
      let cur = 0;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 140) cur = i; });
      links.forEach((a, i) => a.classList.toggle("here", i === cur));
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return ol;
  }
  const subNav = buildSubNav();

  // ------------------------------------------------------------ tabs: .tabs[data-tabs=g] + .tab[data-tabs=g][data-label]
  $$(".tabs[data-tabs]").forEach(bar => {
    const g = bar.dataset.tabs;
    const panes = $$(`.tab[data-tabs="${g}"]`);
    bar.classList.add("seg-ctl");
    bar.setAttribute("role", "radiogroup");
    const show = i => {
      panes.forEach((p, j) => { p.hidden = j !== i; });
      $$("button", bar).forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
    };
    panes.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "radio"); b.textContent = p.dataset.label;
      b.addEventListener("click", () => show(i));
      bar.appendChild(b);
    });
    show(0);
  });

  // ------------------------------------------------------------ segmented control helper
  function seg(box, labels, start, onPick, aria) {
    const bar = document.createElement("div");
    bar.className = "seg-ctl"; bar.setAttribute("role", "radiogroup"); bar.setAttribute("aria-label", aria || "Choose");
    const btns = labels.map((l, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "radio"); b.textContent = l;
      b.addEventListener("click", () => pick(i));
      bar.appendChild(b); return b;
    });
    function pick(i) { btns.forEach((b, j) => b.setAttribute("aria-checked", String(j === i))); onPick(i); }
    box.appendChild(bar);
    return pick;
  }

  // ------------------------------------------------------------ experiment map
  // window.EXP_MAP = {nodes:[{key,num,title,sub,x,y,lane}], edges:[[from,to,label,dx,dy]], origins:[{key,title,sub,x,y}]}
  function expMap(cfg) {
    const box = $("#exp-map");
    if (!box) return;
    const panels = $$(".exp[data-exp]");
    const addl = $$(".addl-exp[data-exp]");
    const nodeEls = {};
    if (cfg.picker) {
      // a row of selectable cards instead of the map
      box.setAttribute("role", "radiogroup");
      box.setAttribute("aria-label", "Choose an experiment");
      cfg.nodes.forEach(n => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "exp-card"; b.setAttribute("role", "radio");
        b.innerHTML = `<span class="exp-card-n">${n.num}</span><span class="exp-card-t">${esc(n.title)}</span><span class="exp-card-s">${esc(n.sub)}</span>`;
        b.addEventListener("click", () => select(n.key));
        box.appendChild(b);
        nodeEls[n.key] = b;
      });
    } else {
    const NW = cfg.NW || 196, NH = 70;
    const W = cfg.W || 1000, H = cfg.H || 300;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "map-svg", role: "group", "aria-label": "Map of the experiments; choose one to show it below" });
    const defs = svgEl("defs", {});
    const m = svgEl("marker", { id: "map-ah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
    m.appendChild(svgEl("path", { d: "M0,0 L10,5 L0,10 z", class: "map-ah" }));
    defs.appendChild(m); svg.appendChild(defs);
    const all = {};
    (cfg.origins || []).concat(cfg.nodes).forEach(n => { all[n.key] = n; });
    // lanes
    (cfg.lanes || []).forEach(l => {
      svg.appendChild(svgEl("text", { x: l.x, y: l.y, class: "map-lane" }, l.text));
    });
    // edges
    cfg.edges.forEach(([a, b, label, lx, ly]) => {
      const A = all[a], B = all[b];
      const x1 = A.x + NW, y1 = A.y + NH / 2, x2 = B.x, y2 = B.y + NH / 2;
      let d;
      if (Math.abs(y1 - y2) < 2) d = `M${x1},${y1} L${x2 - 4},${y2}`;
      else { const mx = (x1 + x2) / 2; d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 4},${y2}`; }
      svg.appendChild(svgEl("path", { d, class: "map-edge", "marker-end": "url(#map-ah)" }));
      if (label) {
        const t = svgEl("text", { x: lx != null ? lx : (x1 + x2) / 2, y: ly != null ? ly : Math.min(y1, y2) - 8, class: "map-elbl", "text-anchor": "middle" });
        String(label).split("\n").forEach((s, i) => t.appendChild(svgEl("tspan", { x: lx != null ? lx : (x1 + x2) / 2, dy: i ? 13 : 0 }, s)));
        svg.appendChild(t);
      }
    });
    // origin nodes (not clickable)
    (cfg.origins || []).forEach(n => {
      const g = svgEl("g", { class: "map-origin" });
      g.appendChild(svgEl("rect", { x: n.x, y: n.y, width: NW, height: NH, rx: 12 }));
      g.appendChild(svgEl("text", { x: n.x + 14, y: n.y + 29, class: "map-t" }, n.title));
      g.appendChild(svgEl("text", { x: n.x + 14, y: n.y + 49, class: "map-s" }, n.sub));
      svg.appendChild(g);
    });
    cfg.nodes.forEach(n => {
      const g = svgEl("g", { class: "map-node", tabindex: 0, role: "button", "aria-label": `Experiment ${n.num}: ${n.title}` });
      g.appendChild(svgEl("rect", { x: n.x, y: n.y, width: NW, height: NH, rx: 12, class: "map-box" }));
      g.appendChild(svgEl("circle", { cx: n.x + 22, cy: n.y + NH / 2, r: 13, class: "map-num" }));
      g.appendChild(svgEl("text", { x: n.x + 22, y: n.y + NH / 2 + 5, class: "map-numt", "text-anchor": "middle" }, n.num));
      const t = svgEl("text", { x: n.x + 44, y: n.y + 30, class: "map-t" });
      t.textContent = n.title; g.appendChild(t);
      g.appendChild(svgEl("text", { x: n.x + 44, y: n.y + 50, class: "map-s" }, n.sub));
      g.addEventListener("click", () => select(n.key));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n.key); } });
      svg.appendChild(g);
      nodeEls[n.key] = g;
    });
    box.appendChild(svg);
    }

    function select(key) {
      if (!nodeEls[key]) key = cfg.nodes[0].key;
      Object.entries(nodeEls).forEach(([k, g]) => { g.classList.toggle("on", k === key); if (cfg.picker) g.setAttribute("aria-checked", String(k === key)); });
      panels.forEach(p => { p.hidden = p.dataset.exp !== key; });
      addl.forEach(p => { p.hidden = p.dataset.exp !== key; });
      $$(".exp-name-now").forEach(e => { const n = cfg.nodes.find(n => n.key === key); e.textContent = `${n.num} · ${n.title}`; });
      if (subNav) $$(".toc-exp a", subNav).forEach(a => a.classList.toggle("on", a.dataset.exp === key));
      try { history.replaceState(null, "", "#" + key); } catch (e) { /* file:// */ }
      document.dispatchEvent(new CustomEvent("exp:shown", { detail: key }));
    }
    // sidebar: the experiments, nested under the "experiments" heading
    if (subNav) {
      const host = $$("a", subNav).find(a => a.getAttribute("href") === "#experiments");
      if (host) {
        const ol = document.createElement("ol");
        ol.className = "toc-exp";
        cfg.nodes.slice().sort((a, b) => a.num - b.num).forEach(n => {
          const li = document.createElement("li");
          li.innerHTML = `<a href="#experiments" data-exp="${n.key}">${n.num} · ${esc(n.short || n.title)}</a>`;
          li.firstChild.addEventListener("click", () => select(n.key));
          ol.appendChild(li);
        });
        host.parentNode.appendChild(ol);
      }
    }
    // "next experiment" buttons inside panels
    $$("[data-goto]").forEach(b => b.addEventListener("click", () => { select(b.dataset.goto); const p = $(`.exp[data-exp="${b.dataset.goto}"]`); if (p) p.scrollIntoView({ block: "start" }); }));
    const fromHash = location.hash.slice(1);
    select(nodeEls[fromHash] ? fromHash : cfg.nodes[0].key);
    // arriving from another page with #experiment: bring that experiment into view once
    if (nodeEls[fromHash] && document.referrer && !document.referrer.includes(location.pathname)) {
      const p = $(`.exp[data-exp="${fromHash}"]`);
      if (p) setTimeout(() => p.scrollIntoView({ block: "start" }), 60);
    }
  }
  if (window.EXP_MAP) expMap(window.EXP_MAP);

  // ------------------------------------------------------------ patient dots by strength
  // cfg: {arms:[labels], start, what, groups:[{name, n, k:[per arm or null], good:true|false, note, color}], foot(i) -> html}
  window.patientDots = function (id, cfg) {
    const box = document.getElementById(id);
    if (!box) return;
    box.classList.add("pd");
    const ctl = document.createElement("div"); ctl.className = "pd-ctl";
    ctl.innerHTML = `<span class="pd-ctl-l">${esc(cfg.armLabel || "Strength of the push")}</span>`;
    box.appendChild(ctl);
    const body = document.createElement("div"); body.className = "pd-body"; box.appendChild(body);
    const rows = cfg.groups.map(g => {
      const r = document.createElement("div"); r.className = "pd-row";
      r.innerHTML = `<div class="pd-lab"><b><i style="background:${g.color}"></i>${esc(g.name)}</b><span>${g.note || ""}</span></div><div class="pd-dots">${Array.from({ length: g.n }, () => '<span class="pd-dot"></span>').join("")}</div><div class="pd-num"></div>`;
      body.appendChild(r); return r;
    });
    const foot = document.createElement("p"); foot.className = "pd-foot"; box.appendChild(foot);
    const pick = seg(ctl, cfg.arms, cfg.start || 0, i => {
      cfg.groups.forEach((g, gi) => {
        const k = g.k[i], r = rows[gi];
        r.classList.toggle("na", k == null);
        $$(".pd-dot", r).forEach((d, j) => {
          d.className = "pd-dot" + (k != null && j < k ? (g.good ? " on good" : " on bad") : "");
        });
        $(".pd-num", r).innerHTML = k == null ? "not run" : `<b>${k}</b> of ${g.n}`;
        r.setAttribute("data-tip", k == null ? `${g.name}: not run at this strength` : `${g.name} · ${cfg.arms[i]}: ${k} of ${g.n} ${cfg.what}`);
      });
      foot.innerHTML = cfg.foot ? cfg.foot(i) : "";
    }, "Strength of the push");
    pick(cfg.start || 0);
  };

  // ------------------------------------------------------------ patients sorted into bins, per arm
  // cfg: {arms, start, patients:[[label, [[cat, rank] per arm]]], bins:[{name, test(cat,rank)}]}
  window.patientBins = function (id, cfg) {
    const box = document.getElementById(id);
    if (!box) return;
    box.classList.add("pb");
    const ctl = document.createElement("div"); ctl.className = "pd-ctl";
    ctl.innerHTML = `<span class="pd-ctl-l">${esc(cfg.armLabel || "Strength of the push")}</span>`;
    box.appendChild(ctl);
    const cols = document.createElement("div"); cols.className = "pb-cols"; box.appendChild(cols);
    const colEls = cfg.bins.map(b => {
      const c = document.createElement("div"); c.className = "pb-col " + (b.cls || "");
      c.innerHTML = `<div class="pb-h"><b>${esc(b.name)}</b><span class="pb-n"></span></div><div class="pb-items"></div>`;
      cols.appendChild(c); return c;
    });
    const CATN = { F: "full match", P: "partial match", R: "related only", U: "unrelated" };
    const chips = cfg.patients.map(([label]) => { const s = document.createElement("span"); s.className = "pb-chip"; s.textContent = label; return s; });
    const binOf = (cat, rank) => cfg.bins.findIndex(b => b.test(cat, rank));
    const foot = document.createElement("p"); foot.className = "pd-foot"; box.appendChild(foot);
    const pick = seg(ctl, cfg.arms, cfg.start || 0, i => {
      const first = new Map(chips.map(c => [c, c.getBoundingClientRect()]));
      let up = 0, down = 0;
      const counts = cfg.bins.map(() => 0);
      cfg.patients.forEach(([label, arms], p) => {
        const [cat, rank] = arms[i], [c0, r0] = arms[0];
        const b = binOf(cat, rank), b0 = binOf(c0, r0);
        counts[b]++;
        const chip = chips[p];
        chip.className = "pb-chip" + (i === 0 ? "" : b < b0 ? " up" : b > b0 ? " down" : "");
        if (i && b < b0) up++; if (i && b > b0) down++;
        chip.setAttribute("data-tip", `${label} · ${cfg.arms[i]}: first diagnosis ${CATN[cat]}; ` + (rank ? `right diagnosis at #${rank}` : "right diagnosis not in the top 5"));
        $(".pb-items", colEls[b]).appendChild(chip);
      });
      colEls.forEach((c, j) => { $(".pb-n", c).textContent = counts[j] + " of " + cfg.patients.length; });
      // slide chips from their old place
      chips.forEach(c => {
        const a = first.get(c), b = c.getBoundingClientRect();
        if (!a || !a.width) return;
        const dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        c.style.transition = "none"; c.style.transform = `translate(${dx}px,${dy}px)`;
        requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = ""; c.style.transform = ""; }));
      });
      foot.innerHTML = i === 0 ? "Without the push. Choose a strength to see who moves." :
        `Compared with no push: <b class="good-t">${up} moved up</b>, <b class="bad-t">${down} moved down</b>, ${cfg.patients.length - up - down} stayed in the same column.`;
    }, "Strength of the push");
    pick(cfg.start || 0);
  };

  // ------------------------------------------------------------ stacked bars
  // rows: [{label, sub, n, segs:[[count, cls, text]]}], keys: [[cls, text]]
  window.stackBars = function (id, cfg) {
    const box = document.getElementById(id);
    if (!box) return;
    let h = cfg.keys ? `<div class="dx-key">${cfg.keys.map(([c, t]) => `<span><i class="b sb-${c}"></i>${esc(t)}</span>`).join("")}</div>` : "";
    h += `<div class="sb">` + cfg.rows.map(r => {
      const n = r.n || r.segs.reduce((a, s) => a + s[0], 0);
      return `<div class="sb-row"><div class="sb-lab"><b>${esc(r.label)}</b>${r.sub ? `<span>${esc(r.sub)}</span>` : ""}</div><div class="sb-bar">` +
        r.segs.filter(s => s[0] > 0).map(([k, c, t]) => `<span class="sb-seg sb-${c}" style="flex:${k}" data-tip="${esc(r.label)}: ${k} of ${n} · ${esc(t)}">${k}</span>`).join("") +
        `</div></div>`;
    }).join("") + `</div>`;
    box.innerHTML = h;
  };

  // ------------------------------------------------------------ simple paired bars (share of n)
  // rows: [{label, sub, bars:[{k, n, cls, text}]}]
  window.pairBars = function (id, cfg) {
    const box = document.getElementById(id);
    if (!box) return;
    const max = cfg.max || 1;
    box.innerHTML = `<div class="pbars">` + cfg.rows.map(r => `<div class="pbars-row"><div class="sb-lab"><b>${esc(r.label)}</b>${r.sub ? `<span>${esc(r.sub)}</span>` : ""}</div><div class="pbars-set">` +
      r.bars.map(b => `<div class="pbars-b" data-tip="${esc(r.label)} · ${esc(b.text)}: ${b.k} of ${b.n}"><span class="pbars-t">${esc(b.text)}</span><span class="pbars-track"><span class="pbars-fill sb-${b.cls}" style="width:${(100 * b.k / b.n / max).toFixed(1)}%"></span></span><span class="pbars-v"><b>${b.k}</b> of ${b.n}</span></div>`).join("") +
      `</div></div>`).join("") + `</div>`;
  };
})();

// RQ1 page: accuracy of the five setups
(function () {
  if (!document.getElementById("rq1-bars")) return;
  const rows = [["All tests at once", 58.4, 73.8], ["All tests + thinking", 56.7, 74.5], ["Stepwise · results only", 52.2, 70.0], ["Stepwise · results + notes", 57.0, 77.9], ["Stepwise · conversation", 56.0, 71.9]];
  window.pairBars("rq1-bars", { max: 1, rows: rows.map(([l, a, b]) => ({ label: l, bars: [{ k: a, n: 100, cls: "dir", text: "Top-1" }, { k: b, n: 100, cls: "rand", text: "Top-3" }] })) });
  document.querySelectorAll("#rq1-bars .pbars-v").forEach(v => { v.innerHTML = "<b>" + Number(v.querySelector("b").textContent).toFixed(1) + "%</b>"; });
  document.querySelectorAll("#rq1-bars [data-tip]").forEach(b => { b.setAttribute("data-tip", b.getAttribute("data-tip").replace(/: ([\d.]+) of 100$/, (m, v) => ": " + Number(v).toFixed(1) + "%")); });
})();

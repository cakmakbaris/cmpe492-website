// Site structure: one list, two groups. Order = reading order (also drives previous / next).
const SECTIONS = [
  { group: "main",  file: "goal.html",        num: "00", parent: "00 · Overview", short: "Goal of the project", title: "Goal of the project", blurb: "What we want to learn, the setup, and the three research questions.", color: "var(--accent)" },
  { group: "main",  file: "rq1.html",         num: "00", parent: "00 · Overview", short: "RQ1: Agent structure", title: "RQ1: Effects of the Agent Structure", blurb: "How the way we run the model changes its diagnoses.", color: "var(--m-at)" },
  { group: "main",  file: "rq2.html",         num: "00", parent: "00 · Overview", short: "RQ2: Inside the model", title: "RQ2: What the Model Represents: From Correlation to Causation", blurb: "What the activations encode, and whether the model uses it.", color: "var(--m-th)" },
  { group: "main",  file: "rq3.html",         num: "00", parent: "00 · Overview", short: "RQ3: Improving accuracy", title: "RQ3: Can Internal Signals Improve the Diagnosis?", blurb: "Turning internal signals into better diagnoses.", color: "var(--m-sw)" },
  { group: "main",  file: "structure-baseline.html", num: "01", parent: "01 · LLM structure", short: "All tests at once", title: "LLM structure: All tests at once", blurb: "Every result at once: the agent diagram, the real prompt, and a synthetic case from input to output.", color: "var(--m-at)" },
  { group: "main",  file: "structure-stepwise.html", num: "01", parent: "01 · LLM structure", short: "Stepwise", title: "LLM structure: Stepwise", blurb: "Ask, see, update: the agent loop, the real prompt, and a synthetic case round by round.", color: "var(--m-sw)" },
  { group: "main",  file: "results.html",     num: "02", short: "Rubric & accuracy",     title: "Rubric, accuracy and comparisons", blurb: "The four-category rubric, Top-1 / Top-3 success, and a tool to compare any two methods.", color: "var(--m-sw)" },
  { group: "main",  file: "test-importance.html", num: "02", short: "Which tests matter", title: "Which tests matter", blurb: "Remove one test from the prompt and see how much less likely the diagnosis becomes; recommended tests against random controls.", color: "var(--m-at)" },
  { group: "main",  file: "probe-results.html", num: "03", parent: "03 · Probes", short: "Results", title: "Probes: results", blurb: "Two experiments in one table: can a linear probe read the true diagnosis, or the model's own diagnosis, from the activations?", color: "var(--m-at)" },
  { group: "main",  file: "probe-steering.html", num: "03", parent: "03 · Probes", short: "Steering", title: "Probes: steering", blurb: "Push the model along probe directions (cancer, other causes, every block, the stepwise agent) or toward an unused finding, and see whether its diagnosis changes.", color: "var(--m-at)" },
  { group: "main",  file: "sae.html",         num: "03", short: "SAE",                   title: "SAE", blurb: "Why the model fails, what moves its decisions, and which SAE features track diseases.", color: "var(--m-th)" },
  { group: "main",  file: "lens.html",        num: "04", short: "Lens",                  title: "Reading the layers with a lens",   blurb: "When and where a diagnosis concept appears inside the model.", color: "var(--m-at)" },
  { group: "main",  file: "causal.html",      num: "05", short: "Causal framework",      title: "A causal framework for our claims", blurb: "Placing every finding on Pearl's ladder, and what it takes to climb.", color: "var(--l3)" },
  { group: "main",  file: "next.html",        num: "06", short: "What's next",           title: "What's next",                      blurb: "The plan agreed in the latest meeting.", color: "var(--accent)" },
  { group: "early", file: "early-4b.html",    num: "E1", short: "MedGemma & Qwen 4B",    title: "Where we started: MedGemma and Qwen3.5-4B", blurb: "The first model, the switch, and the 4B diagnostic agent.", color: "var(--muted)" },
  { group: "early", file: "probing-4b.html",  num: "E2", short: "Probing on 4B",         title: "Linear probes on Qwen3.5-4B",      blurb: "Reading 'will this answer be right?' from decoder-block activations.", color: "var(--muted)" },
  { group: "early", file: "sae-4b.html",      num: "E3", short: "Matryoshka SAE on 4B",  title: "Matryoshka SAE on Qwen3.5-4B",     blurb: "A cancer feature, and steering the model with SAE directions.", color: "var(--muted)" },
  { group: "ref",   file: "glossary.html",    num: "A",  short: "Glossary & refs",       title: "Glossary & references",            blurb: "Terms used on the site and the papers we follow.", color: "var(--muted)" },
];
const GROUPS = {
  main:  { title: "Main study", sub: "Qwen3.5-9B" },
  early: { title: "Earlier experiments", sub: "Qwen3.5-4B" },
  ref:   { title: "Reference", sub: "" },
};

const current = document.body.dataset.page || "index.html";
const idx = SECTIONS.findIndex(s => s.file === current);
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

// Sidebar
(function () {
  const toc = document.getElementById("toc");
  if (!toc) return;
  let html = "";
  for (const g of Object.keys(GROUPS)) {
    // Plain names, no numbers. Pages sharing a parent are listed, indented, under a non-clickable parent label.
    const link = s => `<li><a href="${s.file}"${s.file === current ? ' class="active" aria-current="page"' : ""}>${esc(s.short)}</a></li>`;
    let items = "";
    const list = SECTIONS.filter(s => s.group === g);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.parent) { items += link(s); continue; }
      const kids = [];
      while (i < list.length && list[i].parent === s.parent) kids.push(list[i++]);
      i--;
      const name = s.parent.split(" · ").slice(1).join(" · ");
      items += `<li class="toc-parent"><span class="toc-plabel">${esc(name)}</span><ol>${kids.map(link).join("")}</ol></li>`;
    }
    html += `<div class="toc-title">${GROUPS[g].title}${GROUPS[g].sub ? ` <em>${GROUPS[g].sub}</em>` : ""}</div><ol>${items}</ol>`;
  }
  html += `<div class="privacy-note">No patient identifiers on this site. Numbers are aggregates; examples are synthetic, except short paraphrased excerpts of model reasoning on the Steering page.</div>`;
  toc.innerHTML = html;
  // Local-only link to the weekly page (weekly.html is gitignored, so it never exists on the live site):
  // added as the first item of "Main study" only when weekly.html is actually there.
  const addWeekly = () => {
    if (toc.querySelector(".toc-weekly")) return;
    const ol = toc.querySelector("ol");
    if (!ol) return;
    const li = document.createElement("li");
    li.className = "toc-weekly";
    li.innerHTML = `<a href="weekly.html"${current === "weekly.html" ? ' class="active" aria-current="page"' : ""}>Weekly (local)</a>`;
    ol.insertBefore(li, ol.firstChild);
  };
  if (current === "weekly.html") { /* weekly.js adds its own entry */ }
  else if (location.protocol === "file:") addWeekly();
  else fetch("weekly.html", { method: "HEAD", cache: "no-store" }).then(r => { if (r.ok) addWeekly(); }).catch(() => {});
})();

// Group label above the title
(function () {
  if (idx < 0) return;
  const s = SECTIONS[idx];
  const head = document.querySelector(".sec-head");
  if (head) {
    const pos = document.createElement("div");
    pos.className = "sec-pos";
    pos.textContent = GROUPS[s.group].title + (GROUPS[s.group].sub ? " · " + GROUPS[s.group].sub : "") + (s.parent ? " · " + s.parent.split(" · ").slice(1).join(" · ") : "");
    head.parentNode.insertBefore(pos, head);
  }
})();

// Cross-references: tooltip with the target page title
(function () {
  document.querySelectorAll("a.xref").forEach(a => {
    const t = SECTIONS.find(s => s.file === a.getAttribute("href").split("#")[0]);
    if (t) a.title = `Go to ${t.title}`;
  });
})();

// Theme toggle (per viewer; works without storage)
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* unavailable */ }
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const isDark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = isDark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* ignore */ }
  });
})();

// Reading progress
(function () {
  const bar = document.getElementById("progress-bar");
  if (!bar) return;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  };
  addEventListener("scroll", update, { passive: true });
  update();
})();

// Tooltips for any element with data-tip (works for marks added later too)
(function () {
  const tip = document.getElementById("tooltip");
  if (!tip) return;
  document.addEventListener("mousemove", e => {
    const el = e.target.closest && e.target.closest("[data-tip]");
    if (!el) { tip.style.opacity = "0"; return; }
    tip.textContent = el.getAttribute("data-tip");
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + "px";
    tip.style.top = (e.clientY + 14) + "px";
    tip.style.opacity = "1";
  });
})();

// Pop-ups: a button with data-pop="id" shows the hidden element #id in a small dialog
(function () {
  let dlg = null, body = null, src = null;
  const close = () => { if (src) { while (body.firstChild) src.appendChild(body.firstChild); src = null; } dlg.close(); };
  const make = () => {
    dlg = document.createElement("dialog");
    dlg.className = "pop-dialog";
    dlg.innerHTML = '<div class="pop-dialog-in"><button type="button" class="pop-close" aria-label="Close">×</button><div class="pop-body"></div></div>';
    document.body.appendChild(dlg);
    body = dlg.querySelector(".pop-body");
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
  };
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-pop]");
    if (b) {
      const s = document.getElementById(b.dataset.pop);
      if (!s) return;
      if (!dlg) make();
      if (src) close();
      src = s;
      while (s.firstChild) body.appendChild(s.firstChild);
      dlg.showModal(); dlg.scrollTop = 0;
      return;
    }
    if (dlg && (e.target === dlg || (e.target.closest && e.target.closest(".pop-close")))) close();
  });
})();

// Single source of truth for the site's sections (order = reading order)
const SECTIONS = [
  { file: "task.html",             num: "00", short: "The task",            title: "The task",                         blurb: "What the model sees, what it outputs, and how we score it.", color: "var(--accent)" },
  { file: "medgemma.html",         num: "01", short: "MedGemma",            title: "First attempts with MedGemma",     blurb: "Why we started with a medical model and why we switched.",   color: "var(--s-med)" },
  { file: "qwen-4b.html",          num: "02", short: "Qwen 4B agent",       title: "A diagnostic agent on Qwen3.5-4B", blurb: "All-tests vs. stepwise test requests, and why the model fails.", color: "var(--s-4b)" },
  { file: "probing.html",          num: "03", short: "Probing",             title: "Probing the residual stream",      blurb: "Linear probes on decoder-block activations.",                color: "var(--s-4b)" },
  { file: "sae.html",              num: "04", short: "Matryoshka SAE",      title: "Matryoshka sparse autoencoders",   blurb: "Unsupervised features, including a cancer feature.",         color: "var(--s-4b)" },
  { file: "qwen-9b.html",          num: "05", short: "Scaling to 9B",       title: "Scaling to Qwen3.5-9B",            blurb: "Same setups on a larger model: Top-1 and Top-3 compared.",   color: "var(--s-9b)" },
  { file: "thinking.html",         num: "06", short: "Thinking on / off",   title: "Thinking on vs. off",              blurb: "Averages barely move, individual patients flip both ways.",  color: "var(--s-think)" },
  { file: "lens.html",             num: "07", short: "Lens",                title: "Reading layers with a lens",       blurb: "Where the cancer concept appears across layers and tokens.", color: "var(--s-9b)" },
  { file: "interventions.html",    num: "08", short: "Input interventions", title: "Input interventions",              blurb: "Removing and adding tests to see what moves the decision.",  color: "var(--s-9b)" },
  { file: "causal-framework.html", num: "09", short: "Causal framework",    title: "A causal framework for our claims", blurb: "Placing every finding on Pearl's ladder.",                  color: "var(--l3)" },
  { file: "next-steps.html",       num: "10", short: "What's next",         title: "What's next",                      blurb: "The plan from the latest meeting.",                         color: "var(--accent)" },
  { file: "glossary.html",         num: "A",  short: "Glossary & refs",     title: "Glossary & references",            blurb: "Terms used on the site and the papers we follow.",          color: "var(--muted)" },
];

const current = document.body.dataset.page || "index.html";
const idx = SECTIONS.findIndex(s => s.file === current);

function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

// Sidebar table of contents (section pages)
(function () {
  const toc = document.getElementById("toc");
  if (!toc) return;
  const items = SECTIONS.map(s =>
    `<li><a href="${s.file}"${s.file === current ? ' class="active" aria-current="page"' : ""}><span>${s.num}</span>${esc(s.short)}</a></li>`
  ).join("");
  toc.innerHTML =
    `<a class="toc-home" href="index.html">← Overview</a>` +
    `<div class="toc-title">Sections</div><ol>${items}</ol>` +
    `<div class="privacy-note">No patient-level data on this site. All numbers are aggregates; every example is synthetic.</div>`;
})();

// Section position label + previous / next cards
(function () {
  if (idx < 0) return;
  const head = document.querySelector(".sec-head");
  if (head) {
    const pos = document.createElement("div");
    pos.className = "sec-pos";
    pos.textContent = "CMPE492 · Research log";
    head.parentNode.insertBefore(pos, head);
  }
  const pager = document.getElementById("pager");
  if (!pager) return;
  const prev = SECTIONS[idx - 1];
  const next = SECTIONS[idx + 1];
  pager.innerHTML =
    (prev ? `<a class="pg prev" href="${prev.file}"><small>← Previous</small><b>${prev.num} · ${esc(prev.title)}</b></a>`
          : `<a class="pg prev" href="index.html"><small>← Back</small><b>Overview</b></a>`) +
    (next ? `<a class="pg next" href="${next.file}"><small>Next →</small><b>${next.num} · ${esc(next.title)}</b></a>`
          : `<a class="pg next" href="index.html"><small>Back to →</small><b>Overview</b></a>`);
})();

// Home page: section cards
(function () {
  const grid = document.getElementById("section-grid");
  if (!grid) return;
  grid.innerHTML = SECTIONS.map(s =>
    `<a class="sec-card" href="${s.file}" style="--c:${s.color}">` +
    `<span class="sc-num">${s.num}</span><h3>${esc(s.title)}</h3><p>${esc(s.blurb)}</p><span class="sc-go">Open →</span></a>`
  ).join("");
})();

// Cross-references: show the target page title on hover
(function () {
  document.querySelectorAll("a.xref").forEach(a => {
    const target = SECTIONS.find(s => s.file === a.getAttribute("href").split("#")[0]);
    if (target) a.title = `Go to ${target.num} · ${target.title}`;
  });
})();

// Theme toggle (stored per viewer; page works without storage)
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* storage unavailable */ }
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", function () {
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
  });
})();

// Reading progress bar (section pages)
(function () {
  const bar = document.getElementById("progress-bar");
  if (!bar) return;
  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", update, { passive: true });
  update();
})();

// Hover tooltips for chart marks
(function () {
  const tip = document.getElementById("tooltip");
  if (!tip) return;
  document.querySelectorAll("[data-tip]").forEach(el => {
    el.addEventListener("mousemove", e => {
      tip.textContent = el.getAttribute("data-tip");
      tip.style.left = (e.clientX + 14) + "px";
      tip.style.top = (e.clientY + 14) + "px";
      tip.style.opacity = "1";
    });
    el.addEventListener("mouseleave", () => { tip.style.opacity = "0"; });
  });
})();

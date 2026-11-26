// Theme toggle (stored per viewer; page works without storage)
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* storage unavailable */ }
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;

  document.getElementById("theme-toggle").addEventListener("click", function () {
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
  });
})();

// Reading progress bar
(function () {
  const bar = document.getElementById("progress-bar");
  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", update, { passive: true });
  update();
})();

// Scroll-spy for the table of contents
(function () {
  const links = Array.from(document.querySelectorAll(".toc a"));
  const byId = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const sections = Array.from(document.querySelectorAll("main .section"));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => a.classList.remove("active"));
      const link = byId.get(entry.target.id);
      if (link) link.classList.add("active");
    });
  }, { rootMargin: "-30% 0px -65% 0px" });
  sections.forEach(s => observer.observe(s));
})();

// Cross-references: tooltip with target title, highlight target heading on arrival
(function () {
  function titleOf(id) {
    const sec = document.getElementById(id);
    if (!sec) return null;
    const num = sec.querySelector(".sec-num");
    const h = sec.querySelector("h2");
    return (num ? "§" + num.textContent + " " : "") + (h ? h.textContent : "");
  }
  document.querySelectorAll("a.xref").forEach(a => {
    const t = titleOf(a.getAttribute("href").slice(1));
    if (t) a.title = "Jump to " + t;
  });
  function flash(id) {
    const sec = document.getElementById(id);
    if (!sec) return;
    const head = sec.querySelector(".sec-head") || sec;
    head.classList.remove("flash");
    void head.offsetWidth;
    head.classList.add("flash");
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    setTimeout(() => flash(id), 450);
  });
})();

// Hover tooltips for chart marks
(function () {
  const tip = document.getElementById("tooltip");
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

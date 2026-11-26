# cmpe492-website

Static project site for CMPE492: diagnostic behaviour and internal representations of Qwen3.5 models on DiagBench (MIMIC-IV).

- `index.html` is the overview; every project step has its own page (`task.html`, `probing.html`, …). Styles in `assets/style.css`. The section list (sidebar, previous/next, overview cards) lives once in `SECTIONS` in `assets/main.js`; add a page there when adding a new step. No build step.
- Hosting: GitHub Pages → Settings → Pages → Source: `main` branch, `/ (root)`.
- **Privacy rule:** only aggregate numbers and synthetic examples. Never commit patient IDs, patient text, real model outputs for individual patients, or any file from the MIMIC-IV / DiagBench data.

Local preview: open `index.html` in a browser.

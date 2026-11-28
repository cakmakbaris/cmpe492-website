# cmpe492-website

Static project site for CMPE492: diagnostic behaviour and internal representations of Qwen3.5 models on DiagBench (MIMIC-IV).

- `index.html` only redirects to `goal.html`. Main study (Qwen3.5-9B): Overview (`goal`, `rq1`, `rq2`, `rq3`), `structure-baseline`, `structure-stepwise`, `results`, `probe-results`, `probe-summary`, `sae`, `lens`, `causal`, `next`. Earlier experiments (Qwen3.5-4B): `early-4b`, `probing-4b`, `sae-4b`. Plus `glossary`.
- `assets/main.js`: the section list (`SECTIONS`, grouped) that builds the sidebar and previous/next links. Add a page there when adding a step.
- `assets/data.js`: aggregate numbers behind the interactive figures. `assets/widgets.js`: the figures. `assets/style.css`: styles. No build step.
- Hosting: GitHub Pages → Settings → Pages → Source: `main` branch, `/ (root)`.
- **Privacy rule:** only aggregate numbers and synthetic examples. Never commit patient IDs, patient text, real model outputs for individual patients, or any file from the MIMIC-IV / DiagBench data.

Local preview: serve the folder (for example `python -m http.server`) and open `goal.html`.

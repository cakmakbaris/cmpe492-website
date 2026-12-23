# cmpe492-website

Static project site for CMPE492: diagnostic behaviour and internal representations of Qwen3.5 models on DiagBench (MIMIC-IV).

- `index.html` is the whole site: one road with eight steps, screens to swipe through on a phone. `assets/road.js`, `assets/road.css` and `assets/road-data.js` belong to it. No build step.
- `404.html` sends every other address, old pages included, to the site. The old pages are in the git history (last version: `595bdd5`).
- Hosting: GitHub Pages → Settings → Pages → Source: `main` branch, `/ (root)`.
- **Privacy rule:** only aggregate numbers and synthetic examples. Never commit patient IDs, patient text, real model outputs for individual patients, or any file from the MIMIC-IV / DiagBench data.

Local preview: serve the folder (for example `python -m http.server`) and open `index.html`.
